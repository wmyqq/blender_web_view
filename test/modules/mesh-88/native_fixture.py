import bpy,sys,json
from pathlib import Path
ROOT=Path(__file__).resolve().parent

def make(src):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=3,y_subdivisions=3,size=4)
    o=bpy.context.object;o.name='Offset Grid';me=o.data
    mat=bpy.data.materials.new('OffsetMat');mat.diffuse_color=(.3,.6,.9,1);me.materials.append(mat)
    uv=me.uv_layers.new(name='UVMap')
    for i,l in enumerate(uv.data): l.uv=(i%4/3,i//4/3)
    attr=me.attributes.new('weight','FLOAT','POINT')
    for i,x in enumerate(attr.data): x.value=i+.5
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(src),compress=True)

def sig(o):
    me=o.data
    return {'c':[len(me.vertices),len(me.edges),len(me.polygons),len(me.loops)],
      'e':[list(x.vertices) for x in me.edges], 'f':[list(x.vertices) for x in me.polygons],
      'uv':[list(x.uv) for x in me.uv_layers['UVMap'].data],
      'a':[x.value for x in me.attributes['weight'].data]}

def module():
    import importlib.util
    p=ROOT.parents[2]/'server/modules/mesh-88/native_offset_edge_loops.py'
    spec=importlib.util.spec_from_file_location('mesh88',p);mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    return mod

def inspect(path):
    bpy.ops.wm.open_mainfile(filepath=str(path));print('MESH88_STATE '+json.dumps(sig(bpy.data.objects['Offset Grid'])))

def apply(src,out):
    bpy.ops.wm.open_mainfile(filepath=str(src));o=bpy.data.objects['Offset Grid'];mod=module()
    before=sig(o)
    receipt=mod.apply_offset_edge_loops(o,{'mode':'e','ids':[4],'capEndpoint':True},editable=lambda _:True,selectable=True)
    after=sig(o)
    assert receipt['before']==before['c'] and receipt['after']==after['c']
    assert after['c']==[20,31,12,48] and len(after['uv'])==48 and len(after['a'])==20
    bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
    print('MESH88_APPLY_PASS '+json.dumps(receipt))

def guards(src):
    bpy.ops.wm.open_mainfile(filepath=str(src));o=bpy.data.objects['Offset Grid'];mod=module();bad=[]
    for data in ({'mode':'v','ids':[4],'capEndpoint':True},{'mode':'e','ids':[4],'capEndpoint':1},{'mode':'e','ids':[999],'capEndpoint':True}):
        try: mod.apply_offset_edge_loops(o,data,editable=lambda _:True);bad.append(None)
        except Exception as exc: bad.append(str(exc))
    assert all(isinstance(x,str) for x in bad)
    print('MESH88_GUARDS_PASS '+json.dumps(bad,ensure_ascii=False))

args=sys.argv[sys.argv.index('--')+1:]
if args[0]=='create':make(Path(args[1]))
elif args[0]=='inspect':inspect(Path(args[1]))
elif args[0]=='apply':apply(Path(args[1]),Path(args[2]))
elif args[0]=='guards':guards(Path(args[1]))
