"""Scoped limited dissolve for a temporary Blender BMesh."""
import math
import bmesh


def dissolve_faces(bm, chosen, angle):
    if type(angle) not in (float, int) or not math.isfinite(angle) or not 0 <= angle <= 180:
        raise ValueError("角度必须在 0 到 180 度之间")
    region = set(chosen)
    if not region or any(face.hide for face in region):
        raise ValueError("请选择可见面")
    edges = {edge for face in region for edge in face.edges}
    if any(len(e.link_faces) > 2 for e in edges):
        raise ValueError("有限溶解暂不支持选区内的非流形边")
    interior = [e for e in edges if not e.hide and e.is_manifold and
                all(f in region for f in e.link_faces)]
    if not interior:
        raise ValueError("所选面没有可溶解的共享边")
    verts = {v for f in region for v in f.verts if not v.hide and
             all(f in region for f in v.link_faces) and
             all(not e.hide and not e.is_wire for e in v.link_edges)}
    preserved = [(f, tuple(f.verts)) for f in bm.faces if f not in region]
    face_count = len(bm.faces)
    bm.normal_update()
    bmesh.ops.dissolve_limit(
        bm, angle_limit=math.radians(angle), use_dissolve_boundaries=False,
        verts=sorted(verts, key=lambda v:v.index), edges=sorted(interior, key=lambda e:e.index),
        delimit={'NORMAL','MATERIAL','SEAM','SHARP','UV'},
    )
    if len(bm.faces) >= face_count:
        raise ValueError("没有低于阈值且允许溶解的共享边")
    if any(not f.is_valid or tuple(f.verts) != ring for f,ring in preserved):
        raise ValueError("结果会改变未选面，未保存")
