"""MESH-147 strict native Select Sharp Edges leaf."""
import math
import bpy
import bmesh
_MAX_SHARPNESS=math.pi
def _need(v,m):
    if not v: raise ValueError("原生 Select Sharp Edges："+m)
def _counts(m): return len(m.vertices),len(m.edges),len(m.polygons),len(m.loops)
def _coords(m): return [tuple(round(float(x),8) for x in v.co) for v in m.vertices]
def _selection(m): return {"v":[v.index for v in m.vertices if v.select],"e":[e.index for e in m.edges if e.select],"f":[p.index for p in m.polygons if p.select]}
def _hidden(m): return {"v":[v.index for v in m.vertices if v.hide],"e":[e.index for e in m.edges if e.hide],"f":[p.index for p in m.polygons if p.hide]}
def _edges(m):
    c=_coords(m); return sorted(tuple(sorted((c[e.vertices[0]],c[e.vertices[1]]))) for e in m.edges)
def _faces(m):
    c=_coords(m); return sorted(tuple(sorted(c[i] for i in p.vertices)) for p in m.polygons)
def _uv(m):
    c=_coords(m);out=[]
    for p in m.polygons:
        ls=[]
        for layer in m.uv_layers:ls.append(tuple(sorted((c[m.loops[l].vertex_index],tuple(round(float(v),8) for v in layer.data[l].uv)) for l in p.loop_indices)))
        out.append(tuple(ls))
    return sorted(out)
def _mat(m):
    c=_coords(m);return sorted((tuple(sorted(c[i] for i in p.vertices)),int(p.material_index)) for p in m.polygons)
def _sharp(m):return [bool(e.use_edge_sharp) for e in m.edges]
def _validate(ob,data,*,editable,selectable,limit):
    _need(ob is not None and ob.type=="MESH" and ob.mode=="OBJECT" and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,"需要可见、可选的本地网格对象");m=ob.data;_need(not m.has_custom_normals and not m.shape_keys,"自定义法线或形态键尚不支持");_need(not any(x.show_viewport for x in ob.modifiers),"带活动视口修改器暂不支持");_need(max(len(m.vertices),len(m.edges),len(m.polygons))<=limit and len(m.loops)<=limit*4,"网格超过编辑上限");_need(isinstance(data,dict) and set(data)=={"sharpness"},"需要 sharpness");angle=data["sharpness"];_need(type(angle) in (int,float) and not isinstance(angle,bool) and math.isfinite(float(angle)) and 0<=float(angle)<=_MAX_SHARPNESS,"sharpness 必须是 [0,π] 内的有限弧度");_need(not any(_hidden(m).values()),"含隐藏元素的网格暂不支持");return m,float(angle)
def apply_select_sharp(ob,data,*,editable=lambda _:True,selectable=True,limit=30000):
    m,angle=_validate(ob,data,editable=editable,selectable=selectable,limit=limit);before_counts=_counts(m);before_coords=_coords(m);before_edges=_edges(m);before_faces=_faces(m);before_uv=_uv(m);before_slots=[s.name if s else None for s in m.materials];before_mat=_mat(m);before_hidden=_hidden(m);before_sharp=_sharp(m);before_sel=_selection(m);bpy.context.view_layer.objects.active=ob;ob.select_set(True)
    try:
        _need("FINISHED" in bpy.ops.object.mode_set(mode="EDIT"),"无法进入编辑模式");bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False);bm=bmesh.from_edit_mesh(m);bm.verts.ensure_lookup_table();bm.edges.ensure_lookup_table();bm.faces.ensure_lookup_table()
        for group in (bm.verts,bm.edges,bm.faces):
            for e in group:e.select_set(False)
        bmesh.update_edit_mesh(m,destructive=False);result=bpy.ops.mesh.edges_select_sharp(sharpness=angle);_need("FINISHED" in result,"Blender 原生 Select Sharp 未完成");_need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),"无法结束编辑模式")
    except Exception:
        if ob.mode!="OBJECT":bpy.ops.object.mode_set(mode="OBJECT")
        raise
    m.update();after_counts=_counts(m);after_coords=_coords(m);after_edges=_edges(m);after_faces=_faces(m);after_uv=_uv(m);after_slots=[s.name if s else None for s in m.materials];after_mat=_mat(m);after_hidden=_hidden(m);after_sharp=_sharp(m);after_sel=_selection(m);_need(after_counts==before_counts,"选择操作改变了网格计数");_need(after_coords==before_coords,"选择操作改变了坐标");_need(after_edges==before_edges,"选择操作改变了边拓扑");_need(after_faces==before_faces,"选择操作改变了面拓扑");_need(after_uv==before_uv,"选择操作意外改写了 UV");_need(after_slots==before_slots,"选择操作意外改变了材质槽");_need(after_mat==before_mat,"选择操作意外改写了材质");_need(after_hidden==before_hidden,"选择操作改变了隐藏状态");_need(after_sharp==before_sharp,"选择操作改变了锐边标记");_need(not any(before_sel[k] for k in before_sel),"调用前必须为空选区");_need(set(after_sel["e"]).issubset(set(range(len(m.edges)))),"边选择回读越界");return {"sharpness":angle,"counts":list(after_counts),"selected_edges":after_sel["e"],"selection":after_sel,"sharp_flags":after_sharp}
