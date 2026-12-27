"""Native fixture for the standalone MESH82 adapter; each action is a process."""
import json
from pathlib import Path
import struct
import sys

import bpy

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[3] / 'server' / 'modules' / 'mesh-82'))
from vertex_crease import apply_vertex_crease

def edit_allowed(o):
    return (o.library is None and o.data.library is None and o.data.users == 1
            and not o.data.shape_keys and not o.override_library
            and not o.data.override_library)

def write(o, ids, value, mode='v', **kwargs):
    return apply_vertex_crease(o, {'mode': mode, 'ids': ids, 'value': value},
        editable=edit_allowed, selectable=o in bpy.context.selectable_objects, **kwargs)

def create(name):
    bpy.ops.mesh.primitive_cube_add()
    ob = bpy.context.object
    ob.name = name
    return ob

def signature(ob):
    m = ob.data
    crease = m.attributes.get('crease_vert')
    return dict(
        geometry=[[[list(v.co),v.select,v.hide] for v in m.vertices],
                  [[list(e.vertices),e.select,e.hide,e.use_seam,e.use_edge_sharp] for e in m.edges],
                  [[list(p.vertices),p.select,p.hide,p.material_index] for p in m.polygons]],
        uv=[(layer.name, [list(x.uv) for x in layer.data], layer.active_render) for layer in m.uv_layers],
        uvActive=m.uv_layers.active.name if m.uv_layers.active else None,
        attrActive=m.attributes.active.name if m.attributes.active else None,
        attributes=[(x.name,x.domain,x.data_type) for x in m.attributes if x.name!='crease_vert'],
        color=[list(x.color) for x in m.color_attributes['Tint'].data] if 'Tint' in m.color_attributes else [],
        edgeCrease=[x.value for x in m.attributes['crease_edge'].data] if 'crease_edge' in m.attributes else [],
        crease=[crease.domain,crease.data_type,[x.value for x in crease.data]] if crease and crease.domain=='POINT' and crease.data_type=='FLOAT' else ([crease.domain,crease.data_type] if crease else None),
        groups=[[v.index,[(g.group,g.weight) for g in v.groups]] for v in m.vertices],
        mods=[(x.name,x.type) for x in ob.modifiers],
        matrix=[list(r) for r in ob.matrix_world],
        materials=[mat.name for mat in m.materials],
    )

def evaluated_positions(ob):
    bpy.context.view_layer.update()
    evaluated = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return [tuple(v.co) for v in evaluated.data.vertices]

def fixture(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    o = create('Target')
    m = o.data
    uv = m.uv_layers.new(name='ExtraUV', do_init=False)
    for i, x in enumerate(uv.data):
        x.uv = (i/100, 1-i/100)
    c = m.color_attributes.new(name='Tint', type='FLOAT_COLOR', domain='POINT')
    for i, x in enumerate(c.data):
        x.color = (i/12,.75,.25,1)
    edge_crease = m.attributes.new('crease_edge','FLOAT','EDGE')
    edge_crease.data[0].value = .625
    m.edges[0].use_seam = True
    m.edges[1].use_edge_sharp = True
    g = o.vertex_groups.new(name='Region')
    g.add([2,6], .7, 'REPLACE')
    mat = bpy.data.materials.new('Original Material')
    m.materials.append(mat)
    m.attributes.active_index = next(i for i, a in enumerate(m.attributes) if a.name=='Tint')
    mod = o.modifiers.new('Native Subdivision','SUBSURF')
    mod.levels = 1
    o.location = (3,4,5)
    for el in (*m.vertices,*m.edges,*m.polygons):
        el.select=False
    m.vertices[3].select=True
    m.vertices[6].hide=True
    bad = create('Wrong domain')
    bad.data.attributes.new('crease_vert','FLOAT','EDGE')
    shared = create('Shared')
    linked = bpy.data.objects.new('Another User',shared.data)
    bpy.context.scene.collection.objects.link(linked)
    absent = create('Absent')
    disabled = create('Disabled')
    disabled.hide_select=True
    seeded = create('Seeded')
    seed = seeded.data.attributes.new('crease_vert','FLOAT','POINT')
    seed.data[1].value=.125
    seed.data[7].value=.625
    wrong_type = create('Wrong type')
    wrong_type.data.attributes.new('crease_vert','INT','POINT')
    keyed = create('Shape key')
    keyed.shape_key_add(name='Basis')
    keyed.shape_key_add(name='Smile')
    hidden = create('Hidden object')
    hidden.hide_set(True)
    invalid = create('Invalid weight')
    invalid.data.attributes.new('crease_vert','FLOAT','POINT').data[2].value=1.5
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)

def reject(o, ids, value, reason, **kwargs):
    before = signature(o)
    try:
        write(o,ids,value,**kwargs)
    except ValueError as exc:
        assert reason in str(exc),(reason,str(exc))
    else:
        raise AssertionError('unexpected success: '+reason)
    assert signature(o)==before,reason

def exercise(out):
    o = bpy.data.objects['Target']
    assert signature(o)['crease'] is None
    for v in [True,None,'0.1',-0.1,1.1,float('nan'),float('inf'),10**10000]:
        reject(o,[0],v,'0 到 1')
    for ids in [[],[0,0],[True],[0.0],[-1],[8],[0]*2001]:
        reject(o,ids,.2,'选择已失效')
    reject(o,[2],0,'没有变化')
    reject(o,[0,6],.2,'隐藏顶点')
    reject(o,[0],.2,'顶点选择模式',mode='e')
    reject(o,[0],.2,'网格超过',limit=2)
    reject(bpy.data.objects['Wrong domain'],[0],.2,'属性类型')
    reject(bpy.data.objects['Wrong type'],[0],.2,'属性类型')
    reject(bpy.data.objects['Hidden object'],[0],.2,'不可编辑')
    reject(bpy.data.objects['Shape key'],[0],.2,'不可编辑')
    reject(bpy.data.objects['Shared'],[0],.2,'不可编辑')
    reject(bpy.data.objects['Disabled'],[0],.2,'不可编辑')
    reject(bpy.data.objects['Invalid weight'],[0],.2,'无效权重')
    absent = bpy.data.objects['Absent']
    reject(absent,[3],0,'没有变化')
    before = signature(o)
    original_evaluated = evaluated_positions(o)
    # Unsorted selection, value deliberately not quantized to overlay's 1/15.
    value=.317319
    assert write(o,[5,2],value)==[5,2]
    after=signature(o)
    changed_evaluated = evaluated_positions(o)
    assert len(changed_evaluated)==len(original_evaluated)
    assert changed_evaluated!=original_evaluated,'native Subsurf ignored crease_vert'
    expected=struct.unpack('f',struct.pack('f',value))[0]
    assert after['crease']==['POINT','FLOAT',[0,0,expected,0,0,expected,0,0]]
    assert {k:v for k,v in before.items() if k!='crease'}=={k:v for k,v in after.items() if k!='crease'}
    reject(o,[5,2],value,'没有变化')
    # Native precision-normalized values are no-ops, not needless revisions.
    reject(o,[5,2],expected+1e-12,'没有变化')
    assert write(o,[2],0)==[2]
    assert signature(o)['crease'][2]==[0,0,0,0,0,expected,0,0]
    seeded = bpy.data.objects['Seeded']
    assert write(seeded,[1],.91234)==[1]
    assert signature(seeded)['crease'][2][7]==.625
    assert write(seeded,[1,7],0)==[1,7]
    assert signature(seeded)['crease']==['POINT','FLOAT',[0]*8]
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
    print('MESH82_EXERCISE_PASS',bpy.app.version_string)

def inspect():
    print('MESH82_STATE '+json.dumps({name:signature(bpy.data.objects[name]) for name in [
        'Target','Wrong domain','Wrong type','Shape key','Hidden object',
        'Shared','Another User','Absent','Disabled','Seeded']}))

action,*args=sys.argv[sys.argv.index('--')+1:]
if action=='create':
    fixture(*args)
elif action=='apply':
    exercise(*args)
elif action=='inspect':
    inspect()
else:
    raise AssertionError(action)
