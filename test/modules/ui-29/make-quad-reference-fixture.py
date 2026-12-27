"""Synthetic PNG guides, packed into a real Blender scene. No external assets."""
import bpy,sys,math,struct,zlib,binascii,json,hashlib
from pathlib import Path
from mathutils import Matrix
dst=Path(sys.argv[-1]).resolve()
dst.parent.mkdir(parents=True,exist_ok=True)
def png(path,colors):
    def chunk(kind,data):
        return struct.pack('>I',len(data))+kind+data+struct.pack('>I',binascii.crc32(kind+data)&0xffffffff)
    rows=[]
    for y in range(128):
        row=bytearray([0])
        for x in range(128):
            c=colors[0] if 8<=x<39 and 8<=y<42 else colors[1] if 89<=x<120 and 86<=y<120 else (0,0,0,0)
            row.extend(c)
        rows.append(bytes(row))
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',128,128,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(rows),9))+chunk(b'IEND',b''))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add(size=2)
cube=bpy.context.object
cube.name='QuadAsymmetric';cube.data.transform(Matrix.Diagonal((.65,1.3,1.95,1)))
guides=[
    ('Front',0,True,False,((255,32,48,255),(230,46,233,255))),
    ('Right',math.pi/2,False,True,((32,255,48,255),(32,229,255,255))),
    ('Back',math.pi,False,True,((48,80,255,255),(255,238,32,255))),
]
for n,z,persp,aligned,colors in guides:
    p=dst.parent/(n+'.png');png(p,colors)
    im=bpy.data.images.load(str(p),check_existing=False);im.pack()
    ob=bpy.data.objects.new('Guide '+n,None);bpy.context.scene.collection.objects.link(ob)
    ob.empty_display_type='IMAGE';ob.data=im;ob.empty_display_size=5
    ob.empty_image_depth='FRONT';ob.empty_image_side='FRONT'
    ob.show_empty_image_perspective=persp;ob.show_empty_image_orthographic=True
    ob.show_empty_image_only_axis_aligned=aligned
    ob.rotation_euler=(math.pi/2,0,z);ob.location=(0,0,0)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=7.0
            area.spaces.active.region_3d.view_location=(0,0,0)
for ob in bpy.context.scene.objects: ob.select_set(False)
cube.select_set(True);bpy.context.view_layer.objects.active=cube
assert len(cube.data.uv_layers)==1
bpy.ops.wm.save_as_mainfile(filepath=str(dst))
print('QUAD_REFERENCE_FIXTURE',json.dumps([{'name':o.name,'perspective':o.show_empty_image_perspective,'orthographic':o.show_empty_image_orthographic,'axis':o.show_empty_image_only_axis_aligned,'side':o.empty_image_side,'sha256':hashlib.sha256(bytes(o.data.packed_file.data)).hexdigest()} for o in bpy.data.objects if o.type=='EMPTY']))
