"""Change Blender's native UV seam flag on selected, visible BMesh edges."""


def set_edge_seam(edges, seam):
    if type(seam) is not bool:
        raise ValueError("无效的接缝标记状态")
    edges = tuple(edges)
    if not edges or any(edge.hide or any(v.hide for v in edge.verts) for edge in edges):
        raise ValueError("仅支持完全可见的选中边")
    changed = [edge for edge in edges if edge.seam != seam]
    for edge in changed:
        edge.seam = seam
    return len(changed)
