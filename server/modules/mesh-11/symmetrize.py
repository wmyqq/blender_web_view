"""Native, face-scoped Symmetrize for isolated selected components."""
import math

import bmesh


_SOURCE_DIRECTIONS = {
    "-X": "-X", "+X": "X",
    "-Y": "-Y", "+Y": "Y",
    "-Z": "-Z", "+Z": "Z",
}
_MAX_DISTANCE = 1.0


def symmetrize_faces(bm, selected, direction, distance):
    """Run Blender's operator in object-local space on an explicit face region.

    No selected face may touch an unselected face or an unselected loose
    edge even at a vertex. The worker commits only after complete success.
    """
    if not isinstance(direction, str) or direction not in _SOURCE_DIRECTIONS:
        raise ValueError("无效的对称化源方向")
    if (
        type(distance) not in (float, int)
        or not 0 <= distance <= _MAX_DISTANCE
        or not math.isfinite(distance)
    ):
        raise ValueError("对称化合并距离必须在 0 到 1 之间")

    faces = set(selected)
    if not faces or any(not f.is_valid or f.hide for f in faces):
        raise ValueError("请选择可见的面进行对称化")
    edges = {edge for face in faces for edge in face.edges}
    verts = {vert for face in faces for vert in face.verts}
    if (
        any(edge.hide for edge in edges)
        or any(vert.hide or any(edge not in edges for edge in vert.link_edges)
               or any(face not in faces for face in vert.link_faces) for vert in verts)
    ):
        raise ValueError("对称化当前仅支持与未选或隐藏拓扑不相连的选区")

    axis = "XYZ".index(direction[1])
    sign = -1 if direction[0] == "-" else 1
    if not any(sign * vert.co[axis] > distance for vert in verts):
        raise ValueError("对称化源侧没有可复制的几何")

    # Stable BMesh traversal; do not expose order of Python sets to the native operator.
    geom = (
        [vert for vert in bm.verts if vert in verts]
        + [edge for edge in bm.edges if edge in edges]
        + [face for face in bm.faces if face in faces]
    )
    result = bmesh.ops.symmetrize(
        bm, input=geom, direction=_SOURCE_DIRECTIONS[direction],
        dist=float(distance), use_shapekey=False,
    )
    return result
