"""Pure Python defensive checks for unsafe native-property assumptions."""
from pathlib import Path
import sys
from types import SimpleNamespace as NS
import unittest

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path[:0] = [str(HERE), str(ROOT / "server" / "modules" / "mat-01")]
from material_slots import material_slot_state


class BlockBeforeRead:
    def __init__(self, length):
        self.length = length

    def __len__(self):
        return self.length

    def __getitem__(self, index):
        raise AssertionError(f"unexpected native getter path at index {index}")


class DataSlot:
    link = "DATA"
    slot_index = 0

    @property
    def material(self):
        raise AssertionError("DATA must use mesh's underlying array, not slot.material")


def object_for(object_slots, data_slots, active=0):
    mesh = NS(is_evaluated=False, materials=data_slots)
    return NS(type="MESH", is_evaluated=False, data=mesh, material_slots=object_slots,
              active_material_index=active)


class Guards(unittest.TestCase):
    def test_original_length_disagreement_does_not_touch_any_slots(self):
        for a,b in [(3,2),(2,3),(1,0),(0,1),(129,128)]:
            with self.subTest(objectSlots=a, meshSlots=b):
                out=material_slot_state(object_for(BlockBeforeRead(a),BlockBeforeRead(b)))
                self.assertEqual(out["slots"],[])
                self.assertIsNone(out["activeIndex"])
                self.assertIn("数量不一致",out["block"])

    def test_over_budget_before_even_one_getter(self):
        out=material_slot_state(object_for(BlockBeforeRead(129),BlockBeforeRead(129)))
        self.assertEqual(out["slots"],[])
        self.assertIsNone(out["activeIndex"])
        self.assertIn("超过 128",out["block"])

    def test_data_only_exact_raw_name_and_finite_display(self):
        m=NS(name=" A · 图 ",diffuse_color=(1.5,.25,.75,1.125),use_nodes=True,
             library=None,override_library=None)
        out=material_slot_state(object_for([DataSlot()],[m],active=17))
        self.assertIsNone(out["activeIndex"])
        self.assertIsNone(out["block"])
        self.assertEqual(out["slots"],[{
            "index":0,"link":"DATA","dataMaterialName":m.name,
            "material":{"name":m.name,"diffuseColor":list(m.diffuse_color),"origin":"LOCAL","useNodes":True},
        }])
        m.diffuse_color=(float("nan"),.25,.75,1.125)
        out=material_slot_state(object_for([DataSlot()],[m]))
        self.assertIsNone(out["slots"][0]["material"]["diffuseColor"])
        self.assertIsNone(out["block"])
        self.assertEqual(out["activeIndex"],0)

    def test_wrong_slot_order_and_evaluated_ref_reject(self):
        wrong=NS(slot_index=2,link="DATA",material=None)
        self.assertIn("索引",material_slot_state(object_for([wrong],[None]))["block"])
        evaluated=object_for(BlockBeforeRead(1),BlockBeforeRead(1))
        evaluated.is_evaluated=True
        self.assertIn("原始网格",material_slot_state(evaluated)["block"])
        evaluated.is_evaluated=False
        evaluated.data.is_evaluated=True
        self.assertIn("原始网格",material_slot_state(evaluated)["block"])

    def test_no_material_slots_has_no_active_material(self):
        self.assertEqual(material_slot_state(object_for([],[],active=0)),
                         {"slots":[],"activeIndex":None,"block":None})


if __name__ == "__main__":
    unittest.main()
