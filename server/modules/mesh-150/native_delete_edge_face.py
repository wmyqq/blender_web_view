"""MESH-150 strict native selected-face EDGE_FACE deletion leaf."""
from collections import Counter
import math
import bpy
import bmesh
_MAX_SELECTION=2000
def _need(value,message):
 if not value: raise ValueError("原生 Delete EDGE_FACE："+message)
def _counts(mesh): return len(mesh.vertices),len(mesh.edges),len(mesh.polygons),len(mesh.loops)
def _vertex_keys(mesh): return [tuple(float(v) for v in x.co) for x in mesh.vertices]
def _edge_keys(mesh,vertices=None):
 keys=vertices if vertices is not None else _vertex_keys(mesh); return [tuple(sorted((keys[int(e.vertices[0])],keys[int(e.vertices[1])]))) for e in mesh.edges]
def _face_key(mesh,p,vertices=None):
 keys=vertices if vertices is not None else _vertex_keys(mesh); return tuple(sorted(keys[int(i)] for i in p.vertices))
def _face_edge_keys(mesh,p,vertices=None):
 keys=vertices if vertices is not None else _vertex_keys(mesh); return {tuple(sorted((keys[int(pair[0])],keys[int(pair[1])]))) for pair in p.edge_keys}
def _selection(mesh): return {"v":[x.index for x in mesh.vertices if x.select],"e":[x.index for x in mesh.edges if x.select],"f":[x.index for x in mesh.polygons if x.select]}
def _hidden(mesh,vertices=None):
 keys=vertices if vertices is not None else _vertex_keys(mesh); edges=_edge_keys(mesh,keys); return {"v":[keys[x.index] for x in mesh.vertices if x.hide],"e":[edges[x.index] for x in mesh.edges if x.hide],"f":[_face_key(mesh,p,keys) for p in mesh.polygons if p.hide]}
def _material_slots(mesh): return [s.name if s else None for s in mesh.materials]
def _uv_names(mesh): return [x.name for x in mesh.uv_layers]
def _face_uv_records(mesh,vertices=None):
 keys=vertices if vertices is not None else _vertex_keys(mesh); state=[]
 for p in mesh.polygons:
  layers=[]
  for layer in mesh.uv_layers:
   corners=[]
   for i in p.loop_indices:
    vi=mesh.loops[i].vertex_index; corners.append((keys[int(vi)],tuple(round(float(v),8) for v in layer.data[i].uv)))
   layers.append(tuple(sorted(corners)))
  state.append((_face_key(mesh,p,keys),tuple(layers)))
 return state
def _face_uv_state(mesh,vertices=None): return sorted(_face_uv_records(mesh,vertices))
def _face_material_records(mesh,vertices=None): return [(_face_key(mesh,p,vertices),int(p.material_index)) for p in mesh.polygons]
def _face_material_state(mesh,vertices=None): return sorted(_face_material_records(mesh,vertices))
def _validate(ob,data,*,editable,selectable,limit):
 _need(ob is not None and ob.type=="MESH" and ob.mode=="OBJECT" and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,"需要可见、可选的本地网格对象"); mesh=ob.data
 _need(not mesh.has_custom_normals and not mesh.shape_keys,"自定义法线或形态键尚不支持"); _need(not any(m.show_viewport for m in ob.modifiers),"带活动视口修改器暂不支持"); _need(max(len(mesh.vertices),len(mesh.edges),len(mesh.polygons))<=limit and len(mesh.loops)<=limit*4,"网格超过编辑上限")
 _need(isinstance(data,dict) and set(data)=={"face_ids"},"需要 face_ids"); ids=data["face_ids"]; _need(isinstance(ids,list) and 1<=len(ids)<=_MAX_SELECTION and len(ids)==len(set(ids)) and all(type(i) is int and 0<=i<len(mesh.polygons) for i in ids),"面选择已失效")
 vs=_vertex_keys(mesh); _need(all(all(math.isfinite(v) for v in key) for key in vs),"网格包含非有限顶点坐标"); _need(len(set(vs))==len(vs),"网格包含重合顶点，无法安全保留属性身份"); _need(not any(_hidden(mesh,vs).values()),"含隐藏元素的网格暂不支持"); _need(all(not mesh.polygons[i].hide for i in ids),"选中面隐藏"); return mesh,list(ids),vs
def apply_delete_edge_face(ob,data,*,editable=lambda _:True,selectable=True,limit=30000):
 mesh,ids,bvs=_validate(ob,data,editable=editable,selectable=selectable,limit=limit); bc=_counts(mesh); bes=_edge_keys(mesh,bvs); bfs=[_face_key(mesh,p,bvs) for p in mesh.polygons]; fe=[_face_edge_keys(mesh,p,bvs) for p in mesh.polygons]; boundary=set(); [boundary.update(fe[i]) for i in ids]; rei=[i for i,k in enumerate(bes) if k in boundary]; res=set(rei); rfi=[i for i,keys in enumerate(fe) if keys.intersection(boundary)]; rfs=set(rfi); se=[x for i,x in enumerate(bes) if i not in res]; sf=[x for i,x in enumerate(bfs) if i not in rfs]; bun=_uv_names(mesh); bur=_face_uv_records(mesh,bvs); suv=[x for i,x in enumerate(bur) if i not in rfs]; bms=_material_slots(mesh); bmr=_face_material_records(mesh,bvs); sm=[x for i,x in enumerate(bmr) if i not in rfs]; bh=_hidden(mesh,bvs); bpy.context.view_layer.objects.active=ob; ob.select_set(True)
 try:
  _need("FINISHED" in bpy.ops.object.mode_set(mode="EDIT"),"无法进入编辑模式"); bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True); bm=bmesh.from_edit_mesh(mesh); bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table(); [x.select_set(False) for x in bm.verts]; [x.select_set(False) for x in bm.edges]; [x.select_set(False) for x in bm.faces]; [bm.faces[i].select_set(True) for i in ids]; bmesh.update_edit_mesh(mesh,destructive=False); result=bpy.ops.mesh.delete(type="EDGE_FACE"); _need("FINISHED" in result,"Blender 原生 EDGE_FACE 删除未完成"); _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),"无法结束编辑模式")
 except Exception:
  if ob.mode!="OBJECT": bpy.ops.object.mode_set(mode="OBJECT")
  raise
 mesh.update(); ac=_counts(mesh); av=_vertex_keys(mesh); ae=_edge_keys(mesh,av); af=[_face_key(mesh,p,av) for p in mesh.polygons]; aun=_uv_names(mesh); au=_face_uv_state(mesh,av); ams=_material_slots(mesh); am=_face_material_state(mesh,av); ah=_hidden(mesh,av); _need(Counter(av)==Counter(bvs),"EDGE_FACE 删除意外改变了顶点坐标"); _need(Counter(ae)==Counter(se),"EDGE_FACE 删除后的边拓扑不匹配"); _need(Counter(af)==Counter(sf),"EDGE_FACE 删除后的面拓扑不匹配"); _need(ac[0]==bc[0],"EDGE_FACE 删除改变了顶点计数"); _need(ac[1]==bc[1]-len(rei),"EDGE_FACE 删除后的边计数不匹配"); _need(ac[2]==bc[2]-len(rfi),"EDGE_FACE 删除后的面计数不匹配"); _need(ac[3]==bc[3]-sum(len(bfs[i]) for i in rfi),"EDGE_FACE 删除后的循环计数不匹配"); _need(ah==bh,"EDGE_FACE 删除意外改变了隐藏状态"); _need(aun==bun,"EDGE_FACE 删除意外改变了 UV 图层"); _need(au==sorted(suv),"EDGE_FACE 删除意外改写了剩余 UV"); _need(ams==bms,"EDGE_FACE 删除意外改变了材质槽"); _need(am==sorted(sm),"EDGE_FACE 删除意外改写了剩余材质索引")
 return {"delete_mode":"EDGE_FACE","face_ids":ids,"boundary_edge_keys":sorted(boundary),"removed_edge_ids":rei,"removed_face_ids":rfi,"removed_loops":sum(len(bfs[i]) for i in rfi),"before_counts":list(bc),"after_counts":list(ac),"uv_layers":aun,"material_slots":ams,"selection":_selection(mesh)}
