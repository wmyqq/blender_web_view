"""MAT-20: bounded native read-only material-preview/triangle-corner snapshot.

Only an exact displayed original Mesh or the already admitted MAT-13 evaluated
pair is read. No external image paths, shader execution, geometry edits or
asset fetching. The returned texture identifiers are digests of packed bytes,
not Blender ID names or unrestricted file capabilities.
"""

from array import array
from base64 import b64encode
from hashlib import sha256
from importlib.util import module_from_spec, spec_from_file_location
from math import isfinite
from pathlib import Path


def _dependency(card, filename, label):
    spec = spec_from_file_location(label, Path(__file__).resolve().parents[1] / card / filename)
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


_mat21 = _dependency("mat-21", "base_color_texture.py", "mat20_native_mat21")
_mat05 = _dependency("mat-05", "material_display.py", "mat20_native_mat05")
_mat13 = _dependency("mat-13", "evaluated_material_display.py", "mat20_native_mat13")
_uv01 = _dependency("uv-01", "uv_read.py", "mat20_native_uv01")
_ref = _mat21._ref
_MAX_LOOPS = 120_000
_MAX_TRIANGLES = 120_000
_COLOR_SPACES = {"sRGB": "SRGB", "Non-Color": "LINEAR", "Linear Rec.709": "LINEAR"}


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _blocked(reason):
    return {"block": reason, "vertexCount": 0, "faceCount": 0, "triangles": [], "materials": []}


def _unit(value, default):
    return min(1.0, max(0.0, float(value))) if isfinite(value) else default


def _rgb(color, fallback):
    if color is None or len(color) < 3 or not all(isfinite(v) for v in color[:3]):
        return list(fallback)
    return [_unit(v, fallback[i]) for i, v in enumerate(color[:3])]


def _display_pair(original, evaluated, displayed, preview, loop_limit):
    _require(not preview, "预览事务不读取原生材质纹理")
    _require(original is not None and original.type == "MESH" and not original.is_evaluated
             and original.mode == "OBJECT" and original.data is not None and original.visible_get(),
             "当前没有可读取的原始可见物体模式网格")
    _require(type(loop_limit) is int and 0 < loop_limit <= _MAX_LOOPS, "UV 角点读取上限无效")
    if evaluated is None:
        obj, mesh = original, original.data
        _require((displayed is None or displayed == mesh) and not mesh.is_evaluated,
                 "原始对象与显示网格不一致")
    else:
        _require(displayed is not None and
                 _mat13.evaluated_material_object(original, evaluated, displayed) == evaluated,
                 "求值网格未经 MAT-13 原生显示配对验证")
        obj, mesh = evaluated, displayed
    _require(not mesh.is_editmode and len(mesh.loops) <= loop_limit
             and max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) <= _mat05.MAX_FACES,
             "网格超过原生显示/UV 读取上限或处于编辑状态")
    return obj, mesh


def _slots(obj, mesh):
    count = len(obj.material_slots)
    _require(count == len(mesh.materials) and count <= _mat05.MAX_SLOTS,
             "对象与显示网格的原生材质槽不一致")
    materials = []
    for i, slot in enumerate(obj.material_slots):
        _require(slot.slot_index == i and slot.link in {"DATA", "OBJECT"},
                 "原生材质槽无效")
        # MAT-05's Workbench fallback is not proof for native shader preview.
        # An empty OBJECT override remains an empty/default display material;
        # never expose an underlying DATA texture by guessing its shader use.
        material = slot.material if slot.link == "OBJECT" else mesh.materials[i]
        materials.append(material)
    attr = mesh.attributes.get("material_index")
    if attr is None:
        face_slots = [0] * len(mesh.polygons)
    else:
        _require(attr.domain == "FACE" and attr.data_type == "INT"
                 and len(attr.data) == len(mesh.polygons), "原生面材质索引属性无效")
        raw = array("i", [0]) * len(mesh.polygons)
        if raw:
            attr.data.foreach_get("value", raw)
        _require(all(0 <= i < max(1, count) for i in raw),
                 "原生面材质索引越界；未猜测着色器归属")
        face_slots = list(raw)
    return materials if count else [None], face_slots


def _socket_number(node, name, fallback):
    socket = node.inputs.get(name)
    return (_unit(socket.default_value, fallback) if socket is not None and not socket.is_linked
            else fallback)


def _descriptor(material):
    display = _mat05.DEFAULT_EMPTY_RGB if material is None else material.diffuse_color
    color = _rgb(display, _mat05.DEFAULT_EMPTY_RGB)
    return {"name": material.name if material is not None else None, "kind": "solid",
            "color": color, "opacity": 1.0, "alphaMode": "OPAQUE",
            "roughness": _unit(material.roughness, .5) if material is not None else .5,
            "metalness": _unit(material.metallic, 0.) if material is not None else 0.,
            "texture": None, "reason": None}


def _identity_mapping(node):
    m, color = node.texture_mapping, node.color_mapping
    return (m.vector_type == "POINT" and tuple(m.translation) == (0., 0., 0.)
            and tuple(m.rotation) == (0., 0., 0.) and tuple(m.scale) == (1., 1., 1.)
            and not m.use_min and not m.use_max and (m.mapping_x, m.mapping_y, m.mapping_z) == ("X", "Y", "Z")
            and m.mapping == "FLAT" and not color.use_color_ramp and color.blend_factor == 0.
            and color.brightness == color.contrast == color.saturation == 1.)


def _uv_map(mesh, node, cache):
    layers = mesh.uv_layers
    _require(0 < len(layers) <= _uv01.MAX_UV_MAPS, "没有受支持的原生 UV 图层")
    vector = node.inputs.get("Vector")
    _require(vector is not None and len(vector.links) <= 1, "图像 Vector 输入无效")
    name = ""
    if vector.is_linked:
        link = vector.links[0]
        uv = link.from_node
        _require(_mat21._valid_link(link) and uv.type == "UVMAP" and not uv.mute
                 and link.from_socket.identifier == "UV" and not uv.from_instancer,
                 "仅支持默认渲染 UV 或直接 UV Map；不猜测其他 Vector 网络")
        name = uv.uv_map
    if not name:
        active = [layer.name for layer in layers if layer.active_render]
        _require(len(active) == 1, "找不到唯一原生渲染 UV 图层")
        name = active[0]
    _require(_uv01._exact_name(name), "原生 UV 名称无效")
    if name not in cache:
        layer = layers.get(name)
        _require(layer is not None and layer.name == name and len(layer.uv) == len(mesh.loops),
                 "指定 UV 图层缺失或原生角点数量不符")
        values = [tuple(float(v) for v in entry.vector) for entry in layer.uv]
        _require(all(len(uv) == 2 and all(isfinite(v) for v in uv) for uv in values),
                 "原生 UV 包含非有限坐标")
        cache[name] = values
    return name


def _image(image, cache):
    pointer = image.as_pointer() if image is not None else 0
    if pointer not in cache:
        _require(image is not None and image.alpha_mode in {"STRAIGHT", "NONE"},
                 "仅支持直通或忽略 Alpha 的单视图原生打包图像")
        packed = _ref._safe_packed(image, header_only=False)
        _require(packed is not None, "仅支持已验证的单视图原生打包 PNG/JPEG")
        raw, fmt, dims = packed
        _require(image.colorspace_settings.name in _COLOR_SPACES,
                 "原生图像颜色空间尚未验证")
        if image.has_data:
            native = tuple(image.size)
            _require(native == dims or (fmt == "JPEG" and native == tuple(reversed(dims))),
                     "原生图像尺寸与打包图像不符")
            dims = native
        cache[pointer] = {"id": sha256(raw).hexdigest(), "mime": _ref._FORMATS[fmt][1],
                          "dimensions": list(dims), "colorSpace": _COLOR_SPACES[image.colorspace_settings.name]}
    return cache[pointer]


def _material(material, mesh, uv_cache, image_cache, assets):
    row = _descriptor(material)
    if material is None:
        return row
    try:
        _, shader, base = _mat21._graph(material)
        row["roughness"] = _socket_number(shader, "Roughness", row["roughness"])
        row["metalness"] = _socket_number(shader, "Metallic", row["metalness"])
        alpha = shader.inputs.get("Alpha")
        _require(alpha is not None and len(alpha.links) <= 1, "原生 Alpha 输入无效")
        if not base.is_linked:
            row["color"] = _rgb(base.default_value, row["color"])
            _require(not alpha.is_linked and isfinite(alpha.default_value), "不支持现有程序化 Alpha 网络")
            row["opacity"] = _unit(alpha.default_value, 1.)
            row["alphaMode"] = "OPAQUE" if row["opacity"] == 1. else "CONSTANT"
            return row
        node = _mat21._texture_node(base)
        _require(node is not None and not node.mute and _mat21._valid_link(base.links[0]),
                 "不支持现有非直连或静音的 Base Color 着色网络")
        _require(node.projection == "FLAT" and _identity_mapping(node)
                 and node.interpolation in {"Linear", "Closest"}
                 and node.extension in {"REPEAT", "EXTEND", "MIRROR"},
                 "原生图像投影、映射、过滤或延展尚未验证")
        image = node.image
        image_info = _image(image, image_cache)
        uv = _uv_map(mesh, node, uv_cache)
        if alpha.is_linked:
            link = alpha.links[0]
            _require(_mat21._valid_link(link) and link.from_node == node
                     and link.from_socket.identifier == "Alpha" and image.alpha_mode == "STRAIGHT",
                     "仅支持同一原生图像的直接 Alpha 链接")
            alpha_mode, opacity = "IMAGE", 1.
        else:
            _require(isfinite(alpha.default_value), "原生 Alpha 数值无效")
            opacity = _unit(alpha.default_value, 1.)
            alpha_mode = "OPAQUE" if opacity == 1. else "CONSTANT"
        row.update({"kind": "texture", "color": [1., 1., 1.], "opacity": opacity,
                    "alphaMode": alpha_mode,
                    "texture": {**image_info, "interpolation": node.interpolation,
                                "extension": node.extension, "uvMap": uv}})
        assets[image_info["id"]] = image, image_info["mime"]
    except (ValueError, RuntimeError, TypeError, AttributeError, ReferenceError, OverflowError) as error:
        # Do not silently pretend a complex graph is its diffuse value.
        row.update({"kind": "solid", "texture": None, "opacity": 1., "alphaMode": "OPAQUE",
                    "reason": str(error) if isinstance(error, ValueError) else "原生材质纹理无法安全读取"})
    return row


def _snapshot(original, evaluated, displayed, preview, loop_limit):
    obj, mesh = _display_pair(original, evaluated, displayed, preview, loop_limit)
    slots, face_slots = _slots(obj, mesh)
    uv_cache, image_cache, assets, palette, face_materials = {}, {}, {}, [], []
    indexes = {}
    for slot in face_slots:
        material = slots[slot]
        key = material.as_pointer() if material is not None else None
        if key not in indexes:
            indexes[key] = len(palette)
            palette.append(_material(material, mesh, uv_cache, image_cache, assets))
        face_materials.append(indexes[key])
    mesh.calc_loop_triangles()
    _require(len(mesh.loop_triangles) <= _MAX_TRIANGLES, "原生三角形超过显示上限")
    triangles = []
    for triangle in mesh.loop_triangles:
        face = triangle.polygon_index
        vertices, loops = list(triangle.vertices), list(triangle.loops)
        _require(0 <= face < len(face_materials) and len(vertices) == len(loops) == 3,
                 "原生三角形或面索引无效")
        polygon = mesh.polygons[face]
        for vertex, loop in zip(vertices, loops):
            _require(polygon.loop_start <= loop < polygon.loop_start + polygon.loop_total
                     and 0 <= loop < len(mesh.loops) and mesh.loops[loop].vertex_index == vertex,
                     "原生三角形顶点与角点索引不一致")
        material = face_materials[face]
        descriptor = palette[material]
        coords = uv_cache[descriptor["texture"]["uvMap"]] if descriptor["kind"] == "texture" else None
        triangles.append({"vertices": vertices, "face": face, "material": material,
                          "uv": [list(coords[loop]) for loop in loops] if coords is not None else None})
    # Assets only for actually used native triangle material rows, not an
    # arbitrary material catalog or a stale asset from a prior revision.
    used = {palette[t["material"]]["texture"]["id"] for t in triangles
            if palette[t["material"]]["kind"] == "texture"}
    return {"block": None, "vertexCount": len(mesh.vertices), "faceCount": len(mesh.polygons), "triangles": triangles,
            "materials": palette}, {key: value for key, value in assets.items() if key in used}


def material_texture_snapshot(original, *, evaluated=None, displayed=None, preview=False, loop_limit=_MAX_LOOPS):
    """Exact display triangle order, native corner UV and material descriptors."""
    try:
        return _snapshot(original, evaluated, displayed, preview, loop_limit)[0]
    except (ValueError, RuntimeError, TypeError, AttributeError, IndexError, ReferenceError, OverflowError) as error:
        return _blocked(str(error) if isinstance(error, ValueError) else "原生材质纹理布局无法安全读取")


def material_texture_bytes(original, asset_id, *, evaluated=None, displayed=None, preview=False, loop_limit=_MAX_LOOPS):
    """Read the exact referenced packed asset in the same authorized snapshot."""
    _require(type(asset_id) is str and len(asset_id) == 64 and all(c in "0123456789abcdef" for c in asset_id),
             "原生图像资产标识无效")
    _, assets = _snapshot(original, evaluated, displayed, preview, loop_limit)
    _require(asset_id in assets, "当前显示网格未引用此受支持的打包图像")
    image, mime = assets[asset_id]
    packed = _ref._safe_packed(image, header_only=False)
    _require(packed is not None and sha256(packed[0]).hexdigest() == asset_id
             and _ref._FORMATS[packed[1]][1] == mime, "打包图像内容已变化")
    return {"mime": mime, "imageBase64": b64encode(packed[0]).decode("ascii")}
