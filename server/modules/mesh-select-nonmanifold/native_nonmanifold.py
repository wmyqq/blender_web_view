"""Blender-native Select Non-Manifold, on disposable original-mesh copies."""
import bpy
import bmesh

from proportional_move import original_topology, packed_rows
from edit_cursor_snap import raw_selection
from individual_extrude import local_id

KIND='NON_MANIFOLD'


def need(ok,message):
    if not ok:raise ValueError(message)


def valid_ids(ids,size,hidden,limit):
    return (type(ids) is list and len(ids)<=limit and
            all(type(i) is int and 0<=i<size and not hidden[i] for i in ids) and
            len(set(ids))==len(ids))


def same_cycle(a,b):
    if len(a)!=len(b) or not a:return False
    try:i=b.index(a[0])
    except ValueError:return False
    return a==b[i:]+b[:i]


def native_select_nonmanifold(ob,data,*,editable,selectable,limit):
    need(isinstance(data,dict) and set(data)=={'kind','mode','ids','history'} and
         data.get('kind')==KIND and data.get('mode') in ('v','e'),
         "原生非流形选择仅支持点或边模式与明确默认扩展参数")
    need(ob is not None and ob.type=='MESH' and bpy.context.mode=='OBJECT' and ob.mode=='OBJECT' and
         editable(ob) and local_id(ob) and local_id(ob.data) and selectable and ob.visible_get() and
         not ob.hide_select and not ob.data.is_editmode,
         "原生非流形选择需要可见可选的独占本地原始网格")
    original=ob.data
    counts=(len(original.vertices),len(original.edges),len(original.polygons))
    need(counts[0]>0 and max(counts)<=limit and len(original.loops)<=limit*4,
         "原始点边面网格超出非流形选区范围")
    source=original_topology(original)
    flags=raw_selection(original)
    hidden=tuple(tuple(row[1] for row in group) for group in flags)
    mode=data['mode'];domain='ve'.index(mode)
    ids=data['ids'];history=data['history']
    need(valid_ids(ids,counts[domain],hidden[domain],limit) and
         valid_ids(history,counts[domain],hidden[domain],limit) and set(history).issubset(ids),
         "原生非流形选择的种子或活动历史已失效")
    coordinates=packed_rows(source[0],3)
    context=bpy.context;scene=context.scene;layer=context.view_layer
    selected={item:item.select_get() for item in layer.objects};active=layer.objects.active
    select_mode=tuple(scene.tool_settings.mesh_select_mode)
    scratch=mesh=probe=None
    try:
        scratch=bpy.data.scenes.new("Web Non-Manifold Selection Scratch")
        mesh=original.copy();probe=bpy.data.objects.new("Web Non-Manifold Selection Scratch",mesh)
        scratch.collection.objects.link(probe)
        scratch_layer=scratch.view_layers[0]
        scratch_layer.objects.active=probe;probe.select_set(True,view_layer=scratch_layer)
        scratch.tool_settings.mesh_select_mode=(mode=='v',mode=='e',False)
        names=[]
        for name,kind,count in zip(('Point','Edge','Face'),('POINT','EDGE','FACE'),counts):
            attribute=mesh.attributes.new('Web Non-Manifold Original '+name,'INT',kind)
            name=attribute.name
            if count:attribute.data.foreach_set('value',list(range(count)))
            names.append(name)
        with context.temp_override(scene=scratch,view_layer=scratch_layer,active_object=probe,object=probe):
            need(context.scene==scratch and context.view_layer==scratch_layer and
                 bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'} and probe.mode=='EDIT',
                 "无法创建原生非流形隔离编辑上下文")
            try:
                bm=bmesh.from_edit_mesh(mesh)
                groups=(bm.verts,bm.edges,bm.faces)
                for group in groups:group.ensure_lookup_table();group.index_update()
                markers=tuple(group.layers.int.get(name) for group,name in zip(groups,names))
                def verify():
                    need(tuple(len(group) for group in groups)==counts and
                         all(not len(group) or (marker is not None and all(el[marker]==el.index for el in group))
                             for group,marker in zip(groups,markers)),
                         "原生点边面ID无法对应原始网格")
                    need(all(tuple(v.co)==tuple(coordinates[v.index]) for v in bm.verts) and
                         all(tuple(sorted(v.index for v in e.verts))==source[2][e.index] for e in bm.edges) and
                         all(same_cycle(tuple(v.index for v in f.verts),source[3][f.index]) for f in bm.faces) and
                         all(tuple(bool(el.hide) for el in group)==expected for group,expected in zip(groups,hidden)),
                         "隔离原生网格的几何、绕向或隐藏状态无法对应")
                verify()
                for group in reversed(groups):
                    for element in group:element.select=False
                bm.select_history.clear()
                candidates=groups[domain]
                for index in ids:candidates[index].select_set(True)
                bm.select_flush_mode()
                need({el.index for el in candidates if el.select}==set(ids),
                     "原生选择模式无法复现当前选区")
                for index in history:bm.select_history.add(candidates[index])
                bmesh.update_edit_mesh(mesh,loop_triangles=False,destructive=False)
                with context.temp_override(edit_object=probe):
                    need(context.edit_object==probe and len(scratch_layer.objects)==1 and
                         bpy.ops.mesh.select_non_manifold.poll(),
                         "无法确认原生非流形选择上下文")
                    # Blender4.3.2 editmesh_select.cc: default Extend plus all
                    # five topology categories. No approximate edge list.
                    result=bpy.ops.mesh.select_non_manifold(extend=True,use_wire=True,use_boundary=True,
                        use_multi_face=True,use_non_contiguous=True,use_verts=True)
                need(result=={'FINISHED'},"Blender 未完成原生非流形选择")
                verify()
                indices=sorted(el.index for el in candidates if el.select and not el.hide)
                native_history=list(bm.select_history)
                need(set(ids).issubset(indices) and
                     all(isinstance(el,bmesh.types.BMVert if mode=='v' else bmesh.types.BMEdge) and
                         0<=el.index<len(candidates) and el.select and not el.hide and el==candidates[el.index]
                         for el in native_history) and
                     [el.index for el in native_history]==history,
                     "原生扩展选择未保留当前有效选区或直接拾取历史")
                return {'object':ob.name,'kind':KIND,'mode':mode,'ids':indices,
                        'history':[el.index for el in native_history],'extend':True}
            finally:
                if probe.mode=='EDIT':bpy.ops.object.mode_set(mode='OBJECT')
    finally:
        if probe is not None:bpy.data.objects.remove(probe,do_unlink=True)
        if mesh is not None:bpy.data.meshes.remove(mesh)
        if scratch is not None:bpy.data.scenes.remove(scratch)
        need(context.scene==scene and context.view_layer==layer and layer.objects.active==active and
             tuple(scene.tool_settings.mesh_select_mode)==select_mode and
             all(item.select_get()==flag for item,flag in selected.items()) and
             original_topology(original)==source and raw_selection(original)==flags,
             "只读非流形选区检查改变了原生原始网格或场景选区")
