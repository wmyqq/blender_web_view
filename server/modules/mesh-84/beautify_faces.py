"""Conservative native Beautify Faces adapter."""
import math, bmesh

def _need(ok,text):
    if not ok: raise ValueError("优化填充："+text)

def _finite(v): return all(math.isfinite(float(x)) for x in v.co)

def apply_beautify_faces(ob,data,*,editable,selectable,limit=30000):
    _need(type(data) is dict and set(data)=={"mode","ids"} and data["mode"]=="f","仅支持明确的面选择模式")
    _need(ob is not None and ob.type=="MESH" and ob.mode=="OBJECT" and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,"需要可见、可选的本地网格")
    m=ob.data
    _need(not len(m.uv_layers) and not len(m.color_attributes) and m.shape_keys is None,"带 UV、颜色或形态键的网格暂不支持")
    internal={"position",".edge_verts",".corner_vert",".corner_edge",".select_vert",".select_edge",".select_poly",".hide_vert",".hide_edge",".hide_poly","material_index","sharp_edge","sharp_face",".uv_seam","uv_seam"}
    _need(all(a.name in internal for a in m.attributes),"存在未认证的自定义属性")
    _need(max(len(m.vertices),len(m.edges),len(m.polygons))<=limit and len(m.loops)<=limit*4,"网格超过编辑上限")
    ids=data["ids"]
    _need(type(ids) is list and len(ids)==2 and all(type(i) is int and 0<=i<len(m.polygons) for i in ids) and len(set(ids))==2,"请选择两个不同的三角面")
    _need(all(not m.polygons[i].hide and len(m.polygons[i].vertices)==3 for i in ids),"仅支持可见三角面")
    bm=bmesh.new(use_operators=True)
    try:
        bm.from_mesh(m);bm.faces.ensure_lookup_table();bm.edges.ensure_lookup_table()
        faces=[bm.faces[i] for i in ids]
        _need(all(not f.hide and len(f.verts)==3 and all(not v.hide and _finite(v) for v in f.verts) for f in faces),"选择包含隐藏或非有限顶点")
        shared=[e for e in bm.edges if set(e.link_faces)==set(faces)]
        _need(len(shared)==1,"两个面必须共享一条边")
        _need(faces[0].material_index==faces[1].material_index and faces[0].smooth==faces[1].smooth,"两个面材质或平滑状态不同")
        ring=list(dict.fromkeys([*faces[0].verts,*faces[1].verts]))
        _need(len(ring)==4,"两个面必须组成四边形")
        normal=faces[0].normal;scale=max((v.co-ring[0].co).length for v in ring)
        _need(scale>1e-8 and all(abs((v.co-ring[0].co).dot(normal))<=scale*1e-6 for v in ring),"仅支持共面三角面")
        before_edges={tuple(sorted(v.index for v in e.verts)) for e in bm.edges};before_faces={tuple(sorted(v.index for v in f.verts)) for f in bm.faces}
        bmesh.ops.beautify_fill(bm,faces=faces,edges=shared,method="AREA");bm.normal_update()
        after_edges={tuple(sorted(v.index for v in e.verts)) for e in bm.edges};after_faces={tuple(sorted(v.index for v in f.verts)) for f in bm.faces}
        _need(before_edges!=after_edges and before_faces!=after_faces,"原生优化未改变对角线，未写入")
        _need(len(after_faces)==len(before_faces) and all(len(f.verts)==3 for f in bm.faces),"原生结果不是两个三角面")
        bm.to_mesh(m);m.update();return list(ids)
    finally: bm.free()
