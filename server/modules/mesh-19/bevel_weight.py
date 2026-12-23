"""Edit only Blender's named edge-domain bevel weight attribute."""
import math
import struct

NAME = "bevel_weight_edge"


def bevel_weight_value(value):
    if (type(value) not in (float, int) or value < 0 or value > 1
            or not math.isfinite(value)):
        raise ValueError("边倒角权重必须在 0 到 1 之间")
    return 0.0 if value == 0 else struct.unpack("f", struct.pack("f", value))[0]


def set_bevel_weight(bm, edges, value):
    """Return changed count without altering topology or creating empty layers."""
    weight = bevel_weight_value(value)
    selected = tuple(edges)
    if not selected or any(edge.hide or any(v.hide for v in edge.verts) for edge in selected):
        raise ValueError("请选择可见边来设置倒角权重")
    layer = bm.edges.layers.float.get(NAME)
    if layer is None:
        if not weight:
            return 0
        # Adding a custom-data layer can replace every BMEdge backing element.
        bm.edges.index_update()
        indices = tuple(edge.index for edge in selected)
        layer = bm.edges.layers.float.new(NAME)
        if layer.name != NAME:
            raise ValueError("原文件的边倒角权重属性类型不匹配")
        bm.edges.ensure_lookup_table()
        changed = tuple(bm.edges[i] for i in indices)
    else:
        changed = tuple(edge for edge in selected if edge[layer] != weight)
    for edge in changed:
        edge[layer] = weight
    return len(changed)
