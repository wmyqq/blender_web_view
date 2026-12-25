"""Independent 5.3.1 native fixture; launch ONLY after exclusive gate release.

The direct mode never imports CORE22. The adapter is imported only in leaf
and rejection modes. All final .blend files are independently reopened by
run-native-draft.py. Existing CORE21 fixture supplies original rich source
and native stock creation, not the candidate Angle setter.
"""
import ast
import hashlib
import json
import math
import struct
import sys
from pathlib import Path
import bpy

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
previous=HERE.parent/'core-21-auto-smooth/native-fixture.py'
tree=ast.parse(previous.read_text(),filename=str(previous))
# Load only setup/functions, not its CLI dispatch or native mutations.
cut=next(i for i,n in enumerate(tree.body)if isinstance(n,ast.Assign)
         and any(isinstance(t,ast.Name)and t.id=='args' for t in n.targets))
ns={'__file__':str(previous),'__name__':'core21_independent_fixture'}
exec(compile(ast.Module(body=tree.body[:cut],type_ignores=[]),str(previous),'exec'),ns)


def active():return bpy.data.objects[ns['RICH']]
def bits(v):return struct.pack('<f',v).hex()


def observed_group_name(group):
    # Independent readback of the base declaration metadata and actual value,
    # including the separate materialized storage key if present.
    base=group.bl_rna.base
    prop=group.bl_rna.properties['name'];decl=base.properties['name']
    return {'base':base.identifier,'name':group.name,'type':prop.type,
            'subtype':prop.subtype,'readonly':prop.is_readonly,
            'objectReadonly':group.is_property_readonly('name'),
            'sameDeclaration':prop.as_pointer()==decl.as_pointer(),
            'storedName':group['name'] if 'name' in group.keys()else None}


def observed_native_field(socket,name):
    p=socket.bl_rna.properties[name]
    out={'type':p.type,'subtype':p.subtype,'readonly':p.is_readonly,
         'objectReadonly':socket.is_property_readonly(name),'value':getattr(socket,name)}
    if p.type=='ENUM':
        out.update(items=[x.identifier for x in p.enum_items],isFlag=p.is_enum_flag)
    return out


def observed_storage(socket):
    # Original native PropertyGroup raw dictionary access is read-only here.
    return {k:ns['scalar_bits'](socket[k])for k in socket.keys()}


def observed_geometry(socket):
    return {'path':socket.path_from_id('type'),'fields':[p.identifier for p in socket.bl_rna.properties],
            'type':observed_native_field(socket,'type'),'storage':observed_storage(socket),
            'inheritedName':observed_group_name(socket)}


def observed_socket(socket):
    v=socket.bl_rna.properties['value']
    out={'path':socket.path_from_id('value'),'value':socket.value,'type':v.type,
         'array':v.is_array,'readonly':socket.is_property_readonly('value'),
         'mode':socket.type,'attributeName':socket.attribute_name,
         'rnaFields':[p.identifier for p in socket.bl_rna.properties],
         'storageKeys':list(socket.keys()),'inheritedName':observed_group_name(socket),
         'storage':observed_storage(socket),'modeMetadata':observed_native_field(socket,'type'),
         'attributeMetadata':observed_native_field(socket,'attribute_name')}
    if v.type=='BOOLEAN':out['layerMetadata']=observed_native_field(socket,'layer_name')
    if v.type=='FLOAT':
        out.update(bits=bits(socket.value),subtype=v.subtype,unit=v.unit,
                   ranges={k:bits(getattr(v,k))for k in ('hard_min','hard_max','soft_min','soft_max')})
    return out


def observed_top(mod):
    def user_storage(v):
        try:return {'keys':list(v.keys())}
        except TypeError as e:return {'unavailable':str(e)}
    props=mod.properties
    return {'propertyType':props.bl_rna.identifier,'base':props.bl_rna.base.identifier,
            'baseBase':props.bl_rna.base.base.identifier if props.bl_rna.base.base else None,
            'path':props.path_from_id(),'ownerMatches':props.id_data.as_pointer()==mod.id_data.as_pointer(),
            'modifierType':mod.bl_rna.identifier,'modifierBase':mod.bl_rna.base.identifier,
            'topFields':{p.identifier:p.type for p in props.bl_rna.properties},
            'propertyUserStorage':user_storage(props),'modifierUserStorage':user_storage(mod)}


def observed_modifier_fields(mod):
    # Independent original RNA property metadata and actual non-Angle values.
    # Native derived timing/warnings are not archive fields; observe stable
    # scalar type, readonly status and raw float bits, plus pointer/collection
    # presence rather than pointer addresses.
    rows={}
    for p in mod.bl_rna.properties:
        k=p.identifier
        if k in ('rna_type','node_group','properties','node_warnings','execution_time'):continue
        value=getattr(mod,k)
        if p.type=='COLLECTION':
            value=[{'type':v.bl_rna.identifier,'name':getattr(v,'name',None)} for v in value]
        elif p.type=='POINTER':
            value=None if value is None else {'type':value.bl_rna.identifier,'name':getattr(value,'name',None)}
        elif type(value)is set:value=sorted(value)
        elif type(value).__name__ in ('bpy_prop_array','IDPropertyArray'):value=list(value)
        rows[k]={'type':p.type,'readonly':p.is_readonly,'value':ns['scalar_bits'](value)}
    return rows


def readback():
    report=ns['comprehensive']()
    o=active();mod=o.modifiers[0];ap=mod.properties.inputs.Input_1;ip=mod.properties.inputs.Socket_1
    report['inputs']={'Angle':observed_socket(ap),'Ignore':observed_socket(ip),
                      'Geometry':observed_geometry(mod.properties.inputs.Input_0)}
    report['modifierFields']=observed_modifier_fields(mod)
    report['topProperties']=observed_top(mod)
    report['rnaLayout']={k:[p.identifier for p in v.bl_rna.properties]
                         for k,v in [('modifier',mod),('properties',mod.properties),('inputs',mod.properties.inputs),
                                     ('geometry',mod.properties.inputs.Input_0),('outputs',mod.properties.outputs),('panels',mod.properties.panels)]}
    report['inheritedGroupNames']={k:observed_group_name(v)for k,v in
         [('inputs',mod.properties.inputs),('geometry',mod.properties.inputs.Input_0),
          ('outputs',mod.properties.outputs),('panels',mod.properties.panels)]}
    report['materials']={m.name:{'users':m.users,'diffuseBits':[bits(x)for x in m.diffuse_color],
                                 'fake':m.use_fake_user,'nodes':m.use_nodes,'library':bool(m.library)}
                         for m in bpy.data.materials}
    report['inventory']=sorted([id.bl_rna.identifier,id.name_full,id.users]for id in bpy.data.user_map())
    report['archiveContext']={'scene':bpy.context.scene.name,'frame':bpy.context.scene.frame_current,
                              'subframe':bits(bpy.context.scene.frame_subframe),
                              'pivot':bpy.context.scene.tool_settings.transform_pivot_point,
                              'cursor':[bits(v)for row in bpy.context.scene.cursor.matrix for v in row],
                              'mode':bpy.context.mode}
    return report


def dump(p,data):Path(p).write_text(json.dumps(data,ensure_ascii=False,sort_keys=True,allow_nan=False),encoding='utf-8')


def adapter():
    sys.path[:0]=[str(ROOT/'server/modules'/p)for p in ('core-22-stock-angle','core-21-auto-smooth','geometry-origin','snap-keep-offset','core-object-delete','mesh-27')]
    import stock_angle_worker_adapter
    return stock_angle_worker_adapter


def direct_value(degrees):
    o=active()
    mod=o.modifiers[0]
    socket=mod.properties.inputs.Input_1
    before=observed_socket(socket)
    assert before['type']=='FLOAT' and before['subtype']=='ANGLE' and before['unit']=='ROTATION'
    assert before['mode']=='VALUE' and not before['readonly'] and not before['array'] and before['attributeName']==''
    # Independent oracle native UI RNA path, no candidate helper/operator.
    socket.value=math.radians(degrees)
    bpy.context.view_layer.update()
    assert bits(socket.value)==bits(math.radians(degrees))
    return observed_socket(socket)


def leaf_value(degrees):
    a=adapter();o=active()
    env={'MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH':'1','MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH_ANGLE':'1'}
    kw={'editable':lambda x:x.is_editable,'selectable':o in bpy.context.selectable_objects,'limit':30000}
    data={'mode':'OBJECT','selected':[o.name],'angleDegrees':degrees}
    p=a.preflight(bpy,o,o.name,data,env,**kw)
    return a.commit_native(bpy,o,o.name,{'command':data,'expected':p},env,**kw)


def reject(case,out):
    a=adapter();o=active()
    env={'MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH':'1','MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH_ANGLE':'1'}
    kw={'editable':lambda x:x.is_editable,'selectable':True,'limit':30000}
    if case=='disabled':env={}
    if case=='unsupported43':
        assert bpy.app.version==(4,3,2)
        # Must refuse version before touching any 5.3 dynamic property.
        try:a.preflight(bpy,o,o.name,{'mode':'OBJECT','selected':[o.name],'angleDegrees':10.},env,**kw)
        except ValueError as e:assert '4.3 unsupported' in str(e);dump(out,{'refusal':str(e)});return
        raise AssertionError('4.3 not refused')
    ap=o.modifiers[0].properties.inputs.Input_1;ip=o.modifiers[0].properties.inputs.Socket_1
    deg=10.
    if case=='noop':deg=30.
    elif case=='signed-zero':deg=-0.
    elif case=='attribute-mode':ap.type='ATTRIBUTE';ap.attribute_name='Shade guard'
    elif case=='latent-name':ap.attribute_name='Shade guard';assert ap.type=='VALUE'
    elif case=='ignore':ip.value=True
    elif case=='ignore-attribute':ip.type='ATTRIBUTE';ip.attribute_name='foo'
    elif case=='ignore-layer-mode':ip.type='LAYER';ip.layer_name='Layer proof'
    elif case=='latent-layer':ip.layer_name='Layer proof';assert ip.type=='VALUE'
    elif case=='unpin':o.modifiers[0].use_pin_to_last=False
    elif case=='disabled-modifier':o.modifiers[0].show_viewport=False
    elif case=='shared-owner':ns['obj']('Extra user',o.data)
    elif case=='hidden-face':o.data.polygons[0].hide=True
    elif case=='stack':o.modifiers.new('Extra','ARRAY')
    elif case not in ('disabled',):raise AssertionError(case)
    bpy.context.view_layer.update()
    src_before=ns['snapshot']([o.name]);angle_before=bits(ap.value)
    mods_before=[(x.name,x.type)for x in o.modifiers]
    try:a.preflight(bpy,o,o.name,{'mode':'OBJECT','selected':[o.name],'angleDegrees':deg},env,**kw)
    except a.ERRORS as e:
        assert bits(ap.value)==angle_before and ns['snapshot']([o.name])==src_before
        assert mods_before==[(x.name,x.type)for x in o.modifiers]
        dump(out,{'refusal':str(e),'unchanged':True});return
    raise AssertionError('Unsupported native input was authorized: '+case)


args=sys.argv[sys.argv.index('--')+1:]
action=args.pop(0)
if action not in ('create','reject') or action=='reject' and args[0]!='unsupported43':
    assert bpy.app.version==(5,3,1) and bpy.app.build_hash==b'6dba84d904e6'
if action=='create':
    ns['create'](*args)
elif action=='add-stock':
    ns['direct'](ns['RICH'],30.);ns['save'](args[0])
elif action in ('direct','leaf'):
    deg=float(args[0]);before=readback()
    receipt=direct_value(deg) if action=='direct' else leaf_value(deg)
    after=readback()
    dump(args[2],{'before':before,'after':after,'receipt':receipt})
    ns['save'](args[1])
elif action=='inspect':dump(args[0],readback())
elif action=='reject':reject(*args)
else:raise AssertionError(action)
