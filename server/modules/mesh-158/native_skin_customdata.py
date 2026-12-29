"""MESH-158 isolated Blender-native Mesh Skin CustomData Add adapter."""
from __future__ import annotations
import math
import bpy
import bmesh
_MAX_SELECTION=20000

def _need(value,message):
    if not value: raise ValueError('原生 Skin CustomData：'+message)
def _coords(mesh): return [tuple(float(x) for x in v.co) for v in mesh.vertices]
def _topology(mesh): return {'vertices':_coords(mesh),'edges':[tuple(e.vertices) for e in mesh.edges],'faces':[tuple(p.vertices) for p in mesh.polygons],'counts':[len(mesh.vertices),len(mesh.edges),len(mesh.polygons),len(mesh.loops)]}
def _uv_state(mesh): return tuple((u.name,tuple((float(x.uv[0]),float(x.uv[1])) for x in u.data)) for u in mesh.uv_layers)
def _materials(mesh): return tuple(x.name if x else None for x in mesh.materials)
def _hidden(mesh): return (tuple(v.hide for v in mesh.vertices),tuple(e.hide for e in mesh.edges),tuple(p.hide for p in mesh.polygons))
def _skin_state(mesh):
    rows=[]
    for layer in mesh.skin_vertices:
        rows.append(tuple((tuple(float(x) for x in item.radius),bool(item.use_root),bool(item.use_loose)) for item in layer.data))
    return tuple(rows)
def _mesh_state(mesh): return {'topology':_topology(mesh),'uv':_uv_state(mesh),'uv_active':mesh.uv_layers.active_index,'materials':_materials(mesh),'material_indices':tuple(p.material_index for p in mesh.polygons),'hidden':_hidden(mesh),'skin':_skin_state(mesh)}
def _validate(ob,data,*,editable,selectable,limit):
    _need(ob is not None and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见、可选的本地网格对象')
    mesh=ob.data;_need(mesh.users==1,'共享网格暂不支持');_need(not mesh.has_custom_normals and not mesh.shape_keys,'已有自定义法线或形态键尚不支持');_need(not any(mod.show_viewport for mod in ob.modifiers),'带活动视口修改器暂不支持');_need(len(mesh.vertices)>0 and max(len(mesh.vertices),len(mesh.edges),len(mesh.polygons))<=limit and len(mesh.loops)<=limit*4,'网格为空或超过编辑上限');_need(len(mesh.skin_vertices)==0,'网格已存在 Skin CustomData')
    _need(isinstance(data,dict) and set(data)=={'vertex_ids'},'需要 vertex_ids');ids=data['vertex_ids'];_need(isinstance(ids,list) and 1<=len(ids)<=_MAX_SELECTION and len(ids)==len(set(ids)) and all(type(i) is int and 0<=i<len(mesh.vertices) for i in ids),'顶点选择为空、重复或已失效');_need(all(not mesh.vertices[i].hide for i in ids),'选择含隐藏顶点')
    hidden=_hidden(mesh);_need(not any(any(row) for row in hidden),'含隐藏元素的网格暂不支持');coords=_coords(mesh);_need(all(math.isfinite(x) for p in coords for x in p),'网格包含非有限顶点坐标');_need(len(set(coords))==len(coords),'网格包含重合顶点，无法保留几何身份')
    for u in mesh.uv_layers:_need(len(u.data)==len(mesh.loops),'UV 层与循环数量不一致');_need(all(math.isfinite(float(x)) for item in u.data for x in item.uv),'UV 含非有限值')
    return mesh,list(ids)
def _select(mesh,ids):
    bm=bmesh.from_edit_mesh(mesh);bm.verts.ensure_lookup_table();bm.edges.ensure_lookup_table();bm.faces.ensure_lookup_table()
    for seq in (bm.verts,bm.edges,bm.faces):
        for item in seq:item.select_set(False)
    for i in ids:bm.verts[i].select_set(True)
    bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False);bm.select_flush_mode();bmesh.update_edit_mesh(mesh,loop_triangles=False,destructive=False)
def apply_skin_customdata(ob,data,*,editable=lambda _:True,selectable=True,limit=30000):
    mesh,ids=_validate(ob,data,editable=editable,selectable=selectable,limit=limit);before=_mesh_state(mesh);old_selected=tuple(bpy.context.selected_objects);old_active=bpy.context.view_layer.objects.active
    bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
    try:
        _need('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'),'无法进入编辑模式');_select(mesh,ids);_need('FINISHED' in bpy.ops.mesh.customdata_skin_add('EXEC_DEFAULT'),'Blender 原生 customdata_skin_add 未完成');_need('FINISHED' in bpy.ops.object.mode_set(mode='OBJECT'),'无法结束编辑模式')
    except Exception:
        if ob.mode!='OBJECT':bpy.ops.object.mode_set(mode='OBJECT')
        raise
    finally:
        for candidate in bpy.context.view_layer.objects:candidate.select_set(False)
        for candidate in old_selected:
            if candidate.name in bpy.context.view_layer.objects:candidate.select_set(True)
        bpy.context.view_layer.objects.active=old_active
    mesh.update();after=_mesh_state(mesh);_need(after['topology']==before['topology'],'Skin 操作意外改变几何或拓扑');_need(after['uv']==before['uv'] and after['uv_active']==before['uv_active'],'UV 身份或数据被意外改变');_need(after['materials']==before['materials'] and after['material_indices']==before['material_indices'],'材质身份或面材质索引被意外改变');_need(after['hidden']==before['hidden'],'隐藏状态被意外改变');_need(len(after['skin'])==1 and len(after['skin'][0])==len(mesh.vertices),'原生结果没有恰好一层完整 Skin CustomData');_need(all(all(math.isfinite(x) and x>0 for x in radius) for radius,_,_ in after['skin'][0]),'Skin 半径无效')
    return {'vertex_ids':ids,'before_skin_layers':0,'after_skin_layers':len(after['skin']),'vertex_count':len(mesh.vertices)}
