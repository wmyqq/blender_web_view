"""Synthetic MAT16 Knife HTTP fixture; no project files."""
import math
import sys
import bpy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import knife_uv53_fixture as compat
bpy.ops.wm.read_factory_settings(use_empty=True)
a=bpy.data.materials.new('01 Lapis');a.diffuse_color=(.08,.25,.7,1)
b=bpy.data.materials.new('02 Amber');b.diffuse_color=(.72,.33,.08,1)
coords=((0,0,0),(2,0,0),(2,2,0),(0,2,0),(4,0,0),(4,2,0))
faces=((0,1,2,3),(1,4,5,2))


def new_obj(name, factor=0, data=None):
    if data is None:
        data=bpy.data.meshes.new(name)
        data.from_pydata(coords,(),faces)
        data.materials.append(a);data.materials.append(b)
        for i,p in enumerate(data.polygons):p.material_index=i
    o=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(o)
    o.location.y=4*factor
    return o


source=new_obj('Knife · 主体')
source.data.polygons[0].use_smooth=True
source.data.uv_layers.new(name='SeamUV')
source.data.uv_layers.new(name='DetailUV')
source.data.uv_layers.active_index=1
source.data.uv_layers[0].active_render=True
for j,name in enumerate(tuple(l.name for l in source.data.uv_layers)):
    layer=source.data.uv_layers[name]
    if compat.IS_53:compat.pin(source.data,name)
    for f in source.data.polygons:
        off=2*j+5*f.index
        for i in f.loop_indices:
            x,y,_=source.data.vertices[source.data.loops[i].vertex_index].co
            value=(.23*x+.13*y+off,.41*y-.16*x-off)
            pinned=source.data.loops[i].vertex_index in {0,2}
            if compat.IS_53:
                source.data.attributes[name].data[i].vector=value
                source.data.attributes['.pn.'+name].data[i].value=pinned
            else:
                layer.uv[i].vector=value
                layer.pin[i].value=pinned
if compat.IS_53:compat.shared(source.data,'empty')
t=source.data.attributes.new('shape_id','INT','FACE')
for i,v in enumerate(t.data):v.value=234+i
corner=source.data.color_attributes.new(name='Corner byte RGBA',type='BYTE_COLOR',domain='CORNER')
point=source.data.color_attributes.new(name='Point float RGBA',type='FLOAT_COLOR',domain='POINT')
for f in source.data.polygons:
    for j in f.loop_indices:corner.data[j].color_srgb=(.11+.46*f.index,.22,.41,.79)
for i,v in enumerate(source.data.vertices):
    x,y,_=v.co
    point.data[i].color=(.1+x*.1,.09+y*.17,.27,.66)
source.data.color_attributes.active_color=corner
source.data.color_attributes.render_color_index=next(i for i,value in enumerate(source.data.color_attributes)
    if value.name==point.name)
source.data.color_attributes.default_color_name=point.name
# Older face selection layer is removed by the write. RNA generic active
# index shifts, so the new archive must explicitly retain the active name.
source.data.polygons[0].select=True
focus=source.data.attributes.new('generic focus EDGE bool','BOOLEAN','EDGE')
source.data.attributes.active=focus
assert source.data.attributes.active.name=='generic focus EDGE bool'
seam=next(e for e in source.data.edges if set(e.vertices)=={1,2})
seam.use_seam=True
seam.use_edge_sharp=True
neighbor=new_obj('Knife · 邻面隐藏',1)
neighbor.data.polygons[1].hide=True
warped=new_obj('Knife · 翘面',2);warped.data.vertices[2].co.z=.1
with_mod=new_obj('Knife · 已启用镜像',3);with_mod.modifiers.new('Mirror','MIRROR')
neg=new_obj('Knife · 负变换',4);neg.scale.x=-1
with_shape=new_obj('Knife · 形态键',5);with_shape.shape_key_add(name='Basis')
hidden=new_obj('Knife · 对象隐藏',6);hidden.hide_set(True)
linked1=new_obj('Knife · 共享甲',7); linked2=new_obj('Knife · 共享乙',8,linked1.data)
ne_hidden=new_obj('Knife · 邻面边隐藏',9)
next(e for e in ne_hidden.data.edges if set(e.vertices)=={1,4}).hide=True
nv_hidden=new_obj('Knife · 邻面点隐藏',10)
nv_hidden.data.vertices[4].hide=True
locked=bpy.data.collections.new('Unselectable Knife collection')
bpy.context.scene.collection.children.link(locked)
lc=new_obj('Knife · 集合锁定',11)
bpy.context.collection.objects.unlink(lc)
locked.objects.link(lc)
locked.hide_select=True
for j,value in enumerate((40000,65536,-1)):
    invalid=new_obj(f'Knife · 材质索引 {value}',12+j)
    invalid.data.attributes['material_index'].data[1].value=value
# Known loss witness when native BMesh is allowed to split: smooth fan
# decoding can rotate an existing authored corner by ~32 degrees even with
# the custom normals flag intact. The production guard must block it.
mixed=bpy.data.meshes.new('Knife · 混合角法线回归夹具')
mixed.from_pydata(((0,0,0),(2,0,0),(2,2,0),(0,2,0),(3,0,.39),(3,2,.39),
                   (8,0,0),(9,0,0),(9,1,0),(8,1,0)),(),((0,1,2,3),(1,4,5,2),(6,7,8,9)))
normal_obj=new_obj('Knife · 自定义角法线',16,mixed)
for p in mixed.polygons:p.use_smooth=p.index!=2
mixed.edges[-1].use_edge_sharp=True
directions=[]
for j,l in enumerate(mixed.loops):
    x=.33*math.sin(22*.43+j*.73)
    y=.42*math.cos(22*.37+j*.59)
    directions.append((x,y,math.sqrt(1-x*x-y*y)))
mixed.normals_split_custom_set(directions)
assert mixed.has_custom_normals
if compat.IS_53:compat.clone_variants(source,'Knife53 · ')
print("MESH21_VERSION "+'.'.join(map(str,bpy.app.version)))
bpy.context.view_layer.objects.active=source
source.select_set(True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1],compress=True)
