"""Independent stock-operator and guarded Connect Vertex Pairs witnesses."""
import json
from pathlib import Path
import sys

import bpy

sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server'/'modules'/'mesh-83'))
from connect_vertex_pairs import apply_connect_vertex_pairs, _snapshot

IDS=[6,0,4,2]

def editable(ob):
    return (ob.library is None and ob.data.library is None
            and ob.data.users==1 and not ob.data.shape_keys
            and not ob.override_library and not ob.data.override_library)

def apply(ob,ids,mode='v'):
    return apply_connect_vertex_pairs(ob,{'mode':mode,'ids':ids},editable=editable,
        selectable=ob in bpy.context.selectable_objects)

def make(name, vertices, faces):
    m=bpy.data.meshes.new(name)
    m.from_pydata(vertices, [], faces)
    m.update()
    ob=bpy.data.objects.new(name,m)
    bpy.context.scene.collection.objects.link(ob)
    return ob

def inspection(ob):
    m=ob.data
    def cycle(values):
        values=list(values)
        shift=values.index(min(values))
        return values[shift:]+values[:shift]
    def face_row(f):
        vids=list(f.vertices)
        shift=vids.index(min(vids))
        loops=list(f.loop_indices)
        loops=loops[shift:]+loops[:shift]
        return [cycle(vids),f.hide,f.use_smooth,f.material_index,
                [[list(u.data[i].uv) for i in loops] for u in m.uv_layers]]
    edges=sorted([sorted(e.vertices),e.hide,e.use_seam,e.use_edge_sharp]
                 for e in m.edges)
    point_attributes={}
    edge_attributes={}
    for name in ('crease_vert','Tint','crease_edge','bevel_weight_edge'):
        a=m.attributes.get(name)
        if not a:
            continue
        attr_values=[list(x.color) if a.data_type=='FLOAT_COLOR' else x.value for x in a.data]
        if a.domain=='POINT':
            point_attributes[name]=attr_values
        else:
            edge_attributes[name]=sorted([sorted(e.vertices),attr_values[e.index]] for e in m.edges)
    return dict(
        vertices=[(list(v.co),v.hide,[(g.group,g.weight) for g in v.groups]) for v in m.vertices],
        edges=edges,faces=sorted(face_row(f) for f in m.polygons),
        uvNames=[(u.name,u.active_render,u.active_clone) for u in m.uv_layers],
        points=point_attributes,edgeAttrs=edge_attributes,
        material=[x.name for x in m.materials],
        mods=[(m.name,m.type) for m in ob.modifiers],
        matrix=[list(row) for row in ob.matrix_world],
    )

def fixture(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    verts=[(0,0,0),(1,0,0),(1,1,0),(0,1,0), (3,0,0),(4,0,0),(4,1,0),(3,1,0),
           (6,0,0),(7,0,0),(7,1,0),(6,1,0), (2,0,0),(2,1,0)]
    faces=[(0,1,2,3),(4,5,6,7),(8,9,10,11),(1,12,13,2)]
    o=make('Target',verts,faces)
    m=o.data
    for name in ('UV A','UV B'):
        u=m.uv_layers.new(name=name)
        for i,x in enumerate(u.data):
            x.uv=(i/17,1-i/23) if name=='UV A' else (i/29,i/31)
        # Mark a corner unrelated to either split. Pin preservation is also
        # certified for original face loops by the guarded attribute check.
        u.data[8].pin_uv=True
    m.uv_layers.active_index=1
    m.uv_layers[0].active_render=True
    tint=m.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
    for i,x in enumerate(tint.data):
        x.color=(i/18,.5,.25,1)
    for name,domain in [('crease_vert','POINT'),('crease_edge','EDGE'),('bevel_weight_edge','EDGE')]:
        attr=m.attributes.new(name,'FLOAT',domain)
        attr.data[0].value=.625
        attr.data[3].value=.25
    for name in ('Mat A','Mat B'):
        m.materials.append(bpy.data.materials.new(name))
    m.polygons[1].material_index=1
    m.polygons[1].use_smooth=True
    m.edges[0].use_seam=True
    m.edges[1].use_edge_sharp=True
    m.polygons[2].hide=True
    group=o.vertex_groups.new(name='Group')
    group.add([0,4],.6,'REPLACE')
    m.attributes.active_index=next(i for i,a in enumerate(m.attributes) if a.name=='Tint')
    mirror=o.modifiers.new('Mirror modifier','MIRROR')
    mirror.show_viewport=False
    o.location=(2,3,4)
    n=make('Nonplanar',[(x,y,z+(.2 if i==2 else 0)) for i,(x,y,z) in enumerate(verts)],faces)
    c=make('Concave',[(.2,.4,0) if i==2 else p for i,p in enumerate(verts)],faces)
    s=make('Shared cut',[(0,0,0),(1,0,0),(1,1,0),(0,1,0),(2,0,0),(2,1,0)],[(0,1,2,3),(1,4,5,2)])
    # Separate fully hidden face neighborhood.
    hide=make('Hidden neighbor',verts,faces)
    hide.data.polygons[3].hide=True
    bad=make('Bad attr',verts,faces)
    # A type intentionally outside certified adapter data kinds.
    bad.data.attributes.new('Uncertified','QUATERNION','POINT')
    bpy.context.view_layer.update()
    for ob in bpy.context.selected_objects:
        ob.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active=o
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)

def rejects(ob,ids,reason,mode='v'):
    before=_snapshot(ob.data) if ob.name!='Bad attr' else inspection(ob)
    try:
        apply(ob,ids,mode)
    except ValueError as exc:
        assert reason in str(exc),(reason,str(exc))
    else:
        raise AssertionError('unexpected success '+reason)
    after=_snapshot(ob.data) if ob.name!='Bad attr' else inspection(ob)
    assert after==before

def exercise(out):
    ob=bpy.data.objects['Target']
    rejects(ob,[0,2],'4–16')
    rejects(ob,[0,1,2,4],'三个')
    rejects(ob,[0,0,4,6],'4–16')
    rejects(ob,[True,2,4,6],'4–16')
    rejects(ob,[0,2,4,6],'顶点选择模式','e')
    rejects(ob,[0,2,4,5],'独立四边面')
    rejects(bpy.data.objects['Nonplanar'],IDS,'平面')
    rejects(bpy.data.objects['Concave'],IDS,'凸')
    rejects(bpy.data.objects['Shared cut'],[0,2,1,5],'三个')
    rejects(bpy.data.objects['Hidden neighbor'],IDS,'隐藏')
    rejects(bpy.data.objects['Bad attr'],IDS,'无法验证的属性')
    result=apply(ob,IDS)
    assert result==IDS
    assert (len(ob.data.vertices),len(ob.data.edges),len(ob.data.polygons))==(14,17,6),         (len(ob.data.vertices),len(ob.data.edges),len(ob.data.polygons))
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
    print('MESH83_GUARD_PASS',bpy.app.version_string)

def stock(out):
    ob=bpy.data.objects['Target']
    for obj in bpy.context.selected_objects:
        obj.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active=ob
    # Explicit identical vertex-domain selection before native Edit Mode.
    m=ob.data
    for v in m.vertices:
        v.select=v.index in IDS
    for e in m.edges:
        e.select=False
    for f in m.polygons:
        f.select=False
    bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
    bpy.ops.object.mode_set(mode='EDIT')
    assert bpy.ops.mesh.vert_connect()=={'FINISHED'}
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
    print('MESH83_STOCK_PASS',bpy.app.version_string)

action,*args=sys.argv[sys.argv.index('--')+1:]
if action=='create':
    fixture(*args)
elif action=='guard':
    exercise(*args)
elif action=='stock':
    stock(*args)
elif action=='inspect':
    print('MESH83_STATE '+json.dumps(inspection(bpy.data.objects['Target'])))
else:
    raise AssertionError(action)
