import bpy, json, sys
from pathlib import Path
ROOT = Path(sys.argv[-1])
sys.path[:0] = [str(ROOT / 'server/modules/mesh-109')]
from native_seam import apply_seam_native

def make():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    verts = [(0,0,0),(1,0,0),(1,1,0),(0,1,0)]
    mesh = bpy.data.meshes.new('Seam Fixture')
    mesh.from_pydata(verts, [], [(0,1,2,3)]); mesh.update()
    ob = bpy.data.objects.new('Seam Fixture', mesh)
    bpy.context.collection.objects.link(ob); ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    return ob

def seams(ob):
    return [bool(edge.use_seam) for edge in ob.data.edges]

ob = make(); edge = 0; before = seams(ob)
marked = apply_seam_native(ob, {'mode':'e','ids':[edge], 'clear':False},
                           editable=lambda _: True, selectable=True)
assert seams(ob)[edge] and marked['marked'] == [edge]
cleared = apply_seam_native(ob, {'mode':'e','ids':[edge], 'clear':True},
                            editable=lambda _: True, selectable=True)
assert seams(ob) == before and cleared['marked'] == []
for bad in ({'mode':'v','ids':[edge], 'clear':False},
            {'mode':'e','ids':[edge], 'clear':1}):
    frozen = seams(ob)
    try: apply_seam_native(ob, bad, editable=lambda _: True, selectable=True)
    except ValueError: pass
    else: raise AssertionError('invalid seam request accepted')
    assert seams(ob) == frozen
ob.data.edges[edge].hide = True; frozen = seams(ob)
try: apply_seam_native(ob, {'mode':'e','ids':[edge], 'clear':False}, editable=lambda _: True, selectable=True)
except ValueError: pass
else: raise AssertionError('hidden edge accepted')
assert seams(ob) == frozen
ob.data.edges[edge].hide = False
mod = ob.modifiers.new('Active test', 'SUBSURF'); mod.show_viewport = True; frozen = seams(ob)
try: apply_seam_native(ob, {'mode':'e','ids':[edge], 'clear':False}, editable=lambda _: True, selectable=True)
except ValueError: pass
else: raise AssertionError('active modifier accepted')
assert seams(ob) == frozen
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'test/modules/mesh-109/native-seam.blend'), compress=True)
print('MESH109_NATIVE_PASS', bpy.app.version_string, json.dumps(marked))
