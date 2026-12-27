"""Independent native packed Image Empty fixture; synthetic RGB PNGs only."""
from pathlib import Path
from mathutils import Matrix
import struct, zlib, sys
import bpy

def chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag+data)&0xffffffff)
def png(path, w,h,rgb):
    pixel=bytes(rgb)
    data=b''.join(b'\0'+pixel*w for _ in range(h))
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+
                     chunk(b'IDAT',zlib.compress(data))+chunk(b'IEND',b''))

args=sys.argv[sys.argv.index('--')+1:]
base,dest=map(lambda s:Path(s).resolve(),args)
bpy.ops.wm.open_mainfile(filepath=str(base))
items=[
 ('TopGuide',(-1.8,1.5,-.5),((1,0,0),(0,1,0),(0,0,1)),(41,31),(255,0,255)),
 ('FrontGuide',(0,-1.65,1.25),((1,0,0),(0,0,1),(0,-1,0)),(43,33),(0,255,255)),
 ('RightGuide',(1.75,.7,-1),((0,1,0),(0,0,1),(1,0,0)),(47,35),(255,255,0)),
]
for name,pos,axes,dimensions,rgb in items:
    path=dest.with_name(name+'.png')
    png(path,*dimensions,rgb)
    image=bpy.data.images.load(str(path));image.name=name+'Raster';image.pack()
    ob=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(ob)
    ob.empty_display_type='IMAGE';ob.data=image
    ob.location=pos;ob.rotation_euler=Matrix(axes).transposed().to_euler()
    ob.empty_display_size=1.6;ob.empty_image_offset=(-.5,-.5)
    ob.empty_image_depth='FRONT';ob.empty_image_side='DOUBLE_SIDED'
    ob.show_empty_image_perspective=True;ob.show_empty_image_orthographic=True
    ob.show_empty_image_only_axis_aligned=False;ob.use_empty_image_alpha=False
    ob.hide_select=False
    path.unlink()
for ob in bpy.context.scene.objects:
    ob.select_set(ob.name=='LeftBox')
bpy.context.view_layer.objects.active=bpy.data.objects['LeftBox']
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
