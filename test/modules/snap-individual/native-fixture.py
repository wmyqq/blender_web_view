"""Draft independent operator oracle and real archive witness. Run in Blender.
Never substitutes math/RNA for the actual VIEW_3D operator.
"""
import bpy
import json
from pathlib import Path
import sys
import importlib.util
import struct

ROOT=Path(__file__).resolve().parents[3]
REQ={'target':'OBJECT_SELECTION_TO_CURSOR','objects':['A','B','C'],'active':'C'}
BASE={'A':(-5,1,0),'B':(1,4,1),'C':(10,-2,5),'D':(8,-3,4)}
FLAGS=('use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto')
ARGS=sys.argv[sys.argv.index('--')+1:]
MODE=ARGS.pop(0)


def save(path):
    bpy.context.preferences.filepaths.save_version=0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)=={'FINISHED'}


def snapshot():
    s=bpy.context.scene
    l=bpy.context.view_layer
    c=s.cursor
    e=bpy.context.evaluated_depsgraph_get().view_layer_eval
    return {'version':list(bpy.app.version),'scene':s.name,
            'baseOrder':[o.name for o in l.objects],
            'evaluatedOrder':[o.name for o in e.objects],
            'frame':[s.frame_current,s.frame_subframe],'pivot':s.tool_settings.transform_pivot_point,
            'flags':[getattr(s.tool_settings,k) for k in FLAGS],
            'cursor':{'mode':c.rotation_mode,'location':list(c.location),
                      'rotationEuler':list(c.rotation_euler),'rotationQuaternion':list(c.rotation_quaternion),
                      'rotationAxisAngle':list(c.rotation_axis_angle),'matrix':[x for row in c.matrix for x in row]},
            'active':l.objects.active.name if l.objects.active else None,
            'objects':{o.name:{'mesh':o.data.name if o.type=='MESH' else None,
                               'location':list(o.location),'matrix':[x for row in o.matrix_world for x in row],
                               'locationBits':[struct.pack('=f',x).hex() for x in o.location],
                               'worldPositionBits':[struct.pack('=f',x).hex() for x in o.matrix_world.translation],
                               'scale':list(o.scale),'mode':o.rotation_mode,
                               'euler':list(o.rotation_euler),'quaternion':list(o.rotation_quaternion),
                               'axisAngle':list(o.rotation_axis_angle),'selected':o.select_get(view_layer=l),
                               'hidden':o.hide_get(view_layer=l),'lock':list(o.lock_location)}
                       for o in l.objects},
            'mesh':{m.name:{'vertices':[list(v.co) for v in m.vertices],'edges':[list(e.vertices) for e in m.edges],
                            'faces':[list(p.vertices) for p in m.polygons],
                            'selected':[[e.select for e in seq] for seq in (m.vertices,m.edges,m.polygons)],
                            'uv':{u.name:[list(x.vector) for x in u.uv] for u in m.uv_layers},
                            'uvActive':m.uv_layers.active_index,
                            'attributeActive':m.attributes.active_index,
                            'activeColor':m.color_attributes.active_color_index,
                            'renderColor':m.color_attributes.render_color_index,
                            'customNormals':m.has_custom_normals,
                            'generic':{a.name:{'domain':a.domain,'type':a.data_type,
                                'values':[list(x.vector) if a.data_type in ('FLOAT_VECTOR','FLOAT2') else
                                          list(x.color) if a.data_type in ('FLOAT_COLOR','BYTE_COLOR') else
                                          list(x.value) if a.data_type=='INT32_2D' else x.value for x in a.data]}
                                for a in m.attributes if a.data_type in ('FLOAT','INT','INT8','BOOLEAN','FLOAT_VECTOR','FLOAT2','FLOAT_COLOR','BYTE_COLOR','INT32_2D')},
                            'genericSchema':[(a.name,a.domain,a.data_type) for a in m.attributes],
                            'mat':[x.name if x else None for x in m.materials],
                            'indices':[p.material_index for p in m.polygons],
                            'color':{a.name:[list(x.color) for x in a.data] for a in m.color_attributes}}
                    for m in bpy.data.meshes},
            'materials':{m.name:list(m.diffuse_color) for m in bpy.data.materials}}


def fixture(variant):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    # Disposable factory startup only. Remove orphan default cube data, then
    # now-unreferenced factory material before creating authored fixture.
    # Otherwise second save drops the factory orphan independently of snap.
    for m in list(bpy.data.meshes):
        if m.users==0:bpy.data.meshes.remove(m)
    for m in list(bpy.data.materials):
        if m.users==0:bpy.data.materials.remove(m)
    s=bpy.context.scene
    s.tool_settings.transform_pivot_point='MEDIAN_POINT'
    for k in FLAGS:
        setattr(s.tool_settings,k,False)
    positions=dict(BASE)
    names=list(BASE)
    if variant=='fractional':
        positions.update(A=(.1,0,0),B=(.2,0,0),C=(.3,0,0))
        names=['C','A','D','B']
    elif variant.startswith('cancellation'):
        positions.update(A=(900,0,0),B=(-900,0,0),C=(.00003,0,0))
        names=['A','C','D','B'] if variant=='cancellation-acb' else ['A','B','D','C']
    elif variant=='64':
        positions.update({f'P{i:02}':(i%7,i%3,i%5) for i in range(61)})
        names=list(positions)
    for i,name in enumerate(names):
        position=positions[name]
        m=bpy.data.meshes.new(name+'Mesh')
        m.from_pydata([(0,0,0),(1+i*.25,0,0),(0,1,0),(0,0,1)],[],[(0,2,1),(0,1,3),(1,2,3),(2,0,3)])
        m.update()
        uv=m.uv_layers.new(name='ProofUV')
        for j,x in enumerate(uv.uv):
            x.vector=(j/12,(j%3)/3)
        col=m.color_attributes.new(name='ProofColor',type='FLOAT_COLOR',domain='POINT')
        for j,x in enumerate(col.data):
            x.color=(i/4,j/4,.25,1)
        mat=bpy.data.materials.new(name+'ProofMat')
        mat.diffuse_color=(i/4,.25,.5,1)
        m.materials.append(mat)
        o=bpy.data.objects.new(name,m)
        s.collection.objects.link(o)
        o.location=position
        o.scale=(1+i*.25,1+i*.1,1+i*.3)
        if i==1:
            o.rotation_mode='QUATERNION'
            o.rotation_quaternion=(.5,.5,.5,.5)
        else:
            o.rotation_euler=(i*.15,.12,.27)
        o.select_set(name!='D')
    layer=bpy.context.view_layer
    layer.objects.active=layer.objects['C']
    s.cursor.rotation_mode='QUATERNION'
    s.cursor.rotation_quaternion=(.5,.5,.5,.5)
    s.cursor.location=(8,-3,4)
    a,b,c,d=(layer.objects[n] for n in ('A','B','C','D'))
    if variant=='bounds': s.tool_settings.transform_pivot_point='BOUNDING_BOX_CENTER'
    elif variant=='active': s.tool_settings.transform_pivot_point='ACTIVE_ELEMENT'
    elif variant=='individual':s.tool_settings.transform_pivot_point='INDIVIDUAL_ORIGINS'
    elif variant=='cursor-pivot':s.tool_settings.transform_pivot_point='CURSOR'
    elif variant=='single':
        for o in layer.objects:o.select_set(o.name=='A')
        layer.objects.active=a
    elif variant=='mixed':c.location=s.cursor.location
    elif variant=='signed-zero-mixed':
        # A and C already at cursor numerically; B moves on Y.
        # Store both signs of zero intentionally; Blender may normalize raw
        # world/evaluated position independently of stored location.
        s.cursor.location=(0.,-0.,0.)
        a.location=(-0.,-0.,-0.)
        b.location=(0.,1.,-0.)
        c.location=(0.,0.,0.)
    elif variant=='lock': b.lock_location[1]=True
    elif variant=='parent': b.parent=a
    elif variant=='child': d.parent=a
    elif variant=='constraint': b.constraints.new('COPY_LOCATION').target=d
    elif variant=='incoming': d.constraints.new('COPY_LOCATION').target=a
    elif variant=='driver':
        drv=d.driver_add('location',0).driver
        var=drv.variables.new();var.name='proof';var.targets[0].id=a;var.targets[0].data_path='location.x'
        drv.expression='proof'
    elif variant=='hidden': b.hide_set(True)
    elif variant=='unselectable': b.hide_select=True
    elif variant=='shared': b.data=a.data
    elif variant=='camera':
        bpy.data.objects.remove(b,do_unlink=True)
        b=bpy.data.objects.new('B',bpy.data.cameras.new('Bcamera'))
        s.collection.objects.link(b);b.select_set(True)
    elif variant=='instance':
        coll=bpy.data.collections.new('ProofInstance')
        s.collection.children.link(coll);s.collection.objects.unlink(a);coll.objects.link(a)
        # Collection instancing is a native Empty operation. A mesh's
        # instancing enum exposes VERTS/FACES, not COLLECTION.
        inst=bpy.data.objects.new('ProofCollectionInstance',None)
        s.collection.objects.link(inst)
        inst.instance_type='COLLECTION';inst.instance_collection=coll
        inst.select_set(False)
    elif variant=='modifier': b.modifiers.new('Proof','SUBSURF')
    elif variant=='unknown-int2': b.data.attributes.new(name='UnexpectedPair',type='INT32_2D',domain='POINT')
    elif variant=='custom-normals': b.data.normals_split_custom_set([(0,0,1)]*len(b.data.loops))
    elif variant=='delta': b.delta_location=(.25,0,0)
    elif variant=='noop':
        for o in (a,b,c):o.location=s.cursor.location
    elif variant in FLAGS: setattr(s.tool_settings,variant,True)
    elif variant=='saved-selection': a.select_set(False); d.select_set(True); layer.objects.active=d
    elif variant=='fractional':s.cursor.location=(.9,0,0)
    elif variant.startswith('cancellation'):s.cursor.location=(.00018,.2,.3)
    elif variant=='64':s.cursor.location=(5,6,7)
    elif variant!='median': raise AssertionError(variant)
    layer.update()


def signed_zero_observation():
    ctx=bpy.context
    dg=ctx.evaluated_depsgraph_get()
    def bits(v):return [struct.pack('=f',x).hex() for x in v]
    members={}
    for n in ('A','B','C'):
        o=ctx.view_layer.objects[n]
        members[n]={'loc':bits(o.location),'world':bits(o.matrix_world.translation),
                    'evaluatedWorld':bits(o.evaluated_get(dg).matrix_world.translation)}
    assert any('00000080' in m['loc'] for m in members.values()),'Signed-zero source archive lost all negative-zero local inputs'
    assert any('00000000' in m['loc'] for m in members.values()),'Signed-zero source archive missing positive-zero local inputs'
    normalized=any(m['loc']!=m['world'] or m['loc']!=m['evaluatedWorld'] for m in members.values())
    return {'cursor':bits(ctx.scene.cursor.location),'members':members,
            'sourceOriginBitsNormalized':normalized}


def native():
    win=bpy.context.window
    area=next((a for a in win.screen.areas if a.type=='VIEW_3D'),None) if win and win.screen else None
    region=next((r for r in area.regions if r.type=='WINDOW'),None) if area else None
    assert win and area and region,'BLOCKED: actual VIEW_3D WINDOW context unavailable'
    with bpy.context.temp_override(window=win,area=area,region=region):
        op=bpy.ops.view3d.snap_selected_to_cursor
        assert op.poll(),'BLOCKED: native operator poll false in actual VIEW_3D'
        # Actual selected original Base order. No centroid/evaluated
        # accumulation in no-offset branch.
        original_selected={o.as_pointer() for o in bpy.context.selected_objects}
        print('NATIVE_BASE_ORDER',[o.name for o in bpy.context.view_layer.objects if o.as_pointer() in original_selected])
        props=op.get_rna_type().properties
        kw={'use_offset':False}
        if 'use_rotation' in props: kw['use_rotation']=False
        assert op(**kw)=={'FINISHED'},'Native operator did not finish'
        print('NATIVE_ORACLE',bpy.app.version_string,kw,'VIEW_3D/WINDOW FINISHED')
    bpy.context.view_layer.update()


def load_leaf():
    # The leaf import uses exactly the existing certified helpers; the
    # standalone operator path above does not import either implementation.
    sys.path.insert(0,str(ROOT/'server/modules/snap-keep-offset'))
    spec=importlib.util.spec_from_file_location('object_to_cursor',ROOT/'server/modules/snap-individual/object_to_cursor.py')
    leaf=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(leaf)
    return leaf


if MODE=='create':
    fixture(ARGS[0]); save(ARGS[1])
elif MODE=='native':
    native(); save(ARGS[0])
elif MODE=='leaf':
    req=dict(REQ)
    if len(ARGS)>1:
        if ARGS[1]=='reverse':req['objects']=list(reversed(REQ['objects']))
        elif ARGS[1]=='acb':req['objects']=['A','C','B']
        elif ARGS[1]=='single':req.update(objects=['A'],active='A')
        elif ARGS[1]=='64':req['objects']=list(reversed([o.name for o in bpy.context.selected_objects]))
        else:raise AssertionError(ARGS[1])
    print('LEAF_REQUEST_ORDER',req['objects'])
    before={o.name:tuple(o.location) for o in bpy.context.view_layer.objects if o.name in req['objects']}
    result=load_leaf().apply(bpy.context,bpy.data,req,enabled=True)
    changed=[o.name for o in bpy.context.view_layer.objects
             if o.name in before and before[o.name]!=tuple(o.location)]
    assert result=={**req,'changed':changed},'Invalid leaf result/changed member order'
    print('LEAF_RESULT',json.dumps(result,sort_keys=True))
    save(ARGS[0])
elif MODE=='reject':
    variant=ARGS[0]
    data=dict(REQ)
    if variant=='empty':data.update(objects=[])
    elif variant=='duplicates':data.update(objects=['A','A','C'])
    elif variant=='missing':data.update(objects=['A','X','C'])
    elif variant=='outside':data.update(active='D')
    elif variant=='65':data.update(objects=['C']+['X'+str(i) for i in range(64)])
    elif variant=='65-real':data.update(objects=[o.name for o in bpy.context.view_layer.objects])
    elif variant=='extra':data.update(position=[0,0,0])
    elif variant=='offset-param':data.update(use_offset=True)
    elif variant=='rotation-param':data.update(use_rotation=True)
    elif variant=='other-target':data.update(target='OBJECT_SELECTION_KEEP_OFFSET')
    before=snapshot()
    reasons={
        **{k:'Known raw native pivot' for k in FLAGS},
        'lock':'Unsupported dependency','parent':'Unsupported dependency','child':'Unsupported dependency',
        'constraint':'Unsupported dependency','incoming':'Incoming object ID reference','driver':'Incoming object ID reference',
        'hidden':'not native selectable','unselectable':'not native selectable','shared':'Only visible selectable',
        'camera':'Only visible selectable','instance':'collection instance','modifier':'Unsupported dependency',
        'custom-normals':'Only visible selectable','unknown-int2':'Unsupported generic mesh attribute type','delta':'Only ordinary positive-scale','noop':'All selected objects already numerically unchanged',
        'empty':'1–64 distinct','duplicates':'1–64 distinct','missing':'Selected mesh unavailable',
        'outside':'1–64 distinct','65':'1–64 distinct','65-real':'1–64 distinct',
        **{k:'Invalid Individual Snap request' for k in ('extra','offset-param','rotation-param','other-target')},
        'disabled':'draft disabled'}
    if variant=='signed-zero-normalized':
        measurement=signed_zero_observation()
        assert measurement['sourceOriginBitsNormalized'],'Cannot classify this fixture as normalized without raw source mismatch'
        print('SIGNED_ZERO_SOURCE',json.dumps(measurement,sort_keys=True))
        reasons[variant]='Evaluated origin differs from ordinary root location'
    assert variant in reasons,variant
    try:
        load_leaf().apply(bpy.context,bpy.data,data,enabled=(variant!='disabled'))
    except ValueError as e:
        assert reasons[variant] in str(e),('Rejected at wrong guard',variant,str(e),reasons[variant])
        print('DRAFT_REFUSED',variant,str(e))
    else:
        raise AssertionError('Unexpected accepted '+variant)
    assert json.dumps(snapshot(),sort_keys=True,allow_nan=False)==json.dumps(before,sort_keys=True,allow_nan=False),         'Rejection mutated source state (including signed zero)'
elif MODE=='signed-zero-observe':
    measurement=signed_zero_observation()
    Path(ARGS[0]).write_text(json.dumps(measurement,sort_keys=True),encoding='utf-8')
    print('SIGNED_ZERO_SOURCE',json.dumps(measurement,sort_keys=True))
elif MODE=='read':
    Path(ARGS[0]).write_text(json.dumps(snapshot(),sort_keys=True),encoding='utf-8')
else:
    raise AssertionError(MODE)
