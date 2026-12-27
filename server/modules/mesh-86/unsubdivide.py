"""Strict native Un-Subdivide for a fully selected closed quad mesh."""
import bmesh

def _need(ok,text):
    if not ok: raise ValueError('反细分：'+text)

def apply_unsubdivide(ob,data,*,editable,selectable,limit=30000):
    _need(type(data) is dict and set(data)=={'mode','ids','iterations'} and data['mode']=='e' and type(data['iterations']) is int and 1<=data['iterations']<=2,'仅支持边选择模式及 1–2 次迭代')
    _need(ob is not None and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见、可选的本地网格')
    m=ob.data
    _need(not len(m.uv_layers) and not len(m.color_attributes) and m.shape_keys is None,'带 UV、颜色或形态键的网格暂不支持')
    internal={'position','.edge_verts','.corner_vert','.corner_edge','.select_vert','.select_edge','.select_poly','.hide_vert','.hide_edge','.hide_poly','material_index','sharp_edge','sharp_face','.uv_seam','uv_seam'}
    _need(all(a.name in internal for a in m.attributes),'存在未认证的自定义属性')
    _need(max(len(m.vertices),len(m.edges),len(m.polygons))<=limit and len(m.loops)<=limit*4,'网格超过编辑上限')
    ids=data['ids'];_need(type(ids) is list and len(ids)==len(m.edges) and len(set(ids))==len(ids) and all(type(i) is int and 0<=i<len(m.edges) for i in ids),'必须选择全部有效边')
    _need(all(not e.hide for e in m.edges) and all(not f.hide and len(f.vertices)==4 for f in m.polygons),'仅支持完全可见的四边面网格')
    bm=bmesh.new(use_operators=True)
    try:
        bm.from_mesh(m);bm.edges.ensure_lookup_table();bm.faces.ensure_lookup_table();bm.verts.ensure_lookup_table()
        chosen=[bm.edges[i] for i in ids];verts={v for e in chosen for v in e.verts}
        _need(len(verts)==len(bm.verts) and all(len(e.link_faces)==2 for e in bm.edges),'仅支持封闭流形网格且必须覆盖全部顶点')
        before=(len(bm.verts),len(bm.edges),len(bm.faces));
        _need(before[0]>=8 and before[1]>=12 and before[2]>=6,'网格规模不足以反细分')
        bmesh.ops.unsubdivide(bm,verts=list(verts),iterations=data['iterations']);bm.normal_update()
        _need(all(len(f.verts)==4 for f in bm.faces) and (len(bm.verts),len(bm.edges),len(bm.faces))!=before,'原生反细分没有产生有效简化')
        bm.to_mesh(m);m.update();return list(ids)
    finally: bm.free()
