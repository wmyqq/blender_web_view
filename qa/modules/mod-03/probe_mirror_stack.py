import bpy, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "server"))
from modules.mod_03.mirror_stack import read_mirror_only, bounded_selected_pair
bpy.ops.wm.read_factory_settings(use_empty=True)
m=bpy.data.meshes.new("Witness"); m.from_pydata([(1,0,0),(1.25,1,0),(1.5,0,0)],[],[(0,1,2)])
o=bpy.data.objects.new("Witness",m); bpy.context.collection.objects.link(o); o.select_set(True); bpy.context.view_layer.objects.active=o
mm=o.modifiers.new("Only this Mirror","MIRROR"); mm.use_mirror_merge=False
aa=o.modifiers.new("Keep this Array","ARRAY"); aa.count=2; aa.use_relative_offset=False; aa.use_constant_offset=True; aa.constant_offset_displace=(4,0,0); aa.use_merge_vertices=False
normal=[-1.5,-1.25,-1,1,1.25,1.5,2.5,2.75,3,5,5.25,5.5]
reverse=[-5.5,-5.25,-5,-1.5,-1.25,-1,1,1.25,1.5,5,5.25,5.5]
def check(o,expected,nfaces):
    bpy.context.view_layer.update()
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    assert sorted(v.co.x for v in e.vertices)==expected and len(e.polygons)==nfaces
def raw(m):
    return sorted(v.co.x for v in m.vertices), len(m.polygons)

def counts():
    return tuple(map(len, (bpy.data.objects, bpy.data.meshes, bpy.data.scenes)))

def expect_rejected(name, limit=1000):
    try:
        read_mirror_only(o, name, raw, limit=limit)
    except ValueError:
        return
    raise AssertionError("Expected rejected mirror")

original_counts = counts()
original_raw = raw(o.data)
slots, mirror, array, original_array = bounded_selected_pair(o, mm.name, 1000)
prefix = read_mirror_only(o, mm.name, raw, limit=1000)
assert prefix == ([-1.5, -1.25, -1, 1, 1.25, 1.5], 2)
assert counts() == original_counts and raw(o.data) == original_raw
assert list(o.modifiers) == slots and bpy.context.view_layer.objects.active == o
try:
    read_mirror_only(o, mm.name, lambda mesh: 1 / 0, limit=1000)
except ZeroDivisionError:
    pass
else:
    raise AssertionError("Expected visitor error")
assert counts() == original_counts
expect_rejected("Not the selected name")
expect_rejected(mm.name, limit=1)
aa.use_object_offset=True
expect_rejected(mm.name)
aa.use_object_offset=False
o.modifiers.move(1,0)
check(o,reverse,4)
expect_rejected(mm.name)
assert counts() == original_counts and raw(o.data) == original_raw
o.modifiers.move(0,1)
assert bpy.ops.object.modifier_apply(modifier=mm.name)=={'FINISHED'}
assert raw(o.data) == prefix
assert list(o.modifiers) == [aa]
check(o,normal,4)
print("MOD03_ISOLATED_PASS", bpy.app.version_string)
