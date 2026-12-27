import bpy, json, sys, os
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parent

def make(source):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat=bpy.data.materials.new('Slide Material');mat.diffuse_color=(.2,.4,.8,1)
    me=bpy.data.meshes.new('SlideQuad')
    me.from_pydata([(-2,-1,0),(2,-1,0),(2,1,0),(-2,1,0)],[],[(0,1,2,3)])
    me.materials.append(mat)
    uv=me.uv_layers.new(name='UVMap')
    for loop,co in zip(uv.data,[(0,0),(1,0),(1,1),(0,1)]):loop.uv=co
    attr=me.attributes.new('authored_weight','FLOAT','POINT')
    for i,v in enumerate(attr.data):v.value=i*.25
    obj=bpy.data.objects.new('Slide Quad',me);bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj;obj.select_set(True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)

def sig(obj):
    me=obj.data;me.calc_loop_triangles()
    return {'v':[list(v.co) for v in me.vertices], 'e':[list(e.vertices) for e in me.edges],
      'f':[list(p.vertices) for p in me.polygons], 'uv':[list(x.uv) for x in me.uv_layers[0].data],
      'attr':[x.value for x in me.attributes['authored_weight'].data],
      'count':[len(me.vertices),len(me.edges),len(me.polygons)]}

def inspect(path):
    bpy.ops.wm.open_mainfile(filepath=str(path));obj=bpy.data.objects['Slide Quad'];print('MESH85_STATE '+json.dumps(sig(obj)))

def apply(source,out):
    bpy.ops.wm.open_mainfile(filepath=str(source)); obj=bpy.data.objects['Slide Quad']
    # Resolve project module by its absolute path, independent of cwd.
    import importlib.util
    modpath=ROOT.parents[2]/'server/modules/mesh-85/native_edge_slide.py'
    spec=importlib.util.spec_from_file_location('mesh85',modpath);mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    before=sig(obj); reason=mod.edge_slide_block(obj,{'mode':'e','ids':[0],'factor':.25},editable=lambda _:True,selectable=True)
    assert reason is None,reason
    receipt=mod.apply_edge_slide(obj,{'mode':'e','ids':[0],'factor':.25},editable=lambda _:True,selectable=True)
    print('RECEIPT',receipt)
    assert receipt['edge']==0 and set(receipt['vertices'])=={0,3}
    after=sig(obj)
    assert after['e']==before['e'] and after['f']==before['f'] and after['uv']==before['uv'] and after['attr']==before['attr']
    moved=set(receipt['vertices'])
    assert moved=={0,3} and all(abs(after['v'][i][0]+1.0)<1e-7 for i in moved)
    assert all(abs(after['v'][i][1]-before['v'][i][1])<1e-7 for i in moved)
    bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
    print('MESH85_APPLY_PASS '+json.dumps(receipt))

def guards(source):
    import importlib.util
    modpath=ROOT.parents[2]/'server/modules/mesh-85/native_edge_slide.py';spec=importlib.util.spec_from_file_location('mesh85',modpath);mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    bpy.ops.wm.open_mainfile(filepath=str(source));obj=bpy.data.objects['Slide Quad']
    checks=[]
    for data in ({'mode':'v','ids':[0],'factor':.25},{'mode':'e','ids':[0,1],'factor':.25},{'mode':'e','ids':[0],'factor':0},{'mode':'e','ids':[0],'factor':1},{'mode':'e','ids':[0],'factor':float('nan')},{'mode':'e','ids':[99],'factor':.25}):
      checks.append(mod.edge_slide_block(obj,data,editable=lambda _:True,selectable=True))
    obj.hide_select=True;checks.append(mod.edge_slide_block(obj,{'mode':'e','ids':[0],'factor':.25},editable=lambda _:True,selectable=True));obj.hide_select=False
    obj.data.has_custom_normals if False else None
    assert all(isinstance(x,str) for x in checks),checks
    print('MESH85_GUARDS_PASS '+json.dumps(checks,ensure_ascii=False))

args=sys.argv[sys.argv.index('--')+1:]
if args[0]=='create':make(Path(args[1]))
elif args[0]=='inspect':inspect(Path(args[1]))
elif args[0]=='apply':apply(Path(args[1]),Path(args[2]))
elif args[0]=='guards':guards(Path(args[1]))
