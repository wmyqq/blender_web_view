import bpy, bmesh, sys
from pathlib import Path
root=Path(sys.argv[-1])
sys.path.insert(0,str(root/'server/modules/mesh-53'))
from normals_inside import native_normals_inside_object

def make_obj(name, verts, faces):
    mesh=bpy.data.meshes.new(name); mesh.from_pydata(verts,[],faces); mesh.update()
    obj=bpy.data.objects.new(name,mesh); bpy.context.scene.collection.objects.link(obj)
    obj.select_set(True); bpy.context.view_layer.objects.active=obj
    return obj

def winding(mesh):
    return [tuple(p.vertices[:]) for p in mesh.polygons]

bpy.ops.wm.read_factory_settings(use_empty=True)
# Closed shell positive case.
bpy.ops.mesh.primitive_cube_add(size=2); cube=bpy.context.object
before=winding(cube.data); r=native_normals_inside_object(cube,{'mode':'f','ids':list(range(6))})
assert r['method']=='INSIDE' and r['selected']==6 and r['changed'] and winding(cube.data)==before
# Open folded sheet: selected face has one non-coplanar unselected neighbor.
fold=make_obj('Fold',[(0,0,0),(1,0,0),(0,1,0),(0,0,1)],[(0,1,2),(0,3,1)])
fold_before=winding(fold.data); fr=native_normals_inside_object(fold,{'mode':'f','ids':[0]})
assert fr['selected']==1 and all(i==0 for i in fr['changed']) and winding(fold.data)==fold_before
# Single planar face and coplanar grid are valid no-op receipts.
plane=make_obj('Plane',[(0,0,0),(1,0,0),(1,1,0),(0,1,0)],[(0,1,2,3)])
pr=native_normals_inside_object(plane,{'mode':'f','ids':[0]})
assert pr['noop'] and pr['changed']==[]
# Mixed selection only allows selected faces to change; source remains untouched.
mix=make_obj('Mix',[(0,0,0),(1,0,0),(0,1,0),(0,0,1)],[(0,1,2),(0,3,1)])
source_before=winding(mix.data); native_normals_inside_object(mix,{'mode':'f','ids':[0]}); assert winding(mix.data)==source_before
# Non-face and empty selections reject without touching the source.
for payload in ({'mode':'v','ids':[0]}, {'mode':'f','ids':[]}):
    try: native_normals_inside_object(mix,payload)
    except ValueError: pass
    else: raise AssertionError('invalid selection accepted')
print('MESH53_INSIDE_PASS', bpy.app.version_string)
