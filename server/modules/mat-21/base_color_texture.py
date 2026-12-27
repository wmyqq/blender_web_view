"""MAT-21: native packed Base Color still-image texture on an exclusive material.

This leaf accepts trusted uploaded PNG/JPEG bytes, never caller file paths.
REF-01 supplies bounded still-image validation; MAT-01 supplies safe original
slot metadata. CORE owns revision, upload authorization, save/undo and HTTP.
"""

from base64 import b64encode
from hashlib import sha256
from importlib.util import module_from_spec, spec_from_file_location
from math import isfinite
from pathlib import Path
from struct import pack
from tempfile import TemporaryDirectory

import bpy


def _load_dependency(card, filename, label):
    spec = spec_from_file_location(label, Path(__file__).resolve().parents[1] / card / filename)
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


_slots = _load_dependency("mat-01", "material_slots.py", "mat21_native_slots")
_color = _load_dependency("mat-07", "material_slot_color.py", "mat21_native_color_guard")
_ref = _load_dependency("ref-01", "native_reference_image.py", "mat21_native_still_guard")
_FIELDS = {"index", "fromCount", "material", "filename", "imageBase64"}


def _need(ok, message):
    if not ok:
        raise ValueError("Base Color 图像：" + message)


def _active(obj, state):
    i = state["activeIndex"]
    if state["block"] is not None or type(i) is not int or not 0 <= i < len(state["slots"]):
        return None
    row = state["slots"][i]
    if row["material"] is None:
        return None
    return obj.data.materials[i] if row["link"] == "DATA" else obj.material_slots[i].material


def _valid_link(link):
    return link.is_valid and not link.is_muted


def _graph(material):
    tree = material.node_tree if material.use_nodes else None
    _need(tree is not None and tree.type == "SHADER", "原生材质没有着色节点")
    outputs = [node for node in tree.nodes if node.type == "OUTPUT_MATERIAL" and node.is_active_output]
    _need(len(outputs) == 1 and outputs[0].target == "ALL" and not outputs[0].mute,
          "需要唯一未静音且适用于 ALL 的原生活动材质输出")
    output = outputs[0]
    surface = output.inputs.get("Surface")
    _need(surface is not None and len(surface.links) == 1, "活动 Surface 未直接连接着色器")
    link = surface.links[0]
    shader = link.from_node
    _need(_valid_link(link) and shader.type == "BSDF_PRINCIPLED" and not shader.mute
          and link.from_socket.identifier == "BSDF" and link.to_socket == surface,
          "活动 Surface 必须直接连接未静音的 Principled BSDF")
    base = shader.inputs.get("Base Color")
    _need(base is not None and len(base.links) <= 1, "原生 Base Color 输入缺失或链接不唯一")
    return tree, shader, base


def _texture_node(base):
    if len(base.links) != 1:
        return None
    link = base.links[0]
    node = link.from_node
    if node.type == "TEX_IMAGE" and link.from_socket.identifier == "Color" and link.to_socket == base:
        return node
    return None


def _logical(raw, fmt):
    return "//textures/base-color-" + sha256(raw).hexdigest() + _ref._FORMATS[fmt][0]


def _texture_state(node):
    image = node.image
    packed = _ref._safe_packed(image)
    fmt = packed[1] if packed else None
    dims = packed[2] if packed else None
    logical = None
    if packed:
        # No external path lookup or pixel decode for an unpacked import.
        if image.has_data:
            resident = tuple(image.size)
            if resident == dims or (fmt == "JPEG" and resident == tuple(reversed(dims))):
                dims = resident
        candidate = _logical(packed[0], fmt)
        if image.filepath_raw == candidate and image.packed_files[0].filepath == candidate:
            logical = candidate
    return {
        "nodeName": node.name, "imageName": image.name if image else None,
        "source": image.source if image else None,
        "packed": bool(image and image.packed_file),
        "dimensions": list(dims) if dims is not None else None,
        "format": fmt, "mime": _ref._FORMATS[fmt][1] if fmt else None,
        "colorSpace": image.colorspace_settings.name if image else None,
        "interpolation": node.interpolation, "extension": node.extension,
        "projection": node.projection, "packedPath": logical,
    }


def _scope(obj, state, material, tree, base, node):
    _need(_ref._local_writable(obj) and _ref._local_writable(obj.data)
          and obj.mode == "OBJECT" and not obj.data.is_editmode
          and obj.visible_get() and not obj.hide_select and obj in bpy.context.selectable_objects,
          "需要当前视图层可写、可见、可选的原始本地物体模式网格")
    mesh = obj.data
    i = state["activeIndex"]
    row = state["slots"][i]
    _need(row["link"] == "DATA" and mesh.materials[i] == material and mesh.users == 1,
          "需要单用户原始网格上已有材质的活动 DATA 槽")
    _need(_ref._local_writable(material) and not material.is_grease_pencil
          and material.users == 1 and not material.use_fake_user and not material.use_extra_user
          and material.animation_data is None and tree.animation_data is None
          and _ref._local_writable(tree) and tree.is_embedded_data
          and tree.users in {0, 1} and not tree.use_fake_user and not tree.use_extra_user,
          "不修改共享、动画、外部、库覆盖或非本地唯一的原生材质节点树")
    _need(sum(slot == material for slot in mesh.materials) == 1
          and not obj.user_of_id(material), "活动材质被多个槽或对象覆盖直接引用")
    refs = bpy.data.user_map(subset={obj, mesh, material, tree})
    _need(refs.get(mesh) == {obj} and refs.get(material) == {mesh}
          and obj in refs and all(isinstance(owner, (bpy.types.Scene, bpy.types.Collection)) for owner in refs[obj])
          and refs.get(tree, {None}) <= {material},
          "对象、网格、材质或内嵌节点树被其他原生数据引用")
    raw = _color._face_indices(mesh)
    _need(raw is None or all(0 <= index < len(state["slots"]) for index in raw),
          "原始面材质索引无效")
    for key, domain, length in ((".hide_vert", "POINT", len(mesh.vertices)),
                                 (".hide_edge", "EDGE", len(mesh.edges)),
                                 (".hide_poly", "FACE", len(mesh.polygons))):
        attr = mesh.attributes.get(key)
        _need(attr is None or (attr.domain == domain and attr.data_type == "BOOLEAN"
              and len(attr.data) == length and not any(item.value for item in attr.data)),
              "原始网格包含隐藏元素或无效隐藏标记")
    if base.is_linked:
        _need(node is not None and not node.mute and _valid_link(base.links[0]),
              "现有 Base Color 链路不是直接且有效的 Image Texture Color；不覆盖其他着色网络")
        _need(len([link for output in node.outputs for link in output.links]) == 1,
              "现有 Image Texture 还连接其他着色输入；不改变其他图像消费者")
        _need(node.image is None or (node.image.source == "FILE" and not node.image.is_multiview),
              "仅替换单视图静态 FILE 图像节点，不转换生成、序列、多视图或其他图像来源")
        _need(not node.is_property_readonly("image"), "原生 Image Texture 的图像输入只读")


def inspect_base_color_texture(obj):
    """Read slot identity and direct native texture metadata without file reads."""
    state = _slots.material_slot_state(obj)
    material = _active(obj, state)
    info = {
        "index": state["activeIndex"], "fromCount": len(state["slots"]),
        "material": material.name if material else None, "baseColorLinked": None,
        "texture": None, "editable": False, "block": state["block"],
    }
    if material is None:
        info["block"] = info["block"] or "没有已有材质的活动槽"
        return info
    try:
        tree, _, base = _graph(material)
        node = _texture_node(base)
        info["baseColorLinked"] = bool(base.is_linked)
        info["texture"] = _texture_state(node) if node is not None else None
        _scope(obj, state, material, tree, base, node)
        info["editable"] = True
        info["block"] = None
    except (ValueError, RuntimeError, TypeError, AttributeError, ReferenceError) as error:
        info["block"] = str(error) if isinstance(error, ValueError) else "原生材质图或归属无法安全核查"
    return info


def base_color_texture_bytes(obj):
    """Read bounded valid native packed bytes only, never an external filepath."""
    state = _slots.material_slot_state(obj)
    material = _active(obj, state)
    _need(material is not None, "没有可读取的活动材质")
    _, _, base = _graph(material)
    node = _texture_node(base)
    _need(node is not None and not node.mute and _valid_link(base.links[0]),
          "Base Color 没有可读取的有效直接图像链接")
    data = _ref._safe_packed(node.image, header_only=False)
    _need(data is not None, "没有可读取的已打包 PNG/JPEG 图像")
    return {"mime": _ref._FORMATS[data[1]][1], "imageBase64": b64encode(data[0]).decode("ascii")}


def _new_texture_node(tree):
    return tree.nodes.new("ShaderNodeTexImage")


def _beside(shader):
    # Leave existing frames and their membership unchanged. The new node is
    # unparented, at a root-editor location beside the active shader.
    x, y = shader.location
    parent = shader.parent
    seen = set()
    while parent is not None:
        _need(parent.as_pointer() not in seen, "原生节点框架层级存在循环")
        seen.add(parent.as_pointer())
        x += parent.location.x
        y += parent.location.y
        parent = parent.parent
    _need(isfinite(x) and isfinite(y), "原生节点位置无效")
    return x - 300.0, y


def _set_texture_image(node, image):
    node.image = image


def _link_base_color(tree, node, base):
    return tree.links.new(node.outputs["Color"], base)


def _load_packed_image(filename, raw, fmt, expected_dims):
    image = None
    try:
        with TemporaryDirectory(prefix="modeler-mat21-") as folder:
            temporary = Path(folder) / ("still" + _ref._FORMATS[fmt][0])
            temporary.write_bytes(raw)
            image = bpy.data.images.load(str(temporary), check_existing=False)
            dims = tuple(image.size)
            _need(image.has_data and image.source == "FILE" and not image.is_multiview
                  and image.file_format == fmt and (dims == expected_dims
                  or fmt == "JPEG" and dims == tuple(reversed(expected_dims))),
                  "Blender 未能原生解码图像或尺寸不匹配")
            _need(isfinite(float(image.pixels[0])), "原生像素缓冲无效")
            image.colorspace_settings.name = "sRGB"
            image.name = filename  # Native truncation/collision suffixes are returned as read.
            logical = _logical(raw, fmt)
            image.filepath_raw = logical
            image.pack(data=raw, data_len=len(raw))
            _need(image.colorspace_settings.name == "sRGB"
                  and len(image.packed_files) == 1 and image.packed_file is not None
                  and image.packed_file.size == len(raw) and image.packed_file.data == raw
                  and image.packed_files[0].filepath == logical,
                  "原生色彩空间或打包字节/路径核验失败")
        return image
    except Exception:
        if image is not None:
            bpy.data.images.remove(image)
        raise


def _freeze(value):
    if type(value) is float:
        return pack("=d", value)
    if value is None or isinstance(value, (bool, int, str)):
        return value
    if hasattr(value, "as_pointer"):
        return value.as_pointer()
    return tuple(_freeze(item) for item in value)


def _node_signature(node, except_image=None):
    sockets = tuple((socket.identifier, _freeze(socket.default_value))
                    for socket in (*node.inputs, *node.outputs) if hasattr(socket, "default_value"))
    common = tuple(_freeze(getattr(node, key))
                   for key in ("name", "type", "label", "mute", "location", "parent", "width", "select"))
    extra = ()
    if node.type == "TEX_IMAGE":
        user = node.image_user
        extra = (node.image if node != except_image else None, node.interpolation, node.extension,
                 node.projection, _freeze(node.projection_blend),
                 tuple(_freeze(getattr(user, key)) for key in
                       ("frame_duration", "frame_start", "frame_offset", "use_auto_refresh", "use_cyclic")))
    return node, common, sockets, extra


def _link_signature(link):
    return (link.as_pointer(), link.from_node, link.from_socket, link.to_node, link.to_socket,
            bool(link.is_valid), bool(link.is_muted))


def _focus(tree, selected, active):
    for node, flag in selected:
        node.select = flag
    tree.nodes.active = active


def set_base_color_texture(obj, data):
    """Attach or replace an isolated direct Base Color still-image texture.

    Changes are confined to one native new Image, either one new Image Texture
    node+link, or the existing exclusive Image Texture image pointer. No file
    save, slot change, source filename access or unrelated graph rewrites.
    """
    _need(type(data) is dict and set(data) == _FIELDS
          and type(data["index"]) is int and type(data["fromCount"]) is int
          and type(data["material"]) is str, "需要明确的原始槽号、槽数、材质名称、文件名和图像字节")
    _, requested_fmt = _ref._valid_filename(data["filename"])
    raw = _ref._unpack_image(data["imageBase64"])
    fmt, dims = _ref._still_header(raw)
    _need(fmt == requested_fmt, "文件扩展名与图像字节格式不一致")
    state = _slots.material_slot_state(obj)
    material = _active(obj, state)
    _need(material is not None and (data["index"], data["fromCount"], data["material"])
          == (state["activeIndex"], len(state["slots"]), material.name),
          "原生活动槽、槽数量或材质已变化，未修改")
    tree, shader, base = _graph(material)
    existing = _texture_node(base)
    _scope(obj, state, material, tree, base, existing)
    old_image = existing.image if existing is not None else None
    old_packed = _ref._safe_packed(old_image, header_only=False)
    _need(old_packed is None or old_packed[0] != raw, "Base Color 已使用相同原生打包图像字节")

    mesh = obj.data
    indices = _color._face_indices(mesh)
    before_nodes = tuple(tree.nodes)
    before_links = tuple(_link_signature(link) for link in tree.links)
    selected, active = tuple((node, node.select) for node in before_nodes), tree.nodes.active
    sig = tuple(_node_signature(node, except_image=existing) for node in before_nodes)
    display = _freeze(material.diffuse_color)
    old_users = old_image.users if old_image is not None else None
    before_images = set(bpy.data.images)
    image = node = None

    def stable():
        return (obj.data == mesh and material.node_tree == tree and _slots.material_slot_state(obj) == state
                and _color._face_indices(mesh) == indices and _freeze(material.diffuse_color) == display
                and tuple(_node_signature(item, except_image=existing) for item in before_nodes) == sig
                and tree.nodes.active == active)

    try:
        image = _load_packed_image(data["filename"], raw, fmt, dims)
        _need(image not in before_images and set(bpy.data.images) == before_images | {image},
              "Blender 未独立创建唯一的新 Image 数据")
        if existing is None:
            node = _new_texture_node(tree)
            node.location = _beside(shader)
            _set_texture_image(node, image)
            _link_base_color(tree, node, base)
            node.select = False
        else:
            node = existing
            _set_texture_image(node, image)
        _focus(tree, selected, active)
        current = tuple(_link_signature(link) for link in tree.links)
        expected_nodes = before_nodes + (node,) if existing is None else before_nodes
        _need(tuple(tree.nodes) == expected_nodes and stable()
              and all(link in current for link in before_links)
              and len(current) == len(before_links) + (1 if existing is None else 0)
              and _texture_node(base) == node and _valid_link(base.links[0])
              and node.image == image and image.users == 1
              and (old_image is None or old_image.users == old_users - 1)
              and set(bpy.data.images) == before_images | {image},
              "Blender 未仅修改预期的 Base Color 图像节点或链接")
        result = inspect_base_color_texture(obj)
        _need(result["editable"] and result["texture"]["packedPath"] == _logical(raw, fmt)
              and result["texture"]["format"] == fmt and result["texture"]["colorSpace"] == "sRGB",
              "原生 Base Color 图像状态读回不一致")
        return result
    except Exception:
        if existing is not None and existing in tree.nodes.values() and existing.image != old_image:
            existing.image = old_image
        if existing is None:
            # Also handle failure after the native node is allocated but before
            # the helper returns: remove only that isolated new image node.
            created = [item for item in tree.nodes if item not in before_nodes]
            if len(created) == 1 and created[0].type == "TEX_IMAGE":
                tree.nodes.remove(created[0])
        _focus(tree, selected, active)
        if image is not None and image not in before_images and image.users == 0:
            bpy.data.images.remove(image)
        _need(tuple(tree.nodes) == before_nodes and stable()
              and tuple(_link_signature(link) for link in tree.links) == before_links
              and set(bpy.data.images) == before_images
              and (old_image is None or old_image.users == old_users),
              "失败后的原生节点或图像状态无法恢复；必须丢弃事务")
        raise
