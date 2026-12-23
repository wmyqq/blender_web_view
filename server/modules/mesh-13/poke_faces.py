"""Bounded native Poke Faces for visible convex, planar triangles and quads."""
import math
import bmesh


def poke_visible_faces(bm, faces, *, limit):
    selection = tuple(faces)
    if not selection:
        raise ValueError("请先选择要做中心细分的面")
    spokes = 0
    for face in selection:
        if (face.hide or len(face.verts) not in (3, 4)
                or any(v.hide for v in face.verts) or any(e.hide for e in face.edges)):
            raise ValueError("面中心细分仅支持完全可见的三角面和四边面")
        coords = [v.co for v in face.verts]
        scale = max((x-y).length for x in coords for y in coords)
        if not math.isfinite(scale) or scale <= 0:
            raise ValueError("不能细分退化面")
        # Work in face-relative units so large and tiny models use the same tolerance.
        local = [(co-coords[0])/scale for co in coords]
        n = (local[1]-local[0]).cross(local[2]-local[0])
        if n.length <= 1e-7:
            raise ValueError("不能细分退化面")
        n.normalize()
        if any(abs(p.dot(n))>1e-6 for p in local):
            raise ValueError("面中心细分仅支持平面")
        for i, current in enumerate(local):
            before, after = local[i-1], local[(i+1)%len(local)]
            if (current-before).cross(after-current).dot(n) <= 1e-7:
                raise ValueError("面中心细分仅支持凸面")
        spokes += len(coords)

    if (max(len(bm.verts)+len(selection), len(bm.edges)+spokes,
            len(bm.faces)-len(selection)+spokes)>limit
            or sum(len(f.verts) for f in bm.faces)+2*spokes>limit*4):
        raise ValueError("面中心细分结果会超过网格上限")
    result=bmesh.ops.poke(bm,faces=selection,offset=0.0,center_mode="MEAN_WEIGHTED",use_relative_offset=False)
    created=result["faces"]
    if (len(created)!=spokes or len(result["verts"])!=len(selection)
            or any(len(f.verts)!=3 or not math.isfinite(f.calc_area()) or f.calc_area()<=0 for f in created)):
        raise ValueError("面中心细分未生成有效三角面，未写入")
    return created
