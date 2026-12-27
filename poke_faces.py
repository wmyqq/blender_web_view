"""Generalized native Poke Faces adapter.

The browser contract is intentionally narrower than Blender's operator only where
there is a data-safety reason (hidden geometry, non-finite coordinates, or an
invalid/degenerate result).  Convexity and planarity are not safe substitutes
for Blender's native bmesh.ops.poke semantics: valid concave and non-planar
n-gons are accepted by Blender and must remain accepted here.
"""
import math
import bmesh


def _finite_vertex(vert):
    return all(math.isfinite(float(value)) for value in vert.co)


def poke_visible_faces(bm, faces, *, limit):
    selection = tuple(faces)
    if not selection:
        raise ValueError("请先选择要做中心细分的面")

    # Validate the selection without changing the BMesh.  Hidden edges/verts
    # are rejected because they cannot be represented faithfully by the web
    # selection, while n-gon shape is deliberately left to Blender's operator.
    for face in selection:
        if face.hide or len(face.verts) < 3:
            raise ValueError("面中心细分仅支持可见的三角面及多边形")
        if any(v.hide for v in face.verts) or any(e.hide for e in face.edges):
            raise ValueError("面中心细分仅支持完全可见的面")
        if any(not _finite_vertex(v) for v in face.verts):
            raise ValueError("面中心细分不能处理非有限坐标")
        if not math.isfinite(float(face.calc_area())) or face.calc_area() <= 1e-12:
            raise ValueError("不能细分退化面")

    spokes = sum(len(face.verts) for face in selection)
    if (max(len(bm.verts) + len(selection),
            len(bm.edges) + spokes,
            len(bm.faces) - len(selection) + spokes) > limit
            or sum(len(f.verts) for f in bm.faces) + 2 * spokes > limit * 4):
        raise ValueError("面中心细分结果会超过网格上限")

    # Use Blender's weighted native operation for every accepted polygon.  Do
    # not triangulate or recalculate the center in Python: both change the
    # center and the fan order for concave/non-planar faces.
    result = bmesh.ops.poke(
        bm,
        faces=selection,
        offset=0.0,
        center_mode="MEAN_WEIGHTED",
        use_relative_offset=False,
    )
    created = result.get("faces", ())
    created_verts = result.get("verts", ())
    if len(created_verts) != len(selection) or len(created) != spokes:
        raise ValueError("面中心细分未生成完整的原生扇面，未写入")
    if any(len(face.verts) != 3
           or not math.isfinite(float(face.calc_area()))
           or face.calc_area() <= 1e-12
           for face in created):
        raise ValueError("面中心细分生成了无效三角面，未写入")
    return created
