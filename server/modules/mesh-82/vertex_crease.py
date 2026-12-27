"""Absolute editor for Blender's native POINT/FLOAT vertex crease.

Crease is stored in the original Mesh attribute, with native float32 precision.
No BMesh round-trip, topology edit, modifier application or selection rewrite.
"""
import math
import struct


NAME = "crease_vert"


def _need(condition, message):
    if not condition:
        raise ValueError(message)


def vertex_crease_value(value):
    """Validate JSON number; round to native float32 once, never display bins."""
    _need(type(value) in (int, float) and 0 <= value <= 1
          and math.isfinite(value), "顶点折痕必须在 0 到 1 之间")
    return 0.0 if value == 0 else struct.unpack("f", struct.pack("f", value))[0]


def apply_vertex_crease(ob, data, *, editable, selectable, limit=30000):
    """Set selected original point weights; return ordered Web selection IDs.

    The caller owns the archive transaction and supplies project eligibility
    (local, single-user original mesh) and current view-layer selectability.
    This routine independently validates all input and native attribute state
    before creating or changing an attribute. An absent layer plus zero, or
    a request which rounds to the existing native values, is a no-op error.
    """
    _need(type(data) is dict and set(data) == {"mode", "ids", "value"}
          and data["mode"] == "v", "顶点折痕仅支持顶点选择模式")
    value = vertex_crease_value(data["value"])
    _need(ob is not None and ob.type == "MESH" and ob.mode == "OBJECT"
          and not ob.data.is_editmode and editable(ob) and selectable
          and ob.visible_get() and not ob.hide_select, "当前原始网格不可编辑或选择")
    mesh = ob.data
    _need(max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) <= limit
          and len(mesh.loops) <= limit * 4, "网格超过编辑上限")
    ids = data["ids"]
    _need(type(ids) is list and 1 <= len(ids) <= 2000
          and all(type(i) is int and 0 <= i < len(mesh.vertices) for i in ids)
          and len(set(ids)) == len(ids), "选择已失效，或选择数量不正确")
    _need(not any(mesh.vertices[i].hide for i in ids), "选择包含已隐藏顶点")
    attribute = mesh.attributes.get(NAME)
    if attribute is not None:
        _need(attribute.domain == "POINT" and attribute.data_type == "FLOAT"
              and len(attribute.data) == len(mesh.vertices),
              "原文件的顶点折痕属性类型不匹配")
        before = tuple(float(item.value) for item in attribute.data)
        _need(all(math.isfinite(v) and 0.0 <= v <= 1.0 for v in before),
              "原文件的顶点折痕包含无效权重")
    else:
        before = (0.0,) * len(mesh.vertices)
    changed = [i for i in ids if before[i] != value]
    _need(bool(changed), "选中顶点的折痕没有变化，未写入")
    if attribute is None:
        # Preserve any active attribute the modeling document already had.
        active = mesh.attributes.active
        active_name = active.name if active is not None else None
        attribute = mesh.attributes.new(NAME, "FLOAT", "POINT")
        _need(attribute.name == NAME and attribute.domain == "POINT"
              and attribute.data_type == "FLOAT"
              and len(attribute.data) == len(mesh.vertices),
              "无法建立原生顶点折痕属性")
        if active_name is not None and mesh.attributes.active is not None:
            if mesh.attributes.active.name != active_name:
                mesh.attributes.active_index = next(
                    i for i, current in enumerate(mesh.attributes)
                    if current.name == active_name
                )
    for i in changed:
        attribute.data[i].value = value
    mesh.update()
    chosen = set(ids)
    _need(all(float(item.value) == (value if i in chosen else before[i])
              for i, item in enumerate(attribute.data)),
          "原生顶点折痕回读不一致，未保存")
    return list(ids)
