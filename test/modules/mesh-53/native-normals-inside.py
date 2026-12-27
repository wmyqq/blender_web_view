import bpy, bmesh, sys
from pathlib import Path
root=Path(sys.argv[-1])
sys.path.insert(0,str(root/'server/modules/mesh-53'))
from normals_inside import native_normals_inside

def cube(name, reverse=False, offset=0):
    mesh=bpy.data.meshes.new(name); obj=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=2); bm.to_mesh(mesh); bm.free()
    if reverse:
        bm=bmesh.new(); bm.from_mesh(mesh); bmesh.ops.reverse_faces(bm,faces=list(bm.faces),flip_multires=True); bm.to_mesh(mesh); bm.free()
    obj.location.x=offset
    return obj

bpy.ops.wm.read_factory_settings(use_empty=True)
obj=cube('Inside'); bm=bmesh.new(); bm.from_mesh(obj.data)
receipt=native_normals_inside(bm,{'mode':'f','ids':list(range(len(bm.faces)))})
assert receipt['method']=='INSIDE' and receipt['shells']==1 and receipt['selected']==6
bm.to_mesh(obj.data); bm.free()
# A second pass must reject a shell already facing inside rather than silently write.
bm=bmesh.new(); bm.from_mesh(obj.data)
try:
    native_normals_inside(bm,{'mode':'f','ids':list(range(len(bm.faces)))})
except ValueError:
    pass
else:
    raise AssertionError('already-inside shell must not produce a second write')
bm.free()
# Non-face and partial selections are safe rejects.
bm=bmesh.new(); bm.from_mesh(obj.data)
for payload in ({'mode':'v','ids':[0,1,2,3]}, {'mode':'f','ids':[0,1,2,3,4]}):
    try: native_normals_inside(bm,payload)
    except ValueError: pass
    else: raise AssertionError('invalid selection accepted')
bm.free()
print('MESH53_INSIDE_PASS', bpy.app.version_string)
