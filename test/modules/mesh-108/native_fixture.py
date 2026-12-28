import bpy, json, sys
from pathlib import Path
ROOT = Path(sys.argv[-1])
sys.path[:0] = [str(ROOT / 'server/modules/mesh-108')]
from native_edge_rotate import apply_edge_rotate_native

def make():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    verts = [(0,0,0),(1,0,0),(2,0,0),(0,1,0),(1,1,0),(2,1,0)]
    faces = [(0,1,4,3),(1,2,5,4)]
    mesh = bpy.data.meshes.new('Edge Rotate Fixture')
    mesh.from_pydata(verts, [], faces); mesh.update()
    ob = bpy.data.objects.new('Edge Rotate Fixture', mesh)
    bpy.context.collection.objects.link(ob); ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    return ob

def counts(ob):
    m = ob.data
    return [len(m.vertices), len(m.edges), len(m.polygons), len(m.loops)]

def coords(ob):
    return [tuple(v.co) for v in ob.data.vertices]

def interior_edge(ob):
    return next(e.index for e in ob.data.edges
                if sum(set(e.vertices).issubset(set(p.vertices))
                       for p in ob.data.polygons) == 2)

ob = make(); edge = interior_edge(ob); before_counts = counts(ob); before_coords = coords(ob)
result = apply_edge_rotate_native(ob, {'mode':'e','ids':[edge], 'ccw':False},
                                  editable=lambda _: True, selectable=True)
assert result['before'] == before_counts and result['after'] == before_counts
assert counts(ob) == before_counts and coords(ob) == before_coords
assert len(result['selected']) == 1
for bad in ({'mode':'v','ids':[edge], 'ccw':False},
            {'mode':'e','ids':[edge], 'ccw':1},
            {'mode':'e','ids':[0], 'ccw':False}):
    frozen = (counts(ob), coords(ob))
    try: apply_edge_rotate_native(ob, bad, editable=lambda _: True, selectable=True)
    except ValueError: pass
    else: raise AssertionError('invalid edge rotate request accepted')
    assert (counts(ob), coords(ob)) == frozen
ob.data.edges[edge].hide = True; frozen = (counts(ob), coords(ob))
try: apply_edge_rotate_native(ob, {'mode':'e','ids':[edge], 'ccw':True}, editable=lambda _: True, selectable=True)
except ValueError: pass
else: raise AssertionError('hidden edge accepted')
assert (counts(ob), coords(ob)) == frozen
ob.data.edges[edge].hide = False
mod = ob.modifiers.new('Active test', 'SUBSURF'); mod.show_viewport = True; frozen = (counts(ob), coords(ob))
try: apply_edge_rotate_native(ob, {'mode':'e','ids':[edge], 'ccw':True}, editable=lambda _: True, selectable=True)
except ValueError: pass
else: raise AssertionError('active modifier accepted')
assert (counts(ob), coords(ob)) == frozen
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'test/modules/mesh-108/native-edge-rotate.blend'), compress=True)
print('MESH108_NATIVE_PASS', bpy.app.version_string, json.dumps(result))
