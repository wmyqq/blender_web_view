import json, math, sys
import bpy, bmesh

def snapshot(ob):
    me=ob.data
    return dict(vertices=[list(v.co) for v in me.vertices],
                world=[list(ob.matrix_world @ v.co) for v in me.vertices],
                edges=[list(e.vertices) for e in me.edges],
                faces=[list(f.vertices) for f in me.polygons],
                matrix=[list(row) for row in ob.matrix_world],
                parent=ob.parent.name,
                parent_matrix=[list(row) for row in ob.parent.matrix_world])

action, filename, *args = sys.argv[sys.argv.index('--')+1:]
if action=='fixture':
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
    parent=bpy.data.objects.new('Transform_Parent',None)
    bpy.context.collection.objects.link(parent)
    parent.location=(2.1,-1.4,0.8)
    parent.rotation_euler=(0.24,-0.21,0.62)
    parent.scale=(1.35,)*3
    me=bpy.data.meshes.new('Asymmetric_Quad_Cage')
    me.from_pydata([(0,0,0),(1,0,0),(2.6,.2,.1),(0,1.4,0),(1,1.1,0),(2.4,1.7,.32)],[],
                 [(0,1,4,3),(1,2,5,4)])
    ob=bpy.data.objects.new('Asymmetric_Quad_Cage',me)
    bpy.context.collection.objects.link(ob)
    ob.parent=parent
    ob.location=(-0.4,0.6,0.53)
    ob.rotation_euler=(.1,.24,-.32)
    ob.scale=(-.8,1.25,1.45)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    bpy.context.scene.cursor.location=(2.2,-2.1,1.2)
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=filename)
else:
    bpy.ops.wm.open_mainfile(filepath=filename)
    ob=bpy.data.objects['Asymmetric_Quad_Cage']
    if action=='native':
        kind, axis, amount, pivot, frame = args
        bpy.context.scene.tool_settings.transform_pivot_point=pivot
        bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='DESELECT')
        bm=bmesh.from_edit_mesh(ob.data)
        bm.verts.ensure_lookup_table()
        for i in (0,1,4):
            bm.verts[i].select_set(True)
        bm.select_flush_mode()
        bmesh.update_edit_mesh(ob.data,loop_triangles=False,destructive=False)
        vec=tuple(a==axis for a in 'XYZ')
        v=float(amount)
        props=dict(orient_type=frame,constraint_axis=vec)
        # A windowless transform defaults to bounding-box center. Set the
        # desired world pivot explicitly; do not fake a VIEW_3D context.
        if kind!='move':
            if pivot=='CURSOR':
                props['center_override']=bpy.context.scene.cursor.location.copy()
            elif pivot=='MEDIAN_POINT':
                p=[ob.matrix_world @ bm.verts[i].co for i in (0,1,4)]
                props['center_override']=(p[0]+p[1]+p[2])/3
            else:
                raise ValueError(pivot)
        if kind=='rotate':
            result=bpy.ops.transform.rotate(value=math.radians(v),orient_axis=axis,**props)
        elif kind=='scale':
            result=bpy.ops.transform.resize(value=tuple(v if m else 1 for m in vec),**props)
        elif kind=='move':
            result=bpy.ops.transform.translate(value=tuple(v if m else 0 for m in vec),**props)
        else:
            raise ValueError(kind)
        assert result=={'FINISHED'},result
        bpy.ops.object.mode_set(mode='OBJECT')
    print('MESH03 '+json.dumps(snapshot(ob)))
