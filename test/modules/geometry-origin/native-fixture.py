"""Independent Geometry to Origin actual operator oracle and archive witness.
Native path imports no leaf. Run in actual Blender, never Python math stand-in.
"""
import bpy
import json
import importlib.util
import struct
import sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
REQ={'target':'GEOMETRY_ORIGIN','object':'A'}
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
                               'matrixBits':[struct.pack('=f',x).hex() for row in o.matrix_world for x in row],
                               'slots':[(sl.link,sl.material.name if sl.material else None) for sl in o.material_slots],
                               'activeMaterial':o.active_material_index,
                               'worldPositionBits':[struct.pack('=f',x).hex() for x in o.matrix_world.translation],
                               'scale':list(o.scale),'mode':o.rotation_mode,
                               'euler':list(o.rotation_euler),'quaternion':list(o.rotation_quaternion),
                               'axisAngle':list(o.rotation_axis_angle),'selected':o.select_get(view_layer=l),
                               'hidden':o.hide_get(view_layer=l),'lock':list(o.lock_location)}
                       for o in l.objects},
            'mesh':{m.name:{'vertices':[list(v.co) for v in m.vertices],
                            'vertexBits':[[struct.pack('=f',x).hex() for x in v.co] for v in m.vertices],
                            'edges':[list(e.vertices) for e in m.edges],
                            'faces':[list(p.vertices) for p in m.polygons],
                            'selected':[[e.select for e in seq] for seq in (m.vertices,m.edges,m.polygons)],
                            'hidden':[[e.hide for e in seq] for seq in (m.vertices,m.edges,m.polygons)],
                            'sharp':[e.use_edge_sharp for e in m.edges],
                            'seam':[e.use_seam for e in m.edges],
                            'smooth':[p.use_smooth for p in m.polygons],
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
            'materials':{m.name:{'diffuse':list(m.diffuse_color),'users':m.users,'fake':m.use_fake_user}
                         for m in bpy.data.materials}}


PIVOTS={'median':'MEDIAN_POINT','bounds':'BOUNDING_BOX_CENTER','active':'ACTIVE_ELEMENT',
        'individual':'INDIVIDUAL_ORIGINS','cursor-pivot':'CURSOR'}


def fixture(variant):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    # Native factory-only leftover ID cleanup (not production behavior).
    for m in list(bpy.data.meshes):
        if m.users==0:bpy.data.meshes.remove(m)
    for m in list(bpy.data.materials):
        if m.users==0:bpy.data.materials.remove(m)
    s=bpy.context.scene
    s.tool_settings.transform_pivot_point=PIVOTS.get(variant,'MEDIAN_POINT')
    for k in FLAGS:setattr(s.tool_settings,k,False)
    coords=[(2,0,0),(6,0,0),(2,4,0),(2,0,2)]
    if variant=='loose-hidden':coords.append((8,4,2))
    elif variant.startswith('cancel-'):
        coords=[(900,0,0),(-900,1,0),(.00003,0,1),(1.,2.,0)] if variant=='cancel-abc' else [(900,0,0),(.00003,0,1),(-900,1,0),(1.,2.,0)]
    elif variant in ('1024','1025','1026'):
        count=int(variant)
        coords.extend([(1.+(i%5)*.125,2.+(i%3)*.25,3.+(i%7)*.5) for i in range(count-4)])
    elif variant=='noop':coords=[(-1,-1,-1),(1,1,-1),(1,-1,1),(-1,1,1)]
    elif variant=='signed-zero':coords[0]=(-0.,0.,0.)
    elif variant=='coincident':coords=[(2,0,0)]
    for i,name in enumerate(('A','D')):
        m=bpy.data.meshes.new(name+'Mesh')
        p=coords if name=='A' else [(1,1,0),(3,1,0),(1,2,0),(1,1,3)]
        faces=[(0,2,1),(0,1,3),(1,2,3),(2,0,3)] if len(p)>=4 else []
        m.from_pydata(p,[],faces)
        m.update()
        uv=m.uv_layers.new(name='ProofUV')
        for j,x in enumerate(uv.uv):x.vector=(j/12.,(j%3)/3.)
        col=m.color_attributes.new(name='ProofColor',type='FLOAT_COLOR',domain='POINT')
        for j,x in enumerate(col.data):x.color=(i/4.,(j%4)/4.,.25,1.)
        attr=m.attributes.new(name='ProofScalar',type='FLOAT',domain='POINT')
        for j,x in enumerate(attr.data):x.value=(j%9)*.125
        mat=bpy.data.materials.new(name+'ProofMat');mat.diffuse_color=(i/4,.25,.5,1)
        m.materials.append(mat)
        if len(m.edges)>0:m.edges[0].use_seam=True;m.edges[0].use_edge_sharp=True
        if len(m.polygons)>0:m.polygons[0].use_smooth=True
        if variant=='loose-hidden' and name=='A':
            m.vertices[4].hide=True;m.vertices[1].select=True
        o=bpy.data.objects.new(name,m);s.collection.objects.link(o)
        o.location=(10,-5,2) if name=='A' else (8,7,-3)
        o.scale=(2,3,4) if name=='A' else (1.,1.,1.)
        o.rotation_euler=(.17,-.23,.67) if name=='A' else (.2,.1,.3)
        o.select_set(name=='A')
    layer=bpy.context.view_layer
    a,d=(layer.objects[n] for n in ('A','D'))
    layer.objects.active=a
    s.cursor.location=(8,-3,4)
    s.cursor.rotation_mode='QUATERNION'
    s.cursor.rotation_quaternion=(.5,.5,.5,.5)
    if variant=='lock-loc':a.lock_location[0]=True
    elif variant=='lock-rot':a.lock_rotation[1]=True
    elif variant=='lock-scale':a.lock_scale[2]=True
    elif variant=='parent':a.parent=d
    elif variant=='child':d.parent=a
    elif variant=='constraint':a.constraints.new('COPY_LOCATION').target=d
    elif variant=='incoming':d.constraints.new('COPY_LOCATION').target=a
    elif variant=='driver':
        drv=d.driver_add('location',0).driver
        var=drv.variables.new();var.name='proof';var.targets[0].id=a;var.targets[0].data_path='location.x'
        drv.expression='proof'
    elif variant=='shared':d.data=a.data
    elif variant=='hidden-object':a.hide_set(True)
    elif variant=='unselectable':a.hide_select=True
    elif variant=='modifier':a.modifiers.new('Proof','SUBSURF')
    elif variant=='custom-normals':a.data.normals_split_custom_set([(0,0,1)]*len(a.data.loops))
    elif variant=='shape-key':a.shape_key_add(name='Basis')
    elif variant=='unknown-int2':a.data.attributes.new(name='UnexpectedPair',type='INT32_2D',domain='POINT')
    elif variant=='delta':a.delta_location=(.25,0,0)
    elif variant=='quaternion':a.rotation_mode='QUATERNION';a.rotation_quaternion=(.5,.5,.5,.5)
    elif variant=='camera':
        bpy.data.objects.remove(a,do_unlink=True)
        a=bpy.data.objects.new('A',bpy.data.cameras.new('Acamera'));s.collection.objects.link(a)
        a.select_set(True);layer.objects.active=a
    elif variant=='instance':
        coll=bpy.data.collections.new('ProofInstance')
        s.collection.children.link(coll);s.collection.objects.unlink(a);coll.objects.link(a)
        inst=bpy.data.objects.new('ProofCollectionInstance',None);s.collection.objects.link(inst)
        inst.instance_type='COLLECTION';inst.instance_collection=coll;inst.select_set(False)
    elif variant=='other-scene':
        coll=bpy.data.collections.new('SharedSource')
        s.collection.children.link(coll);s.collection.objects.unlink(a);coll.objects.link(a)
        other=bpy.data.scenes.new('OtherProofScene');other.collection.children.link(coll)
    elif variant in FLAGS:setattr(s.tool_settings,variant,True)
    elif variant=='saved-selection':a.select_set(False);d.select_set(True);layer.objects.active=d
    elif variant=='empty-mesh':a.data.clear_geometry()
    elif variant not in PIVOTS and variant not in ('loose-hidden','cancel-abc','cancel-acb','1024','1025','1026','noop','signed-zero','coincident'):
        raise AssertionError(variant)
    layer.update()


def native(center=None):
    op=bpy.ops.object.origin_set
    assert bpy.context.mode=='OBJECT'
    assert op.poll(),'BLOCKED: actual native origin_set poll false'
    assert [o.name for o in bpy.context.selected_editable_objects]==['A']
    kwargs={'type':'GEOMETRY_ORIGIN'}
    if center is not None:kwargs['center']=center
    assert op(**kwargs)=={'FINISHED'},'Native origin_set failed'
    print('NATIVE_ORACLE',bpy.app.version_string,kwargs,'OBJECT/scene editable FINISHED')
    bpy.context.view_layer.update()


def load_leaf():
    sys.path.insert(0,str(ROOT/'server/modules/snap-keep-offset'))
    spec=importlib.util.spec_from_file_location('geometry_origin',ROOT/'server/modules/geometry-origin/geometry_origin.py')
    leaf=importlib.util.module_from_spec(spec);spec.loader.exec_module(leaf)
    return leaf


def canonical(x):return json.dumps(x,sort_keys=True,allow_nan=False)


if MODE=='create':
    fixture(ARGS[0]);save(ARGS[1])
elif MODE=='native':
    native(ARGS[1] if len(ARGS)>1 else None);save(ARGS[0])
elif MODE=='leaf':
    leaf=load_leaf()
    plan=leaf.plan(bpy.context,bpy.data,REQ,bpy.app.version)
    print('LEAF_PLAN',plan[2],list(plan[3]))
    result=leaf.apply(bpy.context,bpy.data,REQ,enabled=True)
    assert result=={'target':'GEOMETRY_ORIGIN','object':'A','centerMode':plan[2],'center':list(plan[3])}
    print('LEAF_RESULT',canonical(result));save(ARGS[0])
elif MODE=='reject':
    variant=ARGS[0];data=dict(REQ)
    if variant=='bad-target':data['target']='ORIGIN_GEOMETRY'
    elif variant=='bad-object':data['object']='missing'
    elif variant=='extra-center':data['center']='MEDIAN'
    elif variant=='extra-objects':data['objects']=['A','D']
    reasons={
      'bad-target':'Invalid Geometry to Origin singleton request','bad-object':'Selected mesh unavailable',
      'extra-center':'Invalid Geometry to Origin singleton request','extra-objects':'Invalid Geometry to Origin singleton request',
      'disabled':'draft disabled','lock-loc':'Unsupported dependency','lock-rot':'Only ordinary unlocked Euler',
      'lock-scale':'Only ordinary unlocked Euler','parent':'Unsupported dependency','child':'Unsupported dependency',
      'constraint':'Unsupported dependency','incoming':'Incoming object ID reference','driver':'Incoming object ID reference',
      'shared':'Only visible selectable','hidden-object':'not native selectable','unselectable':'not native selectable',
      'modifier':'Unsupported dependency','custom-normals':'Only visible selectable','shape-key':'Only visible selectable',
      'unknown-int2':'Unsupported generic mesh attribute type','delta':'Only ordinary positive-scale',
      'quaternion':'Only ordinary unlocked Euler','camera':'Only visible selectable','instance':'collection instance',
      'other-scene':'Object participates in another scene','empty-mesh':'1–1024 original vertices',
      '1025':'1–1024 original vertices','1026':'1–1024 original vertices','signed-zero':'Negative-zero raw mesh coordinate unsupported',
      'noop':'Geometry already centered',**{k:'Native origin/child/auto-key flags unsupported' for k in FLAGS}
    }
    assert variant in reasons
    before=canonical(snapshot())
    try:load_leaf().apply(bpy.context,bpy.data,data,enabled=(variant!='disabled'))
    except ValueError as e:
        assert reasons[variant] in str(e),(variant,str(e),reasons[variant])
        print('DRAFT_REFUSED',variant,str(e))
    else:raise AssertionError('Unexpected accepted '+variant)
    assert canonical(snapshot())==before,'Refusal mutated source'
elif MODE=='read':
    Path(ARGS[0]).write_text(canonical(snapshot()),encoding='utf8')
else:raise AssertionError(MODE)
