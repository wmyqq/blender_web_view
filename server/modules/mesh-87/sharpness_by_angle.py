"""Blender-native Set Sharpness by Angle adapter."""
import math
import bpy

def _need(ok,text):
    if not ok: raise ValueError('按角度标记锐边：'+text)

def apply_sharpness_by_angle(ob,data,*,editable,selectable,limit=30000):
    _need(type(data) is dict and set(data)=={'mode','ids','angle','extend'} and data['mode']=='e' and type(data['extend']) is bool,'需要边选择模式和完整参数')
    angle=data['angle'];_need(type(angle) in (int,float) and math.isfinite(angle) and 0.0<=angle<=math.pi,'角度必须在 0 到 π 之间')
    _need(ob is not None and ob.type=='MESH' and ob.mode=='OBJECT' and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,'需要可见、可选的本地网格')
    m=ob.data;_need(max(len(m.vertices),len(m.edges),len(m.polygons))<=limit and len(m.loops)<=limit*4,'网格超过编辑上限')
    ids=data['ids'];_need(type(ids) is list and len(ids)==len(m.edges) and len(set(ids))==len(ids) and all(type(i) is int and 0<=i<len(m.edges) for i in ids),'必须选择全部有效边')
    _need(all(not e.hide for e in m.edges) and all(not p.hide for p in m.polygons),'不支持隐藏边或面')
    layer=bpy.context.view_layer
    before_active=layer.objects.active;before_selected=tuple(o for o in layer.objects if o.select_get())
    mesh_flags=tuple(e.select for e in m.edges)
    try:
        for o in before_selected:o.select_set(False)
        ob.select_set(True);layer.objects.active=ob
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='DESELECT')
        bpy.ops.mesh.select_all(action='SELECT')
        result=bpy.ops.mesh.set_sharpness_by_angle(angle=float(angle),extend=data['extend'])
        _need('FINISHED' in result,'Blender 原生锐边操作失败')
        bpy.ops.object.mode_set(mode='OBJECT')
        _need(all(e.select for e in m.edges),'原生操作丢失边选区')
        m.update()
        return list(ids)
    finally:
        if ob.mode!='OBJECT':
            bpy.ops.object.mode_set(mode='OBJECT')
        for e,flag in zip(m.edges,mesh_flags):e.select=flag
        ob.select_set(False)
        for o in before_selected:o.select_set(True)
        if before_active and before_active.name in layer.objects:layer.objects.active=before_active
