"""One Blender-native vertex smoothing step, restricted to visible neighborhoods."""
import math

import bmesh

FACTOR = 0.5


def smooth_visible_vertices(bm, vertices):
    selection = tuple(vertices)
    if not selection:
        raise ValueError("请先选择要平滑的顶点")
    for vert in selection:
        if (vert.hide or any(edge.hide or edge.other_vert(vert).hide
                             for edge in vert.link_edges)):
            raise ValueError("平滑顶点不支持隐藏的相邻边或顶点")
    before = [tuple(v.co) for v in selection]
    bmesh.ops.smooth_vert(
        bm, verts=selection, factor=FACTOR,
        use_axis_x=True, use_axis_y=True, use_axis_z=True,
    )
    after = [tuple(v.co) for v in selection]
    if not all(math.isfinite(c) for co in after for c in co):
        raise ValueError("平滑结果包含无效坐标，未写入")
    return sum(a != b for a, b in zip(before, after))
