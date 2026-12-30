import bpy,sys,json,pathlib,hashlib
from importlib.util import spec_from_file_location,module_from_spec
root=pathlib.Path(__file__).resolve().parents[3]
spec=spec_from_file_location('mat22_test',root/'server/modules/mat-22/image_interpolation.py')
mod=module_from_spec(spec);spec.loader.exec_module(mod)
if 'MatSurface' not in bpy.data.objects:
 import tempfile,struct,zlib
 bpy.ops.wm.read_factory_settings(use_empty=True)
 def chunk(t,data):return struct.pack('>I',len(data))+t+data+struct.pack('>I',zlib.crc32(t+data)&0xffffffff)
 raw=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',2,2,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(bytes([0,255,10,20,255,20,220,50,255,0,20,10,230,255,220,220,20,255])))+chunk(b'IEND',b'')
 with tempfile.TemporaryDirectory() as q:
  file=pathlib.Path(q)/'test.png';file.write_bytes(raw)
  image=bpy.data.images.load(str(file),check_existing=False);image.pack()
 def make(name,material,x):
  m=bpy.data.meshes.new(name);m.from_pydata([(x-1,0,-1),(x+1,0,-1),(x+1,0,1),(x-1,0,1)],[],[(0,1,2,3)]);m.update()
  u=m.uv_layers.new(name='UVMap')
  for p in m.polygons:
   for i,v in zip(p.loop_indices,((0,0),(1,0),(1,1),(0,1))):u.data[i].uv=v
  o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o)
  mat=bpy.data.materials.new(material);mat.use_nodes=True;m.materials.append(mat)
  t=mat.node_tree.nodes.new('ShaderNodeTexImage');t.image=image;t.interpolation='Closest'
  mat.node_tree.links.new(t.outputs['Color'],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
  return o
 a=make('MatSurface','OpaqueTarget',0);make('Context Patch','Context Texture',3)
 a.select_set(True);bpy.context.view_layer.objects.active=a
ob=bpy.data.objects['MatSurface'];mat=bpy.data.materials['OpaqueTarget']
t=next(n for n in mat.node_tree.nodes if n.type=='TEX_IMAGE')
ctx=next(n for n in bpy.data.materials['Context Texture'].node_tree.nodes if n.type=='TEX_IMAGE')
assert t.image==ctx.image and t.image.users>=2
def signature():
 return (tuple((n.name,mod._mat21._node_signature(n)) for m in bpy.data.materials if m.use_nodes for n in m.node_tree.nodes),
   tuple((m.name,tuple(mod._mat21._link_signature(l) for l in m.node_tree.links)) for m in bpy.data.materials if m.use_nodes),
   tuple((i.name,i.users,hashlib.sha256(bytes(i.packed_file.data)).hexdigest() if i.packed_file else None) for i in bpy.data.images),
   tuple((o.name,tuple(tuple(v.co) for v in o.data.vertices),tuple(tuple(p.vertices) for p in o.data.polygons),
     tuple((u.name,u.active_render,tuple(tuple(v.vector) for v in u.uv)) for u in o.data.uv_layers)) for o in bpy.context.scene.objects if o.type=='MESH'))
info=mod.inspect_image_interpolation(ob);assert info['editable'],info;assert info['interpolation']=='Closest'
data={k:info[k] for k in ('index','fromCount','material','nodeName','imageName','asset')}
data.update(fromInterpolation='Closest',interpolation='Linear')
before=signature()
def reject(msg,d):
 prior=signature()
 try:mod.set_image_interpolation(ob,d)
 except (ValueError,RuntimeError):pass
 else:raise AssertionError('accepted '+msg)
 assert signature()==prior,msg
for k,v in [('index',True),('fromCount',99),('nodeName','wrong'),('asset','0'*64),('imageName','wrong'),('fromInterpolation','Linear'),('interpolation','Cubic'),('interpolation','Closest')]:reject(k,{**data,k:v})
reject('extra field',{**data,'unsafe':'x'})
receipt=mod.set_image_interpolation(ob,data);assert receipt=={**info,'interpolation':'Linear'};assert ctx.interpolation=='Closest'
reject('stale',data)
back={**data,'fromInterpolation':'Linear','interpolation':'Closest'};mod.set_image_interpolation(ob,back)
assert signature()==before,'native inverse restoration'
# Unsupported native sampler still read-only with original real value.
t.interpolation='Cubic';read=mod.inspect_image_interpolation(ob);assert not read['editable'] and read['interpolation']=='Cubic';reject('unsupported current mode',data);t.interpolation='Closest'
# Shared material and node output consumer are rejected; shared Image IDs are not.
other=bpy.data.objects['Context Patch'];old=other.data.materials[0];other.data.materials[0]=mat
assert not mod.inspect_image_interpolation(ob)['editable'];reject('shared material',data);other.data.materials[0]=old
shader=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
l=mat.node_tree.links.new(t.outputs['Alpha'],shader.inputs['Alpha']);assert not mod.inspect_image_interpolation(ob)['editable'];reject('extra consumer',data);mat.node_tree.links.remove(l)
assert mod.inspect_image_interpolation(ob)==info
print('MAT22_NATIVE_PASS '+json.dumps({'runtime':bpy.app.version_string,'refusals':13,'sharedImageReadOnly':True,'inversionExact':True,'receipt':receipt}))
