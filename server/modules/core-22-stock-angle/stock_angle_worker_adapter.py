"""CORE22 source-only draft: write the existing exact stock Angle RNA socket.

No generic modifier, node property or ID-property write path. Existing CORE21
read scope and live evaluation are mandatory. Caller owns proof and rollback;
a raised error after mutation MUST discard the candidate working archive.
Native 5.3.1 schema/callback acceptance still requires independent execution.
"""
import math
import struct
from pathlib import Path
import auto_smooth_worker_adapter as core
from geometry_origin_worker_adapter import digest, typed_bytes, same_wire

need=core.need
leaf=core.leaf
KIND='OBJECT_AUTO_SMOOTH_ANGLE'
PLAN_KEYS={'kind','object','mode','selected','angleDegrees','angleRadians','angleBits',
           'nativeVersion','buildHash','stockBefore','context','protectedDigest','inputSchema'}
RECEIPT_KEYS=PLAN_KEYS|{'stockAfter','actualProtectedDigest','inputSchemaAfter'}
ERRORS=core.ERRORS


def enabled(env):
    return (core.enabled(env) and env.get('MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH_ANGLE')=='1'
            and env.get('MODELER_DISABLE_OBJECT_AUTO_SMOOTH_ANGLE')!='1')


def canonical_f32(x):
    need(type(x)is float and math.isfinite(x),'Unknown native finite float schema')
    b=struct.pack('<f',x)
    need(struct.unpack('<f',b)[0]==x,'Noncanonical native float')
    return b.hex()


def inherited_name(rna):
    """Exact Blender 5.3.1 PropertyGroup base name (rna_ID.cc 1766–1789).

    Native dynamic structs inherit this readonly IDProperty-backed STRING.
    Proof uses actual RNA declaration identity, not a coincidental name.
    """
    base=rna.bl_rna.base
    need(base is not None and base.identifier=='PropertyGroup',
         'Unexpected native dynamic PropertyGroup base')
    declaration=base.properties['name']
    prop=rna.bl_rna.properties['name']
    need(leaf.exact_id(prop,declaration) and prop.identifier=='name' and
         prop.type=='STRING' and prop.subtype=='NONE' and prop.is_readonly is True and
         rna.is_property_readonly('name') is True,'Unknown native inherited PropertyGroup name schema')
    v=rna.name
    need(type(v)is str and len(v.encode('utf-8'))<=1024,
         'Unsupported native inherited PropertyGroup name value')
    return v


def field_ids(rna):
    ids=tuple(p.identifier for p in rna.bl_rna.properties)
    need(len(ids)<=128 and len(set(ids))==len(ids),'Unknown native property inventory')
    # Name is excluded from authored dynamic SOCKET field membership only
    # after recognizing the exact inherited declaration; its actual value
    # and stored key (if present) remain in the protected witness.
    inherited_name(rna)
    return set(ids)-{'rna_type','name'}


def system_only_storage(rna):
    # Official 5.3.1 bpy_rna.cc:3808–3819 and rna_access.cc:298–301:
    # .keys checks USER idproperties, not the native system property callback.
    # This is NOT an assertion that unexposed storage is empty. Only call
    # after exact native static/generated parent type validation.
    try:
        tuple(rna.keys())
    except TypeError as e:
        need(str(e)=="bpy_struct.keys(): this type doesn't support IDProperties",
             'Unexpected native modifier storage access error')
        return 'NATIVE_USER_IDPROPERTIES_UNAVAILABLE'
    raise ValueError('Unexpected accessible top-level modifier user ID properties')


def top_properties_schema(ob,mod,props):
    br=props.bl_rna;base=br.base
    need(br.identifier=='GeometryNodesModifierInterface' and base is not None
         and base.identifier=='NodesModifierProperties' and base.base is None,
         'Unknown native top-level modifier properties type')
    ids=tuple(p.identifier for p in br.properties)
    need(len(ids)==len(set(ids)) and set(ids)-{'rna_type'}=={'inputs','outputs','panels'},
         'Unknown native top-level modifier property inventory')
    for name in ('inputs','outputs','panels'):
        prop=br.properties[name]
        need(prop.type=='POINTER','Unknown native top-level pointer property type')
    need(props.path_from_id()=='modifiers["Smooth by Angle"].properties'
         and leaf.exact_id(props.id_data,ob),'Native top-level properties owner/path mismatch')
    mr=mod.bl_rna;mb=mr.base
    need(mr.identifier=='NodesModifier' and mb is not None
         and mb.identifier=='Modifier' and mb.base is None,
         'Unknown native outer modifier RNA type')
    return {'propertyType':br.identifier,'propertyBase':base.identifier,
            'propertyPath':props.path_from_id(),'outerType':mr.identifier,'outerBase':mb.identifier,
            'systemRootUserStorage':system_only_storage(props),'modifierUserStorage':system_only_storage(mod)}


def enum_schema(socket,name,items,value):
    p=socket.bl_rna.properties[name]
    need(p.type=='ENUM' and p.subtype=='NONE' and p.is_readonly is False
         and socket.is_property_readonly(name) is False and p.is_enum_flag is False,
         'Unsupported stock native enum metadata: '+name)
    actual=tuple(item.identifier for item in p.enum_items)
    need(actual==items and type(getattr(socket,name))is str and getattr(socket,name)==value,
         'Unsupported stock native enum items/value: '+name)
    return {'type':'ENUM','subtype':'NONE','readonly':False,'items':actual,'value':value}


def empty_name_schema(socket,name):
    p=socket.bl_rna.properties[name]
    need(p.type=='STRING' and p.subtype=='NONE' and p.is_readonly is False
         and socket.is_property_readonly(name) is False
         and type(getattr(socket,name))is str and getattr(socket,name)=='',
         'Unsupported stock native string metadata or latent name: '+name)
    return {'type':'STRING','subtype':'NONE','readonly':False,'value':''}


def geometry_schema(socket):
    # Official node_socket.cc:961–969,1866–1883: geometry uses the
    # generated fallback-only enum; no value or attribute selector.
    need(field_ids(socket)=={'type'},'Unsupported stock geometry input fields')
    return enum_schema(socket,'type',('FALLBACK',),'FALLBACK')


def socket_storage(socket,expected,*,omit=(),raw_values=None):
    # Exact generated fields only, plus optional inherited name already
    # separately certified. Preserve all accessible values and reject latent
    # unknown raw keys, rather than silently projecting them out.
    keys=tuple(socket.keys())
    need(len(keys)==len(set(keys)) and set(keys)<=set(expected)|{'name'},
         'Unknown native stock socket storage key')
    if raw_values is not None:
        for k,v in raw_values.items():
            if k in keys:
                need(leaf.exact_typed(socket[k],v),'Native stock raw storage value/type mismatch: '+k)
    return raw_custom(socket,omit=omit)


def scalar_schema(socket,kind):
    p=socket.bl_rna.properties['value']
    need(p.type==kind and p.is_array is False and p.is_readonly is False
         and socket.is_property_readonly('value') is False,'Stock input is not a writable native scalar')
    need(socket.type=='VALUE' and type(socket.attribute_name)is str and socket.attribute_name=='',
         'Stock input is not constant Value with empty attribute name')
    need(kind in ('FLOAT','BOOLEAN'),'Unknown stock scalar kind')
    expected={'value','type','attribute_name'}|({'layer_name'} if kind=='BOOLEAN' else set())
    need(field_ids(socket)==expected,'Unsupported native stock dynamic socket fields')
    # Boolean alone has the additional official layer selector; no other
    # extra generated field is accepted. Its inactive value must be empty.
    enum_schema(socket,'type',('VALUE','ATTRIBUTE','LAYER')if kind=='BOOLEAN'else('VALUE','ATTRIBUTE'),'VALUE')
    empty_name_schema(socket,'attribute_name')
    if kind=='BOOLEAN':empty_name_schema(socket,'layer_name')
    row={'type':kind,'isArray':False,'readonly':False,'mode':'VALUE','attributeName':''}
    if kind=='FLOAT':
        need(p.subtype=='ANGLE' and p.unit=='ROTATION','Unknown stock Angle native unit/subtype')
        lo,hi,slo,shi=p.hard_min,p.hard_max,p.soft_min,p.soft_max
        maximum=struct.unpack('<f',struct.pack('<f',math.pi))[0]
        need(lo<=0<maximum<=hi and lo<=slo<shi<=hi,'Unsupported stock Angle RNA range')
        row.update(subtype=p.subtype,unit=p.unit,hardMinBits=canonical_f32(lo),hardMaxBits=canonical_f32(hi),
                   softMinBits=canonical_f32(slo),softMaxBits=canonical_f32(shi))
        actual=socket.value
        need(type(actual)is float and 0<=actual<=maximum and (actual!=0 or math.copysign(1.,actual)>0),
             'Unsupported current stock Angle Value')
        canonical_f32(actual)
    else:
        need(socket.value is False,'Stock Ignore Sharpness must remain Boolean false')
    return row


def raw_scalar(value):
    if value is None or type(value) in (int,bool,str):return value
    if type(value)is float:
        need(math.isfinite(value),'Unexpected nonfinite native modifier field')
        return value
    if type(value)is set:
        need(all(type(v)is str for v in value),'Unknown native enum flag field')
        return tuple(sorted(value))
    if type(value)in (tuple,list):return tuple(raw_scalar(v)for v in value)
    # Read only typed arrays; never use repr or serialize generic pointers.
    if type(value).__name__ in ('bpy_prop_array','IDPropertyArray'):
        return tuple(raw_scalar(v)for v in value)
    raise ValueError('Unknown native modifier scalar: '+type(value).__name__)


def raw_custom(rna,*,omit=()):
    # Real dynamic storage may expose system property groups as keys. Preserve
    # all accessible stored scalar bits and refuse unexpected nested data. No
    # IDProperty assignment or fallback to old modifier keys.
    keys=tuple(rna.keys())
    need(len(keys)<=64 and len(set(keys))==len(keys) and all(type(k)is str for k in keys),
         'Unsupported modifier storage key inventory')
    return {k:raw_scalar(rna[k])for k in keys if k not in omit}


def storage_shape(rna,*,omit=()):
    # PropertyGroup child keys are recursively captured separately via exact
    # RNA schema. Preserve only the remaining unexpected scalar keys.
    keys=tuple(rna.keys())
    need(len(keys)<=64 and len(set(keys))==len(keys) and all(type(k)is str for k in keys),
         'Unsupported dynamic stock key inventory')
    return {k:raw_scalar(rna[k])for k in keys if k not in omit}


def modifier_state(ob,mod,ids):
    group,parent,child=ids
    props=mod.properties
    ins=props.inputs
    ap,ip,geometry=ins.Input_1,ins.Socket_1,ins.Input_0
    schema={'angle':scalar_schema(ap,'FLOAT'),'ignore':scalar_schema(ip,'BOOLEAN')}
    expected='modifiers["Smooth by Angle"].properties.inputs.'
    need(ap.path_from_id('value')==expected+'Input_1.value'
         and ip.path_from_id('value')==expected+'Socket_1.value'
         and geometry.path_from_id('type')==expected+'Input_0.type'
         and leaf.exact_id(ap.id_data,ob) and leaf.exact_id(ip.id_data,ob) and leaf.exact_id(geometry.id_data,ob),
         'Stock typed property owner/path mismatch')
    top=top_properties_schema(ob,mod,props)
    need(field_ids(ins)=={'Input_0','Input_1','Socket_1'}
         and not field_ids(props.outputs) and not field_ids(props.panels),
         'Unknown stock input/output/panel property schema')
    fallback=geometry_schema(geometry)
    # Preserve all other accessible RNA fields, including persistent UID,
    # settings and toggles. Runtime timings/warnings are not archive fields.
    # Unknown pointer or nonempty collection fail closed rather than guessing.
    static={}
    skip={'rna_type','node_group','properties','node_warnings','execution_time'}
    for p in mod.bl_rna.properties:
        k=p.identifier
        if k in skip:continue
        v=getattr(mod,k)
        if p.type=='POINTER':
            need(v is None,'Unexpected modifier pointer: '+k)
            static[k]=(p.type,None)
        elif p.type=='COLLECTION':
            need(len(v)==0,'Unsupported modifier collection: '+k)
            static[k]=(p.type,())
        else:
            static[k]=(p.type,raw_scalar(v))
    # Protect group/archive identity and actual reachable owners. Generated
    # library namespace names are process-local, resolved stock path is not.
    skin={'modifier':static,'topProperties':top,
          'inputStorage':storage_shape(ins,omit=('Input_0','Input_1','Socket_1')),
          'geometryStorage':socket_storage(geometry,{'type'},raw_values={'type':0}),'outputStorage':socket_storage(props.outputs,set()),
          'panelStorage':socket_storage(props.panels,set()),
          'angleStorage':socket_storage(ap,{'value','type','attribute_name'},omit=('value',),
                    raw_values={'value':ap.value,'type':1,'attribute_name':''}),
          'angleStorageHasValue':'value'in ap.keys(),
          'ignoreStorage':socket_storage(ip,{'value','type','attribute_name','layer_name'},
                    raw_values={'value':False,'type':1,'attribute_name':'','layer_name':''}),'schema':schema,
          'socketSchemaPrivate':{'geometry':fallback,
              'angleMode':enum_schema(ap,'type',('VALUE','ATTRIBUTE'),'VALUE'),
              'angleAttribute':empty_name_schema(ap,'attribute_name'),
              'ignoreMode':enum_schema(ip,'type',('VALUE','ATTRIBUTE','LAYER'),'VALUE'),
              'ignoreAttribute':empty_name_schema(ip,'attribute_name'),
              'ignoreLayer':empty_name_schema(ip,'layer_name')},
          'inheritedNames':{k:inherited_name(v)for k,v in (('inputs',ins),
                             ('geometry',ins.Input_0),('angle',ap),('ignore',ip),
                             ('outputs',props.outputs),('panels',props.panels))},
          'anglePath':ap.path_from_id('value'),'ignorePath':ip.path_from_id('value'),
          'geometryPath':geometry.path_from_id('type')}
    live=tuple(x.as_pointer()for x in (mod,group,parent,child,ob,ob.data))
    need(len(set(live))==len(live) and all(type(p)is int and p>0 for p in live),'Native stock identity ambiguous')
    return schema,skin,live


def capture(bpy,ob,*,editable,selectable,limit,preview=False):
    path=leaf.stock_asset(bpy)
    c,w=leaf.helpers()
    core.require_stock_read_scope(bpy,ob,c,editable=editable,selectable=selectable,limit=limit,preview=preview)
    raw,ids=core.actual_stock(bpy,ob,path)
    state=core.capture_state(bpy,ob,c,w,limit,ids)
    schema,skin,live=modifier_state(ob,ob.modifiers[0],ids)
    evaluated,ev_obj=core.actual_evaluated(bpy,ob)
    need(core.same_capture(state,core.capture_state(bpy,ob,c,w,limit,ids))
         and leaf.exact_typed((schema,skin,live),modifier_state(ob,ob.modifiers[0],ids)),
         'Native stock evaluation altered protected source or properties')
    after_raw,after_ids=core.actual_stock(bpy,ob,path,raw['angleRadians'])
    need(leaf.exact_typed(raw,after_raw) and all(leaf.exact_id(a,b)for a,b in zip(ids,after_ids)),
         'Stock archive changed during read')
    stock=core.stock_meta(state,raw,evaluated)
    # Keep CORE21 full sourceDigest (including smooth rows), not its first-add
    # exceptional projection. Protected proof excludes ONLY Angle/evaluated.
    protected=digest({'source':state['sourceDigest'],'protected':state['protected'],
                      'stock':raw['stock'],'modifier':raw['modifier'],'input':skin})
    return {'state':state,'stock':stock,'inputSchema':schema,'skin':skin,'live':live,
            'protectedDigest':protected,'context':{'block':None,**state['context']},'ev':ev_obj}


def equal_protected(a,b):
    return (core.same_capture(a['state'],b['state']) and leaf.exact_typed(a['skin'],b['skin'])
            and leaf.exact_typed(a['live'],b['live']) and a['protectedDigest']==b['protectedDigest']
            and leaf.exact_typed(a['context'],b['context']) and leaf.exact_typed(a['inputSchema'],b['inputSchema']))


def build_plan(bpy,ob,name,data,*,editable,selectable,limit,preview=False):
    command,angle=core.command(name,data)
    need(ob is not None and ob.name==name,'Native stock Angle singleton identity differs')
    before=capture(bpy,ob,editable=editable,selectable=selectable,limit=limit,preview=preview)
    bits=leaf.angle_bits(angle)
    need(bits!=before['stock']['angleBits'],'Native stock Angle is an encoded no-op')
    plan={'kind':KIND,'object':name,**command,'angleRadians':angle,'angleBits':bits,
          'nativeVersion':list(bpy.app.version),'buildHash':bpy.app.build_hash.decode(),
          'stockBefore':before['stock'],'context':before['context'],'protectedDigest':before['protectedDigest'],
          'inputSchema':before['inputSchema']}
    need(set(plan)==PLAN_KEYS,'Native stock Angle plan schema mismatch')
    return plan,before


def preflight(bpy,ob,name,data,env,**kw):
    need(enabled(env),'Stock Angle draft disabled')
    return build_plan(bpy,ob,name,data,**kw)[0]


def readback(bpy,ob,env,**kw):
    try:
        need(enabled(env),'Stock Angle draft disabled')
        s=capture(bpy,ob,**kw)
        return {'block':None,'inputSchema':s['inputSchema'],'protectedDigest':s['protectedDigest']}
    except ERRORS as e:return {'block':str(e)[:4096] or 'Unsupported native stock Angle'}


def verify_change(bpy,ob,plan,before,**kw):
    after=capture(bpy,ob,**kw)
    need(equal_protected(before,after) and after['stock']['angleBits']==plan['angleBits'],
         'Native stock Angle protected state/actual value changed; rollback required')
    # All CORE21 raw metadata except Angle and derived evaluation identical.
    omit={'angleRadians','angleBits','evaluated'}
    need(typed_bytes({k:v for k,v in after['stock'].items()if k not in omit})==
         typed_bytes({k:v for k,v in before['stock'].items()if k not in omit}),
         'Unexpected stock identity or typed raw property delta')
    receipt={**plan,'stockAfter':after['stock'],'actualProtectedDigest':after['protectedDigest'],
             'inputSchemaAfter':after['inputSchema']}
    need(set(receipt)==RECEIPT_KEYS,'Native stock Angle receipt schema mismatch')
    return receipt,after


def commit_native(bpy,ob,name,data,env,**kw):
    need(enabled(env),'Stock Angle draft disabled')
    need(type(data)is dict and set(data)=={'command','expected'} and type(data['expected'])is dict,
         'Native stock Angle requires server-owned plan')
    plan,before=build_plan(bpy,ob,name,data['command'],**kw)
    need(same_wire(plan,data['expected']),'Native stock Angle plan expired; no write')
    # The native modifier panel uses this exact generated property and its
    # RNA callback tags owning Object ID_RECALC_GEOMETRY. No operator re-add,
    # forced manual tag, group default edit or generic IDProperty assignment.
    ob.modifiers[0].properties.inputs.Input_1.value=plan['angleRadians']
    bpy.context.view_layer.update()
    return verify_change(bpy,ob,plan,before,**kw)[0]
