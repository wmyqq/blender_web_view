"""Restricted two-vertex version of Blender's Connect Vertex Path."""
import bmesh


def connect_vertex_path(bm, chosen):
    endpoints = list(chosen)
    if len(endpoints) != 2 or len(set(endpoints)) != 2 or any(v.hide for v in endpoints):
        raise ValueError("请选择两个不同且可见的顶点")
    if bm.edges.get(tuple(endpoints)) is not None:
        raise ValueError("两个顶点已直接相连")
    hidden_faces = [f for f in bm.faces if f.hide or any(e.hide for e in f.edges)]
    hidden_verts = [v for v in bm.verts if v.hide]
    preserved = [(f, tuple(f.verts)) for f in hidden_faces]
    original_faces = len(bm.faces)
    bm.normal_update()
    result = bmesh.ops.connect_vert_pair(
        bm, verts=endpoints, verts_exclude=hidden_verts, faces_exclude=hidden_faces
    )
    if not result["edges"] or len(bm.faces) <= original_faces:
        raise ValueError("未找到可切分面的连接路径")
    if any(not f.is_valid or tuple(f.verts) != ring for f, ring in preserved):
        raise ValueError("路径会改变隐藏面，未保存")
    return endpoints
