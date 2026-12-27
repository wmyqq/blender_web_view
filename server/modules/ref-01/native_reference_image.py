"""REF-01: local PNG/JPEG -> native packed Image and IMAGE display Empty.

The frontend/HTTP handoff transports only the user's selected image bytes, not
a path. A private temporary file is needed for Blender's native still-image
decoder. The only resulting image source is the exact packed byte stream; the
native filepath is a contained logical reference, never a staging path.
"""

from base64 import b64decode, b64encode
from binascii import Error as Base64Error
from hashlib import sha256
from math import isfinite
from pathlib import Path
from struct import pack, unpack
from tempfile import TemporaryDirectory
from unicodedata import category
from zlib import crc32

import bpy

REFERENCE_IMAGE_MAX_BYTES = 12 * 1024 * 1024
REFERENCE_IMAGE_MAX_SIDE = 8192
REFERENCE_IMAGE_MAX_PIXELS = 32 * 1024 * 1024
_MAX_BASE64 = 4 * ((REFERENCE_IMAGE_MAX_BYTES + 2) // 3)
_PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
_KINDS = {
    "REFERENCE": ("DEFAULT", "DOUBLE_SIDED"),
    "BACKGROUND": ("BACK", "FRONT"),
}
_EXTENSIONS = {".png": "PNG", ".jpg": "JPEG", ".jpeg": "JPEG"}
_FORMATS = {"PNG": (".png", "image/png"), "JPEG": (".jpg", "image/jpeg")}
_CREATE_FIELDS = {"filename", "displaySize", "opacity", "kind", "imageBase64"}
_UPDATE_FIELDS = {"displaySize", "opacity"}
_JPEG_SOF = {0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7,
             0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF}


def _need(condition, message):
    if not condition:
        raise ValueError("参考图像：" + message)


def _dimensions(width, height):
    _need(1 <= width <= REFERENCE_IMAGE_MAX_SIDE and 1 <= height <= REFERENCE_IMAGE_MAX_SIDE
          and width * height <= REFERENCE_IMAGE_MAX_PIXELS,
          "图片尺寸超出支持范围（最长边 8192 像素、合计最多 32 Mi 像素）")
    return (width, height)


def _png_dimensions(raw, header_only):
    _need(len(raw) >= 33 and raw[8:16] == b"\x00\x00\x00\x0dIHDR", "PNG 头无效")
    width, height, depth, color, compression, filtering, interlace = unpack(">IIBBBBB", raw[16:29])
    dimensions = _dimensions(width, height)
    depths = {0: (1, 2, 4, 8, 16), 2: (8, 16), 3: (1, 2, 4, 8), 4: (8, 16), 6: (8, 16)}
    _need(depth in depths.get(color, ()) and compression == filtering == 0 and interlace in (0, 1),
          "PNG 图像格式无效")
    _need(crc32(raw[12:29]) == int.from_bytes(raw[29:33], "big"), "PNG 头校验失败")
    if header_only:
        return dimensions

    # Validate structure and CRC before giving the bounded bytes to Blender;
    # Blender still performs the actual decode and may reject unsupported data.
    offset = 33
    saw_data = False
    while offset + 12 <= len(raw):
        length = int.from_bytes(raw[offset:offset + 4], "big")
        kind = raw[offset + 4:offset + 8]
        end = offset + length + 12
        _need(end <= len(raw) and kind.isalpha() and kind != b"IHDR", "PNG 数据块无效")
        _need(crc32(memoryview(raw)[offset + 4:end - 4]) == int.from_bytes(raw[end - 4:end], "big"),
              "PNG 数据块校验失败")
        if kind == b"IDAT":
            saw_data = saw_data or length > 0
        if kind == b"IEND":
            _need(length == 0 and end == len(raw) and saw_data, "PNG 结束标记或像素数据无效")
            return dimensions
        offset = end
    raise ValueError("参考图像：PNG 文件被截断或缺少结束标记")


def _jpeg_dimensions(raw, header_only):
    # JPEG SOF contains the original dimensions; EXIF orientation, when
    # consumed by Blender, may swap width and height after native decoding.
    offset = 2
    dimensions = None
    scan = saw_scan = False
    while offset < len(raw):
        if scan:
            offset = raw.find(b"\xff", offset)
            if offset < 0:
                break
        else:
            _need(raw[offset] == 0xFF, "JPEG 段标记无效")
        while offset < len(raw) and raw[offset] == 0xFF:
            offset += 1
        if offset >= len(raw):
            break
        marker = raw[offset]
        offset += 1
        if scan and (marker == 0 or 0xD0 <= marker <= 0xD7):
            continue  # Entropy-coded byte stuffing or restart.
        if marker == 0xD9:
            _need(saw_scan and dimensions is not None, "JPEG 缺少像素数据")
            return dimensions
        _need(marker not in (0, 1, 0xD8) and not 0xD0 <= marker <= 0xD7 and offset + 2 <= len(raw),
              "JPEG 段标记无效")
        length = int.from_bytes(raw[offset:offset + 2], "big")
        end = offset + length
        _need(2 <= length and end <= len(raw), "JPEG 数据段长度无效")
        if marker in _JPEG_SOF:
            _need(dimensions is None and length >= 11, "JPEG 帧头无效")
            depth, height, width, components = unpack(">BHHB", raw[offset + 2:offset + 8])
            dimensions = _dimensions(width, height)
            _need(depth in (8, 12, 16) and components in (1, 3, 4) and length == 8 + components * 3,
                  "JPEG 图像格式无效")
            if header_only:
                return dimensions
        if marker == 0xDA:
            _need(dimensions is not None and length >= 8, "JPEG 扫描头无效")
            scan = saw_scan = True
        else:
            scan = False
        offset = end
    raise ValueError("参考图像：JPEG 文件被截断或缺少结束标记")


def _still_header(raw, *, header_only=False):
    _need(isinstance(raw, bytes) and 8 <= len(raw) <= REFERENCE_IMAGE_MAX_BYTES,
          "文件为空或超出 12 MiB 上限")
    if raw.startswith(_PNG_SIGNATURE):
        return "PNG", _png_dimensions(raw, header_only)
    if raw.startswith(b"\xff\xd8\xff"):
        return "JPEG", _jpeg_dimensions(raw, header_only)
    raise ValueError("参考图像：仅支持 PNG 或 JPEG 本地图像")


def _valid_filename(filename):
    _need(type(filename) is str and 5 <= len(filename) <= 255
          and not any(char in '/\\<>:"|?*' or category(char) in ("Cc", "Cf", "Cs") for char in filename),
          "文件名必须是 PNG 或 JPEG 的纯文件名，不能包含路径或控制字符")
    stem, dot, suffix = filename.rpartition(".")
    _need(dot and stem.strip(". ") and len(filename.encode("utf-8")) <= 255,
          "文件名为空或长度超限")
    fmt = _EXTENSIONS.get("." + suffix.lower())
    _need(fmt is not None, "请选择扩展名为 .png、.jpg 或 .jpeg 的图像")
    return stem, fmt


def _unpack_image(encoded):
    _need(type(encoded) is str and 0 < len(encoded) <= _MAX_BASE64
          and len(encoded) % 4 == 0 and encoded.isascii(), "上传图像字节无效")
    try:
        raw = b64decode(encoded, validate=True)
    except (ValueError, Base64Error) as error:
        raise ValueError("参考图像：上传图像字节无效") from error
    _need(b64encode(raw).decode("ascii") == encoded, "上传图像字节编码无效")
    return raw


def _finite_number(value, low, high, message):
    _need(type(value) in (int, float) and low <= value <= high and isfinite(value), message)
    return unpack("=f", pack("=f", value))[0]


def _options(data, fields):
    _need(type(data) is dict and set(data) == fields, "参数缺失、类型错误或含不支持字段")
    size = _finite_number(data["displaySize"], .0001, 1000.0, "显示尺寸必须介于 0.0001 与 1000")
    alpha = _finite_number(data["opacity"], 0.0, 1.0, "不透明度必须介于 0 与 1")
    return size, alpha


def _local_writable(value):
    return bool(value is not None and value.is_editable and value.library is None
                and value.override_library is None and not value.is_evaluated
                and not value.is_runtime_data and not value.is_missing)


def _image_data(ob):
    # Read-only helper must recognize ordinary IMAGE Empties even if imported.
    if (ob is None or ob.type != "EMPTY" or ob.empty_display_type != "IMAGE"
            or not isinstance(ob.data, bpy.types.Image)):
        return None
    return ob.data


def _safe_packed(image, *, header_only=True):
    if (image is None or image.source != "FILE" or image.is_multiview
            or len(image.packed_files) != 1 or image.packed_file is None):
        return None
    packed = image.packed_file
    if not 8 <= packed.size <= REFERENCE_IMAGE_MAX_BYTES:
        return None
    raw = packed.data
    if not isinstance(raw, bytes) or len(raw) != packed.size:
        return None
    try:
        fmt, dimensions = _still_header(raw, header_only=header_only)
    except (ValueError, TypeError, OverflowError):
        return None
    return raw, fmt, dimensions


def _editability(ob, image, packed, *, preview=False):
    layer = bpy.context.view_layer
    return bool(not preview and packed is not None and bpy.context.mode == "OBJECT"
                and ob.mode == "OBJECT" and _local_writable(ob) and _local_writable(image)
                and layer.objects.get(ob.name) == ob and ob.visible_get(view_layer=layer)
                and not ob.hide_select and ob in bpy.context.selectable_objects)


def reference_image_state(ob, *, preview=False):
    """Return image Empty metadata, or None for objects of unrelated kinds.

    Do not trigger external path reads on an imported unpacked or unsupported
    image. Packed dimensions come from the checked byte header (decoded native
    dimensions when already resident); actual native decode is verified at add.
    """
    image = _image_data(ob)
    if image is None:
        return None
    packed = _safe_packed(image)
    format_name, dimensions = packed[1:] if packed else (None, None)
    if dimensions is not None and image.has_data:
        decoded = tuple(image.size)
        if decoded == dimensions or decoded == tuple(reversed(dimensions)):
            dimensions = decoded
    depth, side = ob.empty_image_depth, ob.empty_image_side
    size, opacity = float(ob.empty_display_size), float(ob.color[3])
    offset = tuple(float(x) for x in ob.empty_image_offset)
    if not all(isfinite(x) for x in (size, opacity, *offset)):
        return None
    return {
        "name": ob.name,
        "imageName": image.name,
        "dimensions": list(dimensions) if dimensions else None,
        "packed": bool(image.packed_file),
        "displaySize": size,
        "opacity": opacity,
        "kind": "BACKGROUND" if (depth, side) == _KINDS["BACKGROUND"] else "REFERENCE",
        "format": format_name,
        "mime": _FORMATS[format_name][1] if format_name else None,
        "useAlpha": bool(ob.use_empty_image_alpha),
        "depth": depth,
        "side": side,
        "showPerspective": bool(ob.show_empty_image_perspective),
        "showOrthographic": bool(ob.show_empty_image_orthographic),
        "onlyAxisAligned": bool(ob.show_empty_image_only_axis_aligned),
        "offset": list(offset),
        "editable": _editability(ob, image, packed, preview=preview),
    }


def reference_image_bytes(ob):
    """A bounded, readonly exact packed stream, never an external filepath."""
    layer = bpy.context.view_layer
    _need(ob is not None and layer.objects.get(ob.name) == ob, "未找到当前场景中的指定参考图")
    packed = _safe_packed(_image_data(ob), header_only=False)
    _need(packed is not None, "没有可读取的已打包 PNG/JPEG 图像")
    raw, format_name, _ = packed
    return {"mime": _FORMATS[format_name][1], "imageBase64": b64encode(raw).decode("ascii")}


def _scene_selection(layer):
    return layer.objects.active, tuple(o for o in layer.objects if o.select_get(view_layer=layer))


def _restore_selection(layer, snapshot):
    active, selected = snapshot
    for item in layer.objects:
        item.select_set(item in selected, view_layer=layer)
    layer.objects.active = active


def _activate_reference(layer, new):
    for item in layer.objects:
        if item != new and item.select_get(view_layer=layer):
            item.select_set(False, view_layer=layer)
    new.select_set(True, view_layer=layer)
    layer.objects.active = new
    _need(layer.objects.active == new and new.select_get(view_layer=layer)
          and new.visible_get(view_layer=layer)
          and all(not item.select_get(view_layer=layer) for item in layer.objects if item != new),
          "原生 Empty 无法在当前集合显示或设为活动")


def create_reference_image(data):
    """Create and select a native IMAGE Empty, returning its verified receipt.

    The caller retains its existing revision/commit/rollback journal. No save
    runs here. Validation and temporary-file cleanup happen inside this leaf.
    """
    size, opacity = _options(data, _CREATE_FIELDS)
    kind = data["kind"]
    _need(type(kind) is str and kind in _KINDS, "类型必须为参考图或背景图")
    stem, expected_format = _valid_filename(data["filename"])
    raw = _unpack_image(data["imageBase64"])
    fmt, expected_dims = _still_header(raw)
    _need(fmt == expected_format, "扩展名与图像字节格式不匹配")
    context = bpy.context
    layer, collection = context.view_layer, context.collection
    _need(context.mode == "OBJECT" and _local_writable(collection), "需要可写的对象模式及活动集合")
    location = tuple(context.scene.cursor.location)
    _need(len(location) == 3 and all(isfinite(x) for x in location), "3D 游标位置无效")
    before = _scene_selection(layer)
    extension, _ = _FORMATS[fmt]
    image = ob = None
    try:
        with TemporaryDirectory(prefix="modeler-ref-") as directory:
            temporary = Path(directory) / ("still" + extension)
            temporary.write_bytes(raw)
            try:
                image = bpy.data.images.load(str(temporary), check_existing=False)
                dims = tuple(image.size)  # Force the actual native decode.
                _need(image.has_data and image.source == "FILE" and not image.is_multiview
                      and image.file_format == fmt and (dims == expected_dims
                      or fmt == "JPEG" and dims == tuple(reversed(expected_dims))),
                      "Blender 未能解码所选图像，或原生尺寸不匹配")
                # The point sample forces the decoder's buffer to be usable,
                # without materializing all image pixels in the Python runtime.
                _need(isfinite(float(image.pixels[0])), "Blender 像素缓冲无效")
                image.name = data["filename"]
                logical = "//references/reference-" + sha256(raw).hexdigest() + extension
                image.filepath_raw = logical
                image.pack(data=raw, data_len=len(raw))
                _need(len(image.packed_files) == 1 and image.packed_file is not None
                      and image.packed_file.size == len(raw) and image.packed_file.data == raw
                      and image.packed_files[0].filepath == logical, "原生打包字节或路径核验失败")
            except RuntimeError as error:
                raise ValueError("参考图像：Blender 未能读取或打包该图像") from error

        ob = bpy.data.objects.new(stem, None)
        ob.empty_display_type = "IMAGE"
        ob.data = image
        ob.location = location
        ob.empty_display_size = size
        ob.empty_image_offset = (-0.5, -0.5)
        ob.empty_image_depth, ob.empty_image_side = _KINDS[kind]
        ob.show_empty_image_perspective = True
        ob.show_empty_image_orthographic = True
        ob.show_empty_image_only_axis_aligned = False
        ob.use_empty_image_alpha = True
        ob.color = (1.0, 1.0, 1.0, opacity)
        collection.objects.link(ob)
        layer.update()
        _activate_reference(layer, ob)
        receipt = reference_image_state(ob)
        _need(receipt is not None and receipt["editable"] and receipt["packed"]
              and receipt["dimensions"] == list(dims) and receipt["format"] == fmt
              and receipt["useAlpha"] and receipt["opacity"] == opacity
              and receipt["displaySize"] == size and receipt["kind"] == kind
              and tuple(ob.location) == location, "原生参考图读回不一致")
        return receipt
    except Exception:
        try:
            if ob is not None:
                bpy.data.objects.remove(ob, do_unlink=True)
            if image is not None:
                bpy.data.images.remove(image)
        finally:
            _restore_selection(layer, before)
        raise


def update_reference_image(ob, data):
    """Adjust size and effective opacity without replacing bytes or transform."""
    size, opacity = _options(data, _UPDATE_FIELDS)
    image = _image_data(ob)
    _need(image is not None and _editability(ob, image, _safe_packed(image, header_only=False)),
          "只能修改当前场景中可见、可编辑且已打包的 PNG/JPEG 参考图")
    before_size = ob.empty_display_size
    before_color = tuple(ob.color)
    before_alpha = bool(ob.use_empty_image_alpha)
    _need(all(isfinite(x) for x in (before_size, *before_color)), "原生参考图旧尺寸或颜色无效")
    _need(not (before_size == size and before_alpha and before_color[3] == opacity),
          "参考图尺寸与不透明度没有变化")
    try:
        ob.empty_display_size = size
        ob.use_empty_image_alpha = True
        ob.color = (*before_color[:3], opacity)
        receipt = reference_image_state(ob)
        _need(receipt is not None and receipt["editable"] and receipt["packed"]
              and receipt["displaySize"] == size and receipt["opacity"] == opacity
              and receipt["useAlpha"] and ob.data == image, "原生参考图更新读回不一致")
        return receipt
    except Exception:
        ob.empty_display_size = before_size
        ob.use_empty_image_alpha = before_alpha
        ob.color = before_color
        raise
