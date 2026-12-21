"""Apply Blender's default dissolve-vertices operator on an isolated BMesh."""
import bmesh


def dissolve_vertices(bm, chosen):
    verts = list(chosen)
    if not verts or any(v.hide for v in verts):
        raise ValueError("请选择可见顶点")
    if any(e.hide for v in verts for e in v.link_edges) or any(
        f.hide for v in verts for f in v.link_faces
    ):
        raise ValueError("溶解会影响隐藏几何，未保存")
    original_count = len(bm.verts)
    bm.normal_update()
    bmesh.ops.dissolve_verts(
        bm, verts=verts, use_face_split=False, use_boundary_tear=False
    )
    if len(bm.verts) >= original_count:
        raise ValueError("没有可溶解的顶点")
