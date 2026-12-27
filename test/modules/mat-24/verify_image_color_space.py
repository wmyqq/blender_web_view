import bpy,sys,json,pathlib,hashlib
from importlib.util import spec_from_file_location,module_from_spec
root=pathlib.Path(__file__).resolve().parents[3]
spec=spec_from_file_location('mat24_test',root/'server/modules/mat-24/image_color_space.py')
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
   tuple((i.name,i.users,i.colorspace_settings.name,i.use_fake_user,hashlib.sha256(bytes(i.packed_file.data)).hexdigest() if i.packed_file else None) for i in bpy.data.images),
   tuple((o.name,tuple(tuple(v.co) for v in o.data.vertices),tuple(tuple(p.vertices) for p in o.data.polygons),
     tuple((u.name,u.active_render,tuple(tuple(v.vector) for v in u.uv)) for u in o.data.uv_layers)) for o in bpy.context.scene.objects if o.type=='MESH'))
shared=mod.inspect_image_color_space(ob)
assert not shared['editable'] and shared['imageUsers']>=2 and shared['colorSpace']=='sRGB',shared
checks=0
def reject(msg,d):
 global checks
 before=signature()
 try:mod.set_image_color_space(ob,d)
 except (ValueError,RuntimeError):pass
 else:raise AssertionError('accepted '+msg)
 assert signature()==before,msg
 checks+=1
def command(info,new):
  d={k:info[k] for k in ('index','fromCount','material','nodeName','imageName','asset')}
  return {**d,'fromColorSpace':info['colorSpace'],'colorSpace':new}
# Keep an independent packed image of the same bytes for another material.
source=t.image
other_copy=source.copy();ctx.image=other_copy
assert source.users==1 and ctx.image!=source and bpy.data.user_map(subset={source})[source]=={mat}
info=mod.inspect_image_color_space(ob);assert info['editable'] and info['imageUsers']==1,info
data=command(info,'Non-Color');before=signature()
ctx.image=source;reject('shared image',data);ctx.image=other_copy
for k,v in [('index',True),('fromCount',99),('nodeName','wrong'),('asset','0'*64),('imageName','wrong'),('fromColorSpace','Non-Color'),('colorSpace','Linear Rec.709'),('colorSpace','sRGB')]:reject(k,{**data,k:v})
reject('extra field',{**data,'unsafe':'x'})
receipt=mod.set_image_color_space(ob,data);assert receipt=={**info,'colorSpace':'Non-Color'}
assert source.colorspace_settings.name=='Non-Color' and ctx.image.colorspace_settings.name=='sRGB';assert source.users==1 and other_copy.users==1
reject('stale',data)
mod.set_image_color_space(ob,command(receipt,'sRGB'))
assert signature()==before,'native color inverse'
source.colorspace_settings.name='Linear Rec.709';read=mod.inspect_image_color_space(ob);assert not read['editable'] and read['colorSpace']=='Linear Rec.709';reject('unsupported current',data);source.colorspace_settings.name='sRGB'
source.use_fake_user=True;assert not mod.inspect_image_color_space(ob)['editable'];reject('fake user',data);source.use_fake_user=False
# Additional direct users of same image, even unlinked nodes, disqualify the data-level write.
node=mat.node_tree.nodes.new('ShaderNodeTexImage');node.image=source;assert not mod.inspect_image_color_space(ob)['editable'];reject('additional node shares image',data);mat.node_tree.nodes.remove(node)
# External image: never read its path or decode/convert it through this operation.
import tempfile
with tempfile.TemporaryDirectory() as q:
 path=pathlib.Path(q)/'external.png';path.write_bytes(bytes(source.packed_file.data))
 ext=bpy.data.images.load(str(path),check_existing=False);t.image=ext
 assert not mod.inspect_image_color_space(ob)['editable'];reject('unpacked external',data)
 t.image=source;bpy.data.images.remove(ext)
other=bpy.data.objects['Context Patch'];old=other.data.materials[0];other.data.materials[0]=mat
assert not mod.inspect_image_color_space(ob)['editable'];reject('shared material',data);other.data.materials[0]=old
shader=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
l=mat.node_tree.links.new(t.outputs['Alpha'],shader.inputs['Alpha']);assert not mod.inspect_image_color_space(ob)['editable'];reject('extra consumer',data);mat.node_tree.links.remove(l)
assert mod.inspect_image_color_space(ob)==info
print('MAT24_NATIVE_PASS '+json.dumps({'runtime':bpy.app.version_string,'refusals':checks,'imageExclusive':True,'otherImageUnchanged':True,'inverseExact':True,'receipt':receipt}))
