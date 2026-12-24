"""CORE19 draft independent operator oracle and real archive witness. Run in Blender.
Never substitutes math/RNA for the actual VIEW_3D operator.
"""
import bpy
import json
from pathlib import Path
import sys
import importlib.util
import struct

ROOT=Path(__file__).resolve().parents[3]
REQ={'target':'OBJECT_SELECTION_TO_ACTIVE','objects':['A','B','C'],'active':'C'}
BASE={'A':(-5,1,0),'B':(1,4,1),'C':(10,-2,5),'D':(13,7,-3)}
PIVOTS=('MEDIAN_POINT','BOUNDING_BOX_CENTER','INDIVIDUAL_ORIGINS','ACTIVE_ELEMENT','CURSOR')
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
            'originalBaseOrder':[o.name for o in l.objects],
            'evaluatedBaseOrder':[o.name for o in e.objects],
            'frame':[s.frame_current,s.frame_subframe],'pivot':s.tool_settings.transform_pivot_point,
            'flags':[getattr(s.tool_settings,k) for k in FLAGS],
            'cursor':{'mode':c.rotation_mode,'location':list(c.location),
                      'locationBits':[struct.pack('=f',x).hex() for x in c.location],
                      'matrixBits':[struct.pack('=f',x).hex() for row in c.matrix for x in row],
                      'rotationEuler':list(c.rotation_euler),'rotationQuaternion':list(c.rotation_quaternion),
                      'rotationAxisAngle':list(c.rotation_axis_angle),'matrix':[x for row in c.matrix for x in row]},
            'active':l.objects.active.name if l.objects.active else None,
            'objects':{o.name:{'mesh':o.data.name if o.type=='MESH' else None,
                               'location':list(o.location),'matrix':[x for row in o.matrix_world for x in row],
                               'locationBits':[struct.pack('=f',x).hex() for x in o.location],
                               'matrixBits':[struct.pack('=f',x).hex() for row in o.matrix_world for x in row],
                               'rawRotationScaleBits':{k:[struct.pack('=f',x).hex() for x in getattr(o,k)] for k in ('rotation_euler','rotation_quaternion','rotation_axis_angle','scale')},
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
        positions.update(A=(900,.2,-900),B=(-900,.00018,.2),C=(.00018,.00018,.00018))
        names=['C','A','D','B']
    elif variant=='mixed':
        positions['B']=positions['C']
    elif variant=='noop':
        positions['A']=positions['B']=positions['C']
    elif variant=='signed-zero-anchor':
        positions['C']=(-0.,1.,2.)
    elif variant=='signed-zero-member':
        positions['C']=(0.,1.,2.)
        positions['B']=(-0.,1.,2.)
    elif variant=='subnormal':
        positions['C']=(2.**-140,1.,2.)
    elif variant in ('64','65'):
        positions.update({f'P{i:02}':(i%7,i%3,i%5) for i in range(61 if variant=='64' else 62)})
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
    if variant.startswith('pivot-'):
        assert variant[6:] in PIVOTS
        s.tool_settings.transform_pivot_point=variant[6:]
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
    elif variant=='anchor-unselected': c.select_set(False);layer.objects.active=c
    elif variant=='negative-scale': b.scale=(-1,1,1)
    elif variant=='singular': b.scale=(0,1,1)
    elif variant=='shape-key': b.shape_key_add(name='Basis')
    elif variant=='animation': b.keyframe_insert(data_path='location',frame=1)
    elif variant=='multi-collection':
        coll=bpy.data.collections.new('ProofOther');s.collection.children.link(coll);coll.objects.link(b)
    elif variant=='another-scene':
        sc=bpy.data.scenes.new('ProofScene');sc.collection.objects.link(b)
    elif variant in FLAGS: setattr(s.tool_settings,variant,True)
    elif variant=='saved-selection': a.select_set(False); d.select_set(True); layer.objects.active=d
    elif variant not in ('basic','fractional','mixed','noop','64','65','signed-zero-anchor','signed-zero-member','subnormal'): raise AssertionError(variant)
    layer.update()


def native():
    win=bpy.context.window
    area=next((a for a in win.screen.areas if a.type=='VIEW_3D'),None) if win and win.screen else None
    region=next((r for r in area.regions if r.type=='WINDOW'),None) if area else None
    assert win and area and region,'BLOCKED: actual VIEW_3D WINDOW context unavailable'
    with bpy.context.temp_override(window=win,area=area,region=region):
        op=bpy.ops.view3d.snap_selected_to_active
        assert op.poll(),'BLOCKED: actual Selection to Active operator poll false'
        selected={o.as_pointer() for o in bpy.context.selected_editable_objects}
        print('NATIVE_ORIGINAL_SELECTED_EDITABLE_BASE_ORDER',[o.name for o in bpy.context.view_layer.objects if o.as_pointer() in selected])
        assert op()=={'FINISHED'},'Genuine native Selection to Active did not finish'
        print('NATIVE_ORACLE',bpy.app.version_string,'VIEW_3D/WINDOW snap_selected_to_active FINISHED')
    bpy.context.view_layer.update()


def load_leaf():
    spec=importlib.util.spec_from_file_location('object_snap_to_active',ROOT/'server/modules/snap-to-active/object_snap_to_active.py')
    leaf=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(leaf)
    return leaf


def selected_request(suffix):
    req={**REQ,'objects':list(REQ['objects'])}
    if suffix=='reverse':req['objects'].reverse()
    elif suffix in ('64','65'):req['objects']=[o.name for o in reversed(list(bpy.context.selected_objects))]
    elif suffix=='anchor-unselected':req['objects']=['A','B']
    elif suffix!='basic':raise AssertionError(suffix)
    return req


if MODE=='create':
    fixture(ARGS[0]);save(ARGS[1])
elif MODE=='native':
    native();save(ARGS[0])
elif MODE=='leaf':
    req=selected_request(ARGS[1] if len(ARGS)>1 else 'basic')
    old=snapshot()
    receipt=load_leaf().apply(bpy.context,bpy.data,req,enabled=True)
    new=snapshot()
    assert receipt['target']==REQ['target'] and receipt['objects']==req['objects'] and receipt['active']==req['active']
    assert new['objects'][req['active']]['locationBits']==old['objects'][req['active']]['locationBits']
    changed=[n for n in old['originalBaseOrder'] if n in req['objects'] and old['objects'][n]['location']!=new['objects'][n]['location']]
    assert receipt['changed']==changed and changed and req['active'] not in changed
    assert receipt['anchor']==old['objects'][req['active']]['location']
    print('LEAF_RECEIPT',json.dumps(receipt,sort_keys=True))
    save(ARGS[0])
elif MODE=='reject':
    variant=ARGS[0]
    data={**REQ,'objects':list(REQ['objects'])}
    if variant=='one':data.update(objects=['A'],active='A')
    elif variant=='duplicates':data.update(objects=['A','A','C'])
    elif variant=='missing':data.update(objects=['A','X','C'])
    elif variant=='outside':data.update(active='D')
    elif variant=='anchor-unselected':data.update(objects=['A','B'])
    elif variant=='65-real':data=selected_request('65')
    elif variant=='extra':data.update(position=[0,0,0])
    before=snapshot()
    reasons={
        **{k:'Known native pivot' for k in FLAGS},
        'lock':'Unsupported dependency','parent':'Unsupported dependency','child':'Unsupported dependency',
        'constraint':'Unsupported dependency','incoming':'Incoming object ID reference','driver':'Incoming object ID reference',
        'hidden':'not native selectable','unselectable':'not native selectable','shared':'Only visible selectable',
        'camera':'Only visible selectable','instance':'collection instance','modifier':'Unsupported dependency',
        'custom-normals':'Only visible selectable','unknown-int2':'Unsupported generic mesh attribute type',
        'delta':'Only ordinary positive-scale','negative-scale':'Only ordinary positive-scale',
        'singular':'Only ordinary positive-scale','shape-key':'Only visible selectable','animation':'Unsupported dependency',
        'multi-collection':'Only one local collection','another-scene':'Only one local collection',
        'noop':'All selected members','one':'2–64 distinct','duplicates':'2–64 distinct','missing':'Selected mesh unavailable',
        'outside':'2–64 distinct','anchor-unselected':'2–64 distinct','65-real':'2–64 distinct',
        'extra':'Invalid Selection to Active request','disabled':'draft disabled',
        'subnormal':'Subnormal','signed-zero-anchor':'Evaluated origin differs',
        'signed-zero-member':'Evaluated origin differs'}
    assert variant in reasons,variant
    # Signed zeros are version/environment-dependent. Under raw world/local
    # agreement the leaf explicitly refuses when active add-sub normalizes it;
    # if native world already normalized, the earlier exact raw guard refuses.
    if variant in ('signed-zero-anchor','signed-zero-member'):
        name='C' if variant=='signed-zero-anchor' else 'B'
        assert before['objects'][name]['locationBits'][0]=='00000080', 'Fixture lost signed-zero source; cannot claim coverage'
    try:
        load_leaf().apply(bpy.context,bpy.data,data,enabled=(variant!='disabled'))
    except ValueError as e:
        permitted=[reasons[variant]]
        if variant=='signed-zero-anchor':permitted.append('Active anchor signed-zero normalization')
        if variant=='another-scene':permitted.append('Object participates in another scene')
        if variant=='subnormal':permitted.append('Evaluated origin differs')
        assert any(x in str(e) for x in permitted),('Rejected at wrong guard',variant,str(e),permitted)
        print('DRAFT_REFUSED',variant,str(e))
    else:
        raise AssertionError('Unexpected accepted '+variant)
    assert json.dumps(snapshot(),sort_keys=True,allow_nan=False)==json.dumps(before,sort_keys=True,allow_nan=False),'Rejection mutated source state'
elif MODE=='read':
    Path(ARGS[0]).write_text(json.dumps(snapshot(),sort_keys=True,allow_nan=False),encoding='utf-8')
else:
    raise AssertionError(MODE)
