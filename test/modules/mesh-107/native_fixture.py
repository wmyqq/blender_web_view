import bpy, json, sys
from pathlib import Path
ROOT = Path(sys.argv[-1])
sys.path[:0] = [str(ROOT / 'server/modules/mesh-107')]
from native_flip_normals import apply_flip_normals

def sig(ob):
    mesh = ob.data
    return [tuple(poly.vertices) for poly in mesh.polygons]

def make():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    verts = [(0,0,0),(1,0,0),(1,1,0),(0,1,0),(2,0,0),(2,1,0)]
    faces = [(0,1,2,3),(1,4,5,2)]
    mesh = bpy.data.meshes.new('Flip Normals Fixture')
    mesh.from_pydata(verts, [], faces); mesh.update()
    ob = bpy.data.objects.new('Flip Normals Fixture', mesh)
    bpy.context.collection.objects.link(ob); ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    return ob

ob = make(); before = sig(ob)
result = apply_flip_normals(ob, {'mode':'f','ids':[0], 'method':'FLIP'},
                            editable=lambda _: True, selectable=True)
after = sig(ob)
def cycle(row):
    return {(row[i], row[(i + 1) % len(row)]) for i in range(len(row))}
assert cycle(after[0]) == {(b, a) for a, b in cycle(before[0])}
assert cycle(after[1]) == cycle(before[1]) and result['changed'] == [0]
# Invalid method, hidden face and active modifier must reject without changing data.
for bad in ({'mode':'f','ids':[0], 'method':'OUTSIDE'},
            {'mode':'v','ids':[0], 'method':'FLIP'}):
    try: apply_flip_normals(ob, bad, editable=lambda _: True, selectable=True)
    except ValueError: pass
    else: raise AssertionError('invalid normals request accepted')
ob.data.polygons[1].hide = True; frozen = sig(ob)
try: apply_flip_normals(ob, {'mode':'f','ids':[1], 'method':'FLIP'}, editable=lambda _: True, selectable=True)
except ValueError: pass
else: raise AssertionError('hidden face accepted')
assert sig(ob) == frozen
ob.data.polygons[1].hide = False
mod = ob.modifiers.new('Active test', 'SUBSURF'); mod.show_viewport = True; frozen = sig(ob)
try: apply_flip_normals(ob, {'mode':'f','ids':[1], 'method':'FLIP'}, editable=lambda _: True, selectable=True)
except ValueError: pass
else: raise AssertionError('active modifier accepted')
assert sig(ob) == frozen
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'test/modules/mesh-107/native-flip-normals.blend'), compress=True)
print('MESH107_NATIVE_PASS', bpy.app.version_string, json.dumps(result))
