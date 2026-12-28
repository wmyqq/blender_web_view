import bpy,sys,json,pathlib,hashlib
from importlib.util import spec_from_file_location,module_from_spec
root=pathlib.Path(__file__).resolve().parents[3]
spec=spec_from_file_location('mat23_test',root/'server/modules/mat-23/image_extension.py')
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
   for i,v in zip(p.loop_indices,((-1,-1),(2,-1),(2,2),(-1,2))):u.data[i].uv=v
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
info=mod.inspect_image_extension(ob);assert info['editable'],info;assert info['extension']=='REPEAT'
def command(info,new):
  d={k:info[k] for k in ('index','fromCount','material','nodeName','imageName','asset')}
  return {**d,'fromExtension':info['extension'],'extension':new}
data=command(info,'EXTEND')
before=signature()
checks=0
def reject(msg,d):
 global checks
 prior=signature()
 try:mod.set_image_extension(ob,d)
 except (ValueError,RuntimeError):pass
 else:raise AssertionError('accepted '+msg)
 assert signature()==prior,msg
 checks+=1
for k,v in [('index',True),('fromCount',99),('nodeName','wrong'),('asset','0'*64),('imageName','wrong'),('fromExtension','MIRROR'),('extension','CLIP'),('extension','REPEAT')]:reject(k,{**data,k:v})
reject('extra field',{**data,'unsafe':'x'})
for interpolation in ('Closest','Linear'):
 t.interpolation=interpolation
 prior=signature()
 start=mod.inspect_image_extension(ob)
 assert start['editable'] and start['interpolation']==interpolation
 for new in ('EXTEND','MIRROR','REPEAT'):
  current=mod.inspect_image_extension(ob);receipt=mod.set_image_extension(ob,command(current,new))
  assert receipt=={**current,'extension':new};assert ctx.extension=='REPEAT' and t.interpolation==interpolation
  reject('stale '+new,command(current,new))
 assert signature()==prior
t.interpolation='Closest';assert signature()==before
t.extension='CLIP';read=mod.inspect_image_extension(ob);assert not read['editable'] and read['extension']=='CLIP';reject('unsupported current mode',data);t.extension='REPEAT'
other=bpy.data.objects['Context Patch'];old=other.data.materials[0];other.data.materials[0]=mat
assert not mod.inspect_image_extension(ob)['editable'];reject('shared material',data);other.data.materials[0]=old
shader=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
l=mat.node_tree.links.new(t.outputs['Alpha'],shader.inputs['Alpha']);assert not mod.inspect_image_extension(ob)['editable'];reject('extra consumer',data);mat.node_tree.links.remove(l)
assert mod.inspect_image_extension(ob)==info
print('MAT23_NATIVE_PASS '+json.dumps({'runtime':bpy.app.version_string,'refusals':checks,'sharedImageReadOnly':True,'twoInterpolationsThreeModesExact':True,'receipt':receipt}))
