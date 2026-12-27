"""UV-16: numerical editing of explicitly addressed original Blender UV corners.

The web UV editor supplies its own selection, pivot and already-snapped values.
Do not enter native Edit Mode or run a native selection flush: those operations
can implicitly include coincident UVs, change selection flags, or change topology.
Only the existing active CORNER FLOAT2 attribute is written.
"""
import math
import struct

import bpy


_MAX_FLOAT32 = 3.4028234663852886e38
_PARAMETERS = {"G": "delta", "R": "angle", "S": "scale"}
_COMMON = {"uvMap", "corners", "kind", "pivot"}
_HIDE_ATTRIBUTES = ((".hide_vert", "POINT"), (".hide_edge", "EDGE"), (".hide_poly", "FACE"))


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _number(value):
    # Bounds are checked before conversion so even arbitrarily large incoming
    # Python integers are rejected rather than overflowing the conversion.
    _require(type(value) in (int, float) and -_MAX_FLOAT32 <= value <= _MAX_FLOAT32,
             "UV 变换参数必须为有限的 Float32 范围数值")
    return float(value)


def _pair(value):
    _require(type(value) is list and len(value) == 2, "UV 变换需要一对二维参数")
    return tuple(_number(component) for component in value)


def _transform(data):
    _require(type(data) is dict and type(data.get("kind")) is str and data["kind"] in _PARAMETERS,
             "不支持的 UV 变换：仅支持 G、R、S")
    kind = data["kind"]
    key = _PARAMETERS[kind]
    _require(data.keys() == _COMMON | {key}, "UV 变换参数不完整或含有未知字段")
    pu, pv = _pair(data["pivot"])
    if kind == "G":
        du, dv = _pair(data[key])
        return lambda u, v: (u if du == 0.0 else u + du,
                             v if dv == 0.0 else v + dv)
    if kind == "R":
        angle = _number(data[key])
        if angle == 0.0:
            return lambda u, v: (u, v)
        co, si = math.cos(angle), math.sin(angle)
        return lambda u, v: (pu + (u - pu) * co - (v - pv) * si,
                             pv + (u - pu) * si + (v - pv) * co)
    su, sv = _pair(data[key])
    # Writing a scale of one on one axis must not perturb that axis, even
    # when cancellation around a very distant pivot would lose precision.
    return lambda u, v: (u if su == 1.0 else pu + (u - pu) * su,
                         v if sv == 1.0 else pv + (v - pv) * sv)


def _native_pair(pair, uv_tools):
    _require(all(math.isfinite(x) and -_MAX_FLOAT32 <= x <= _MAX_FLOAT32 for x in pair),
             "UV 变换结果溢出 Float32 范围，未写入")
    rounded = struct.unpack("=2f", struct.pack("=2f", *pair))
    _require(all(uv_tools._coord_bounded(x) for x in rounded), "结果 UV 坐标超出存档范围，未写入")
    return rounded


def uv_transform_block(obj, limit, *, uv_metadata, uv_tools):
    """Read-only availability guard; exact UV map and corner checks run on confirm."""
    _require(type(limit) is int and limit > 0, "网格上限无效")
    info = uv_metadata(obj, limit * 4)
    if info["block"] is not None:
        return info["block"]
    if info["active"] is None:
        return "网格没有已有的活动 UV 图层"
    mesh = obj.data
    if (obj.mode != "OBJECT" or not obj.is_editable or not mesh.is_editable
            or mesh.users - int(mesh.use_fake_user) != 1
            or obj.library is not None or mesh.library is not None or mesh.is_evaluated
            or obj.override_library is not None or mesh.override_library is not None
            or obj.hide_select or obj not in bpy.context.selectable_objects):
        return "当前原始网格不可写或为共享数据"
    if not uv_tools._shape_limit(mesh, limit):
        return "网格超过当前编辑上限"
    for name, domain in _HIDE_ATTRIBUTES:
        attr = mesh.attributes.get(name)
        if attr is not None and (attr.data_type != "BOOLEAN" or attr.domain != domain):
            return "原生隐藏属性的类型或域无效"
    try:
        uv_tools._writable_uv_attribute(mesh, info["active"])
        uv_tools._flag_attributes(mesh, info["active"])
    except ValueError as error:
        return str(error)
    return None


def _resolve_corners(mesh, raw):
    _require(type(raw) is list and 1 <= len(raw) <= len(mesh.loops),
             "请选择至少一个且不超过网格角点总数的 UV 角点")
    by_ref, used_loops = {}, set()
    faces = {}
    for ref in raw:
        _require(type(ref) is dict and ref.keys() == {"face", "corner"},
                 "UV 角点引用必须包含原始面的编号与面内角点序号")
        face, corner = ref["face"], ref["corner"]
        _require(type(face) is int and 0 <= face < len(mesh.polygons) and
                 type(corner) is int and corner >= 0, "UV 面或角点序号无效")
        if face not in faces:
            polygon = mesh.polygons[face]
            _require(not polygon.hide, "所选 UV 角点属于隐藏面")
            start, count = polygon.loop_start, polygon.loop_total
            _require(start >= 0 and count >= 3 and start + count <= len(mesh.loops),
                     "原始网格面或角点无效")
            faces[face] = start, count
        start, count = faces[face]
        _require(corner < count, "所选 UV 面内角点不存在")
        index = start + corner
        _require(index not in used_loops, "存在重复的 UV 角点引用")
        loop = mesh.loops[index]
        vertex, edge = loop.vertex_index, loop.edge_index
        _require(0 <= vertex < len(mesh.vertices) and 0 <= edge < len(mesh.edges),
                 "原始网格面或角点无效")
        _require(not mesh.vertices[vertex].hide and not mesh.edges[edge].hide,
                 "所选 UV 角点引用隐藏的原始顶点或边")
        used_loops.add(index)
        by_ref[face, corner] = index
    return sorted(by_ref.items())


def uv_transform_selected(obj, data, limit, *, uv_metadata, uv_tools, preview=False):
    """Resolve all references and stage all Float32 writes before any mutation."""
    _require(type(preview) is bool, "预览状态无效")
    transform = _transform(data)
    block = uv_transform_block(obj, limit, uv_metadata=uv_metadata, uv_tools=uv_tools)
    _require(block is None, block or "当前网格不可写")
    mesh, name = obj.data, data["uvMap"]
    _require(type(name) is str and mesh.uv_layers.active.name == name, "活动 UV 图层已失效")
    refs = _resolve_corners(mesh, data["corners"])
    attribute = uv_tools._writable_uv_attribute(mesh, name)
    changes, values = [], []
    for (face, corner), index in refs:
        before = tuple(attribute.data[index].vector)
        _require(all(uv_tools._coord_bounded(x) for x in before), "原始 UV 坐标含非有限值或超出范围")
        after = _native_pair(transform(*before), uv_tools)
        if after != before:
            _require(not attribute.data[index].is_property_readonly("vector"),
                     "现有 UV 图层的角点属性不可写")
            changes.append((index, before, after))
        else:
            # Preview exact persisted value, including original signed zeros.
            after = before
        values.append({"face": face, "corner": corner, "uv": list(after)})
    if not preview:
        _require(bool(changes), "UV 坐标未变化，未写入")
        uv_tools._write_coordinates(mesh, attribute, changes)
    return {"uvMap": name, "kind": data["kind"], "cornerCount": len(values), "changedLoops": len(changes),
            "coordinates": values, "preview": preview}
