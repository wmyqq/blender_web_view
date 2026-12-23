"""Independent proportional transform with nontrivial signed axes and real parent."""
import bpy,bmesh,json,sys
from mathutils import Vector,Matrix
from pathlib import Path

POS="Positive rotated nonuniform local"
DOUBLE="Two negative axes rotate with nonuniform magnitude"
SINGLE="One negative scale native reflection"
PARENT="True parent and rotated child matrix"
EMPTY="Unparented root control"
verts=[(0,0,0),(1,0,0),(2,0,0),(0,1,0),(1,1,0),(2,1,0),(.4,.3,.1),(1.4,1.2,0)]
faces=[(0,1,4,3),(1,2,5,4)]
edges=[(6,7)]
ids=[0,5]
radius=3.4

def model(name):
    m=bpy.data.meshes.new(name)
    m.from_pydata(verts,edges,faces);m.update()
    ob=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(ob)
    ob.location=(11,-4,7)
    ob.rotation_euler=(.31,-.53,.68)
    return ob

def create(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    a=model(POS);a.scale=(2,.75,1.4)
    b=model(DOUBLE);b.scale=(-2,-.75,1.4)
    c=model(SINGLE);c.scale=(-2,.75,1.4)
    d=model(PARENT);d.scale=(2,.75,1.4)
    root=bpy.data.objects.new(EMPTY,None);bpy.context.scene.collection.objects.link(root)
    root.location=(4,-2,6);root.rotation_euler=(.2,.5,.7);root.scale=(1.3,.8,1.1)
    d.parent=root
    bpy.context.view_layer.objects.active=a;a.select_set(True)
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)

def raw(ob):
    return {'scale':list(ob.scale),'matrix':[list(row) for row in ob.matrix_world],
      'verts':[list(v.co) for v in ob.data.vertices],
      'edges':[list(e.vertices) for e in ob.data.edges],
      'faces':[list(p.vertices) for p in ob.data.polygons],
      'selection':[v.select for v in ob.data.vertices],'parent':ob.parent.name if ob.parent else None}

def move(ob,local,connected,amount):
    for a in bpy.context.selected_objects:a.select_set(False)
    ob.select_set(True);bpy.context.view_layer.objects.active=ob
    bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
    worlddelta=ob.matrix_world.to_3x3().col[0].normalized()*amount if local else Vector((amount,0,0))
    assert bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'}
    bm=bmesh.from_edit_mesh(ob.data);bm.verts.ensure_lookup_table()
    for seq in (bm.faces,bm.edges,bm.verts):
        for part in seq:part.select=False
    for i in ids:bm.verts[i].select_set(True)
    bm.select_flush_mode();bmesh.update_edit_mesh(ob.data)
    # For the pure native oracle pass the global displacement inferred from
    # local X or ordinary world X, not product weights or scratch routines.
    assert bpy.ops.transform.translate('EXEC_DEFAULT',value=worlddelta,orient_type='GLOBAL',
      orient_matrix_type='GLOBAL',constraint_axis=(False,False,False),mirror=False,
      use_proportional_edit=True,proportional_edit_falloff='SMOOTH',
      proportional_size=radius,use_proportional_connected=connected,
      use_proportional_projected=False,snap=False,use_snap_project=False,
      use_automerge_and_split=False)=={'FINISHED'}
    bpy.ops.object.mode_set(mode='OBJECT')
    return {'delta':list(worlddelta),'vertices':[list(v.co) for v in ob.data.vertices]}

def emit(data):print('M23_INDEPENDENT '+json.dumps(data))
mode,*args=sys.argv[sys.argv.index('--')+1:]
if mode=='create':create(args[0])
elif mode=='inspect':emit({n:raw(bpy.data.objects[n]) for n in (POS,DOUBLE,SINGLE,PARENT)})
elif mode=='oracle':
    local=args[1]=='LOCAL'; connected=args[2]=='CONNECTED'; amount=float(args[3])
    emit(move(bpy.data.objects[args[0]],local,connected,amount))
