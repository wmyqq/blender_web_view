"""Bevel binding contracts; optional Blender run verifies native limits and preservation."""
from pathlib import Path
import sys
from types import SimpleNamespace
import unittest

ROOT = Path(__file__).resolve().parents[3]
MODULES = ROOT / "server" / "modules"
sys.dont_write_bytecode = True
sys.path[:0] = [str(MODULES / name) for name in ("mod-17", "mod-15", "mesh-20")]
try:
    from bevel_vgroup import configure_bevel_vgroup, validate_bevel_vgroup
    from bevel_profile import configure_bevel, validate_bevel_profile
    from vertex_groups import vertex_group_state
finally:
    del sys.path[:3]

try:
    import bpy
except ImportError:
    bpy = None


class VGroupValidation(unittest.TestCase):
    def setUp(self):
        self.obj, self.mod = object(), SimpleNamespace(limit_method="ANGLE", vertex_group=" Empty ")
        self.calls = []
        self.prior = []
        self.state = {"block": None, "groups": [{"name": " Empty ", "locked": False, "members": []},
                                              {"name": "锁", "locked": True, "members": [[0, 1.0]]}]}

    def validate_old(self, mod, patch, base):
        self.prior.append((mod, patch, base))
        fields = {}
        if "affect" in patch:
            fields["affect"] = patch["affect"]
        if "limitMethod" in patch:
            fields["limit_method"] = patch["limitMethod"]
        return fields

    def group_state(self, obj, limit):
        self.calls.append((obj, limit))
        return self.state

    def validate(self, **patch):
        return validate_bevel_vgroup(self.obj, self.mod, patch, {"width": .3}, 30000,
                                     validate_old=self.validate_old, group_state=self.group_state)

    def test_atomic_switch(self):
        fields = self.validate(limitMethod="VGROUP", vertexGroup=" Empty ", affect="VERTICES")
        self.assertEqual(fields, {"limit_method": "VGROUP", "vertex_group": " Empty ", "affect": "VERTICES"})
        self.assertEqual(self.prior, [(self.mod, {"affect": "VERTICES"}, {"width": .3})])
        self.assertEqual(self.calls, [(self.obj, 30000)])

    def test_locked_and_no_implicit_mode_rewrite(self):
        self.mod.limit_method = "VGROUP"
        self.assertEqual(self.validate(vertexGroup="锁"), {"vertex_group": "锁"})
        self.assertEqual(self.calls, [(self.obj, 30000)])

    def test_legacy_avoids_group_scan(self):
        self.mod.limit_method = "VGROUP"
        self.mod.vertex_group = "stale"
        self.state["block"] = "超限"
        self.assertEqual(self.validate(affect="EDGES"), {"affect": "EDGES"})
        self.assertEqual(self.validate(limitMethod="NONE"), {"limit_method": "NONE"})
        self.assertEqual(self.calls, [])

    def test_bad_combinations_reject_before_scan(self):
        for patch in ({"vertexGroup": "锁"}, {"limitMethod": "VGROUP"},
                      {"limitMethod": "VGROUP", "vertexGroup": "锁", "angleLimit": 15},
                      {"limitMethod": "VGROUP", "vertexGroup": ""},
                      {"limitMethod": "VGROUP", "vertexGroup": "组"*22},
                      {"limitMethod": "VGROUP", "vertexGroup": "\ud800"},
                      {"limitMethod": "VGROUP", "vertexGroup": "a\x00b"}):
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                self.validate(**patch)
        self.assertEqual(self.calls, [])

    def test_exact_names_and_block(self):
        with self.assertRaisesRegex(ValueError, "找不到"):
            self.validate(limitMethod="VGROUP", vertexGroup="Empty")
        self.state["block"] = "成员超限"
        with self.assertRaisesRegex(ValueError, "成员超限"):
            self.validate(limitMethod="VGROUP", vertexGroup=" Empty ")
        self.assertEqual(self.calls, [(self.obj, 30000)] * 2)

    def test_wrapper_passes_limit_to_sibling_dependency(self):
        def stub(obj, data, *, validate_extensions):
            return validate_extensions(self.mod, data["settings"], {})
        fields = configure_bevel_vgroup(self.obj,
            {"settings": {"limitMethod": "VGROUP", "vertexGroup": "锁"}}, 20_000,
            configure_base=stub, validate_old=self.validate_old, group_state=self.group_state)
        self.assertEqual(fields, {"limit_method": "VGROUP", "vertex_group": "锁"})
        self.assertEqual(self.calls, [(self.obj, 20_000)])


@unittest.skipUnless(bpy, "run with Blender to verify native behavior")
class NativeVGroupTests(unittest.TestCase):
    def obj(self, name):
        mesh = bpy.data.meshes.new(name)
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        self.addCleanup(bpy.data.meshes.remove, mesh)
        self.addCleanup(bpy.data.objects.remove, obj, do_unlink=True)
        return obj, mesh

    def update(self, obj, mod, **settings):
        return configure_bevel_vgroup(
            obj, {"method": "update", "modifier": mod.name, "settings": settings},
            30_000, configure_base=configure_bevel, validate_old=validate_bevel_profile,
            group_state=vertex_group_state,
        )

    def test_native_memberships_block_above_cap_without_changing_properties(self):
        obj, mesh = self.obj("Bevel membership limit")
        mesh.vertices.add(2_001)
        bpy.context.view_layer.update()
        groups = [obj.vertex_groups.new(name=f"Group {i:02}") for i in range(50)]
        ids = list(range(2_000))
        for group in groups:
            group.add(ids, .75, "REPLACE")
        groups[0].add([2_000], 1, "REPLACE")
        self.assertEqual(sum(len(v.groups) for v in mesh.vertices), 100_001)

        mod = obj.modifiers.new("Bounded", "BEVEL")
        mod.limit_method = "ANGLE"
        mod.invert_vertex_group = True
        mod.width = .125
        binding = {"limitMethod": "VGROUP", "vertexGroup": groups[0].name}
        with self.assertRaisesRegex(ValueError, "100000"):
            self.update(obj, mod, **binding, width=.25)
        self.assertEqual((mod.limit_method, mod.vertex_group, mod.width), ("ANGLE", "", .125))
        self.assertTrue(mod.invert_vertex_group)
        self.assertEqual(groups[0].weight(2_000), 1)
        self.assertEqual(sum(len(v.groups) for v in mesh.vertices), 100_001)

        groups[0].remove([2_000])
        self.assertEqual(sum(len(v.groups) for v in mesh.vertices), 100_000)
        self.update(obj, mod, **binding)
        self.assertEqual((mod.limit_method, mod.vertex_group), ("VGROUP", groups[0].name))
        self.assertTrue(mod.invert_vertex_group)
        with self.assertRaisesRegex(ValueError, "未变化"):
            self.update(obj, mod, **binding)
        with self.assertRaisesRegex(ValueError, "未变化"):
            self.update(obj, mod, vertexGroup=groups[0].name)
        self.assertEqual((mod.limit_method, mod.vertex_group, mod.width), ("VGROUP", groups[0].name, .125))
        self.assertEqual(sum(len(v.groups) for v in mesh.vertices), 100_000)

    def test_native_binding_keeps_inversion_source_and_siblings(self):
        obj, mesh = self.obj("Bevel exact name")
        mesh.from_pydata([(0, 0, 0), (1, 0, 0), (0, 1, 0)], [], [(0, 1, 2)])
        mesh.uv_layers.new(name="Reference UV")
        bpy.context.view_layer.update()
        locked = obj.vertex_groups.new(name="组" * 21)
        locked.add([0, 1], .75, "REPLACE")
        locked.lock_weight = True
        empty = obj.vertex_groups.new(name=" Empty ")
        mod = obj.modifiers.new("Edited", "BEVEL")
        other = obj.modifiers.new("Untouched", "BEVEL")
        other.limit_method = "WEIGHT"
        other.width = .125
        mod.invert_vertex_group = True
        before_groups = vertex_group_state(obj, 30_000)
        before_mesh = tuple((v.index, tuple(v.co), v.select, v.hide) for v in mesh.vertices)
        before_uv = tuple(tuple(uv.uv) for uv in mesh.uv_layers.active.data)
        before_mods = tuple((x.name, x.type) for x in obj.modifiers)

        self.update(obj, mod, limitMethod="VGROUP", vertexGroup=locked.name, affect="VERTICES", profile=.75)
        self.assertEqual((mod.vertex_group, mod.affect, mod.profile), (locked.name, "VERTICES", .75))
        self.update(obj, mod, vertexGroup=empty.name)
        with self.assertRaisesRegex(ValueError, "找不到"):
            self.update(obj, mod, vertexGroup="Empty")
        self.assertEqual((mod.vertex_group, mod.limit_method, mod.invert_vertex_group), (" Empty ", "VGROUP", True))
        self.assertEqual(vertex_group_state(obj, 30_000), before_groups)
        self.assertEqual(tuple((v.index, tuple(v.co), v.select, v.hide) for v in mesh.vertices), before_mesh)
        self.assertEqual(tuple(tuple(uv.uv) for uv in mesh.uv_layers.active.data), before_uv)
        self.assertEqual(tuple((x.name, x.type) for x in obj.modifiers), before_mods)
        self.assertEqual((other.limit_method, other.width), ("WEIGHT", .125))


if __name__ == "__main__":
    tests = unittest.main(argv=[sys.argv[0]], verbosity=2, exit=False)
    if not tests.result.wasSuccessful():
        raise AssertionError("MOD-17 unit tests failed")
