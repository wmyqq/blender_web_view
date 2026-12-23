"""Nonfinite guard tested without injecting invalid floats into a native scene."""
from pathlib import Path
import sys
from types import SimpleNamespace as N
import unittest

ROOT = Path(__file__).resolve().parents[3]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / "server" / "modules" / "uv-01"))
try:
    from uv_read import read_uv_layout
finally:
    sys.path.pop(0)


class Layers(list):
    @property
    def active(self):
        return self[0]

    def get(self, name):
        return next((u for u in self if u.name == name), None)


def mesh(values, second_hidden=False):
    name = "UV"
    corners = [N(vector=(x, 0.)) for x in values]
    layers = Layers([N(name=name, uv=corners)])
    faces = [N(hide=False, loop_start=0, loop_total=3, index=0),
             N(hide=second_hidden, loop_start=3, loop_total=3, index=1)]
    return N(type="MESH", is_evaluated=False, visible_get=lambda: True,
             mode="OBJECT", data=N(loops=corners, polygons=faces, uv_layers=layers))


class UvSafety(unittest.TestCase):
    def test_invalid_visible_coordinate_rejects_whole_response(self):
        for invalid in (float("nan"), float("inf"), float("-inf")):
            with self.subTest(invalid=invalid), self.assertRaisesRegex(ValueError, "非有限"):
                read_uv_layout(mesh([0., 1., 2., 3., 4., invalid]), "UV", 6)

    def test_hidden_faces_not_read_or_emitted(self):
        obj = mesh([0., 1., 2., 3., 4., float("nan")], second_hidden=True)
        self.assertEqual(read_uv_layout(obj, "UV", 6),
                         {"map": "UV", "faces": [{"id": 0, "uv": [[0., 0.], [1., 0.], [2., 0.]]}]})


if __name__ == "__main__":
    unittest.main(verbosity=2)
