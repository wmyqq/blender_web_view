import bpy, json, sys
from pathlib import Path
ROOT = Path(sys.argv[-1])
sys.path[:0] = [str(ROOT / 'server/modules/mesh-110')]
from native_sharp import apply_sharp_native

def make():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = bpy.data.meshes.new('Sharp Fixture')
    mesh.from_pydata([(0,0,0),(1,0,0),(1,1,0),(0,1,0)], [], [(0,1,2,3)]); mesh.update()
    ob = bpy.data.objects.new('Sharp Fixture', mesh)
    bpy.context.collection.objects.link(ob); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    return ob

def sharp(ob): return [bool(edge.use_edge_sharp) for edge in ob.data.edges]

ob = make(); edge = 0; before = sharp(ob)
marked = apply_sharp_native(ob, {'mode':'e','ids':[edge], 'clear':False}, editable=lambda _: True, selectable=True)
assert sharp(ob)[edge] and marked['marked'] == [edge]
cleared = apply_sharp_native(ob, {'mode':'e','ids':[edge], 'clear':True}, editable=lambda _: True, selectable=True)
assert sharp(ob) == before and cleared['marked'] == []
for bad in ({'mode':'v','ids':[edge], 'clear':False}, {'mode':'e','ids':[edge], 'clear':1}):
    frozen = sharp(ob)
    try: apply_sharp_native(ob, bad, editable=lambda _: True, selectable=True)
    except ValueError: pass
    else: raise AssertionError('invalid sharp request accepted')
    assert sharp(ob) == frozen
ob.data.edges[edge].hide = True; frozen = sharp(ob)
try: apply_sharp_native(ob, {'mode':'e','ids':[edge], 'clear':False}, editable=lambda _: True, selectable=True)
except ValueError: pass
else: raise AssertionError('hidden edge accepted')
assert sharp(ob) == frozen
ob.data.edges[edge].hide = False
mod = ob.modifiers.new('Active test', 'SUBSURF'); mod.show_viewport = True; frozen = sharp(ob)
try: apply_sharp_native(ob, {'mode':'e','ids':[edge], 'clear':False}, editable=lambda _: True, selectable=True)
except ValueError: pass
else: raise AssertionError('active modifier accepted')
assert sharp(ob) == frozen
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'test/modules/mesh-110/native-sharp.blend'), compress=True)
print('MESH110_NATIVE_PASS', bpy.app.version_string, json.dumps(marked))
