"""MESH-146 isolated native Sort Elements leaf."""
import bpy
import bmesh
_MAX_SELECTION=2000; _MAX_SEED=1_000_000
_DOMAINS={"VERT":"vertices","EDGE":"edges","FACE":"polygons"}; _SORT_TYPES={"REVERSE","RANDOMIZE","SELECTED","MATERIAL"}
def _need(v,m):
    if not v: raise ValueError("原生 Sort Elements："+m)
def _counts(m): return len(m.vertices),len(m.edges),len(m.polygons),len(m.loops)
def _coords(m): return [tuple(round(float(x),8) for x in v.co) for v in m.vertices]
def _selection(m): return {"v":[v.index for v in m.vertices if v.select],"e":[e.index for e in m.edges if e.select],"f":[p.index for p in m.polygons if p.select]}
def _hidden(m): return {"v":[v.index for v in m.vertices if v.hide],"e":[e.index for e in m.edges if e.hide],"f":[p.index for p in m.polygons if p.hide]}
def _canonical_edges(m):
    c=_coords(m); return sorted(tuple(sorted((c[e.vertices[0]],c[e.vertices[1]]))) for e in m.edges)
def _canonical_faces(m):
    c=_coords(m); return sorted(tuple(sorted(c[i] for i in p.vertices)) for p in m.polygons)
def _canonical_uv(m):
    c=_coords(m); out=[]
    for p in m.polygons:
        ls=[]
        for layer in m.uv_layers: ls.append(tuple(sorted((c[m.loops[l].vertex_index],tuple(round(float(v),8) for v in layer.data[l].uv)) for l in p.loop_indices)))
        out.append(tuple(ls))
    return sorted(out)
def _canonical_material(m):
    c=_coords(m); return sorted((tuple(sorted(c[i] for i in p.vertices)),int(p.material_index)) for p in m.polygons)
def _validate(ob,data,*,editable,selectable,limit):
    _need(ob is not None and ob.type=="MESH" and ob.mode=="OBJECT" and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,"需要可见、可选的本地网格对象")
    m=ob.data; _need(not m.has_custom_normals and not m.shape_keys,"自定义法线或形态键尚不支持"); _need(not any(x.show_viewport for x in ob.modifiers),"带活动视口修改器暂不支持"); _need(max(len(m.vertices),len(m.edges),len(m.polygons))<=limit and len(m.loops)<=limit*4,"网格超过编辑上限")
    _need(isinstance(data,dict) and set(data)=={"elements","ids","type","reverse","seed"},"需要 elements/ids/type/reverse/seed")
    domain=data["elements"]; _need(isinstance(domain,str) and domain in _DOMAINS,"只接受单一 VERT、EDGE 或 FACE 域"); typ=data["type"]; _need(isinstance(typ,str) and typ in _SORT_TYPES,"仅支持 REVERSE、RANDOMIZE、SELECTED、MATERIAL"); _need(type(data["reverse"]) is bool,"reverse 必须是布尔值")
    seed=data["seed"]; _need(type(seed) is int and 0<=seed<=_MAX_SEED,"seed 超出范围"); ids=data["ids"]; elems=getattr(m,_DOMAINS[domain]); _need(isinstance(ids,list) and 1<=len(ids)<=_MAX_SELECTION and len(ids)==len(set(ids)) and all(type(i) is int and 0<=i<len(elems) for i in ids),"元素选择已失效"); _need(not any(_hidden(m).values()),"含隐藏元素的网格暂不支持")
    return m,domain,list(ids),typ,bool(data["reverse"]),seed
def apply_sort_elements(ob,data,*,editable=lambda _:True,selectable=True,limit=30000):
    m,domain,ids,typ,reverse,seed=_validate(ob,data,editable=editable,selectable=selectable,limit=limit); before_counts=_counts(m); before_coords=_coords(m); before_hidden=_hidden(m); before_edges=_canonical_edges(m); before_faces=_canonical_faces(m); before_uv=_canonical_uv(m); before_slots=[s.name if s else None for s in m.materials]; before_mat=_canonical_material(m); selected_before=[before_coords[i] for i in ids] if domain=="VERT" else None
    bpy.context.view_layer.objects.active=ob; ob.select_set(True)
    try:
        _need("FINISHED" in bpy.ops.object.mode_set(mode="EDIT"),"无法进入编辑模式"); bpy.context.scene.tool_settings.mesh_select_mode={"VERT":(True,False,False),"EDGE":(False,True,False),"FACE":(False,False,True)}[domain]; bm=bmesh.from_edit_mesh(m); bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
        for group in (bm.verts,bm.edges,bm.faces):
            for e in group:e.select_set(False)
        collection={"VERT":bm.verts,"EDGE":bm.edges,"FACE":bm.faces}[domain]
        for i in ids: collection[i].select_set(True)
        bmesh.update_edit_mesh(m,destructive=False); result=bpy.ops.mesh.sort_elements(type=typ,elements={domain},reverse=reverse,seed=seed); _need("FINISHED" in result,"Blender 原生 Sort Elements 未完成"); _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),"无法结束编辑模式")
    except Exception:
        if ob.mode!="OBJECT": bpy.ops.object.mode_set(mode="OBJECT")
        raise
    m.update(); after_counts=_counts(m); after_coords=_coords(m); after_sel=_selection(m); after_hidden=_hidden(m); _need(after_counts==before_counts,"Sort Elements 改变了网格计数"); _need(sorted(after_coords)==sorted(before_coords),"Sort Elements 改变了坐标集合"); expected={"v":0,"e":0,"f":0}; expected[{"VERT":"v","EDGE":"e","FACE":"f"}[domain]]=len(ids); _need({k:len(v) for k,v in after_sel.items()}==expected,"改变了选择数量"); _need(after_hidden==before_hidden,"改变了隐藏状态"); _need(_canonical_edges(m)==before_edges,"改变了边界拓扑"); _need(_canonical_faces(m)==before_faces,"改变了面拓扑"); _need(_canonical_uv(m)==before_uv,"意外改写了 UV"); slots=[s.name if s else None for s in m.materials]; _need(slots==before_slots,"意外改变了材质槽"); _need(_canonical_material(m)==before_mat,"意外改写了材质"); selected_after=[after_coords[i] for i in ids] if domain=="VERT" else None
    if domain=="VERT" and typ=="REVERSE" and len(ids)>1:_need(selected_after==list(reversed(selected_before)),"REVERSE 未按选区反转顺序")
    return {"elements":domain,"ids":ids,"type":typ,"reverse":reverse,"seed":seed,"before_counts":list(before_counts),"after_counts":list(after_counts),"selection":after_sel,"selected_before":selected_before,"selected_after":selected_after}
