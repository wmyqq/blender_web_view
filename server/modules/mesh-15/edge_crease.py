"""Edit only Blender's named edge-domain subdivision crease attribute."""
import math
import struct

NAME = "crease_edge"


def crease_value(value):
    if (type(value) not in (float, int) or value < 0 or value > 1
            or not math.isfinite(value)):
        raise ValueError("边折痕必须在 0 到 1 之间")
    return 0.0 if value == 0 else struct.unpack("f", struct.pack("f", value))[0]


def set_edge_crease(bm, edges, value):
    """Return changed count without altering topology or creating empty layers."""
    value = crease_value(value)
    selected = tuple(edges)
    if not selected or any(e.hide or any(v.hide for v in e.verts) for e in selected):
        raise ValueError("请选择可见边来设置折痕")
    layer = bm.edges.layers.float.get(NAME)
    if layer is None:
        if not value:
            return 0
        # Adding a custom-data layer can replace every BMEdge backing element.
        bm.edges.index_update()
        indices = tuple(e.index for e in selected)
        layer = bm.edges.layers.float.new(NAME)
        if layer.name != NAME:
            raise ValueError("原文件的边折痕属性类型不匹配")
        bm.edges.ensure_lookup_table()
        changed = tuple(bm.edges[i] for i in indices)
    else:
        changed = tuple(e for e in selected if e[layer] != value)
    for e in changed:
        e[layer] = value
    return len(changed)
