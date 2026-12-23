"""Change Blender's native sharp flag on selected, visible BMesh edges."""


def set_edge_sharp(edges, sharp):
    if type(sharp) is not bool:
        raise ValueError("无效的锐边标记状态")
    edges = tuple(edges)
    if not edges or any(edge.hide or any(v.hide for v in edge.verts) for edge in edges):
        raise ValueError("仅支持完全可见的选中边")
    smooth = not sharp
    changed = [edge for edge in edges if edge.smooth != smooth]
    for edge in changed:
        edge.smooth = smooth
    return len(changed)
