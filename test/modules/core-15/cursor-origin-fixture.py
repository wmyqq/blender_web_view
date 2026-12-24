"""Independent native archive fixture + oracle; no imports from worker module."""
import bpy
import json
import math
import sys
from pathlib import Path
from mathutils import Matrix

args=sys.argv[sys.argv.index('--')+1:]
mode=args.pop(0)
REP=('rotation_euler','rotation_quaternion','rotation_axis_angle')
ALL=('XYZ','XZY','YXZ','YZX','ZXY','ZYX','QUATERNION','AXIS_ANGLE')


def raw(cursor):
    return {'mode':cursor.rotation_mode,'location':list(cursor.location),
            **{k:list(getattr(cursor,k)) for k in REP},
            'matrix':[x for row in cursor.matrix for x in row]}


def summary():
    s=bpy.context.scene
    return {'activeScene':s.name,'cursor':raw(s.cursor),
            'otherScenes':{o.name:raw(o.cursor) for o in bpy.data.scenes if o!=s},
            'frame':[s.frame_current,s.frame_subframe],
            'pivot':s.tool_settings.transform_pivot_point,
            'active':bpy.context.view_layer.objects.active.name if bpy.context.view_layer.objects.active else None,
            'objects':{o.name:{'type':o.type,'matrix':[x for row in o.matrix_world for x in row],
                               'selected':o.select_get(),'hidden':o.hide_get(),'data':o.data.name if o.data else None}
                       for o in bpy.context.view_layer.objects},
            'meshes':{m.name:{'vertices':[list(v.co) for v in m.vertices],
                             'edges':[list(e.vertices) for e in m.edges],
                             'faces':[list(p.vertices) for p in m.polygons],
                             'selected':[[el.index for el in seq if el.select] for seq in (m.vertices,m.edges,m.polygons)],
                             'UV':{uv.name:[list(p.uv) for p in uv.data] for uv in m.uv_layers},
                             'material':[mat.name if mat else None for mat in m.materials],
                             'indices':[p.material_index for p in m.polygons]}
                      for m in bpy.data.meshes},
            'materials':{m.name:{'color':list(m.diffuse_color),'fake':m.use_fake_user} for m in bpy.data.materials}}


def save(path):
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)


def set_pose(cursor,rotation_mode,variant='rotated'):
    cursor.rotation_mode=rotation_mode
    cursor.location=(0,0,0) if variant!='translated' else (2.5,-.75,4)
    cursor.rotation_euler=(.25,-.4,.75)
    cursor.rotation_quaternion=(.5,.5,.5,.5)
    cursor.rotation_axis_angle=(.875,0,1,0)
    if variant in ('identity','noncanonical'):
        if rotation_mode=='QUATERNION':
            cursor.rotation_quaternion=((-1,0,0,0) if variant=='noncanonical' else (1,0,0,0))
        elif rotation_mode=='AXIS_ANGLE':
            cursor.rotation_axis_angle=((0,1,0,0) if variant=='noncanonical' else (0,0,1,0))
        else:
            cursor.rotation_euler=(0,0,0)


def native_operator():
    # Headless sometimes provides a saved VIEW_3D area through the real
    # window/screen despite the ambient area being None. Report exact witness.
    win=bpy.context.window
    area=next((a for a in win.screen.areas if a.type=='VIEW_3D'),None) if win and win.screen else None
    region=next((r for r in area.regions if r.type=='WINDOW'),None) if area else None
    if area and region:
        with bpy.context.temp_override(window=win,area=area,region=region):
            if bpy.ops.view3d.snap_cursor_to_center.poll():
                assert bpy.ops.view3d.snap_cursor_to_center()=={'FINISHED'}
                return 'VIEW3D_OPERATOR'
    # Official RNA setter shares native set_matrix(identity,false). A fallback
    # does not assert actual editor operator execution.
    bpy.context.scene.cursor.matrix=Matrix.Identity(4)
    return 'RNA_SOURCE_EQUIVALENT'


if mode=='create':
    dest=Path(args[0]);dest.mkdir(parents=True,exist_ok=True)
    scene=bpy.context.scene
    scene.tool_settings.transform_pivot_point='MEDIAN_POINT'
    scene.frame_set(5,subframe=.25)
    other=bpy.data.scenes.new('UnrelatedScene')
    other.use_fake_user=True
    set_pose(other.cursor,'QUATERNION','translated')
    target=bpy.context.object
    assert target and target.type=='MESH'
    target.name='Target'
    material=bpy.data.materials.new('CursorWitness')
    material.diffuse_color=(.125,.25,.5,1)
    target.data.materials.clear();target.data.materials.append(material)
    # Remove unused synthetic startup material so second-save orphan behavior
    # cannot masquerade as a cursor-reset data change in the fixture.
    for unused in list(bpy.data.materials):
        if unused.users==0:bpy.data.materials.remove(unused)
    bpy.ops.mesh.primitive_cube_add(location=(7,3,2))
    control=bpy.context.object;control.name='Control'
    control.select_set(False);target.select_set(True)
    bpy.context.view_layer.objects.active=target
    fixtures=[(r,'rotated') for r in ALL]+[('XYZ','translated'),('XYZ','identity'),
                                         ('QUATERNION','noncanonical'),('AXIS_ANGLE','noncanonical')]
    for r,v in fixtures:
        set_pose(scene.cursor,r,v)
        save(dest/(r+'-'+v+'.blend'))
elif mode=='oracle':
    before=summary()
    kind=native_operator()
    after=summary()
    assert before['cursor']['mode']==after['cursor']['mode']
    assert after['cursor']['location']==[0,0,0]
    assert after['cursor']['matrix']==[float(i==j) for i in range(4) for j in range(4)]
    assert all(before[k]==after[k] for k in before if k!='cursor')
    Path(args[0]).write_text(json.dumps({'kind':kind,'before':before,'after':after},sort_keys=True))
elif mode=='read':
    Path(args[0]).write_text(json.dumps(summary(),sort_keys=True))
else:
    raise ValueError(mode)
