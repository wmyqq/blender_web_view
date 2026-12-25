"""Public source-only refusal tests; no measured metadata or native fixture."""
import sys,unittest
from pathlib import Path
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[3]
LEAF=ROOT/'server/modules/mesh-beautify-faces';sys.path.insert(0,str(LEAF))
import beautify_measured_protection53 as protection
import beautify_stock_resources as resources
from beautify_native_contract import Refused
class Never:
    def __getattribute__(self,k):raise AssertionError('qualification touched native input')
def no_access(*args,**kwargs):raise AssertionError('qualification accessed file')
class PrivateReferenceWithheld(unittest.TestCase):
    def test_private_reference_absent_and_no_measured_stock_admission(self):
        self.assertFalse(protection.private_reference_available())
        self.assertFalse(resources.private_reference_available())
        self.assertEqual(resources.STOCK_IDS,())
        self.assertFalse((LEAF/'beautify_measured_protection53_reference.json').exists())
        self.assertFalse((LEAF/'beautify_stock_resource53_reference.json').exists())
    def test_no_native_or_file_access_for_missing_or_unverifiable_reference(self):
        never=Never()
        functions=[(protection.reference,()),(resources._reference,()),
                   (protection.capture_measured_layout,(never,never)),(protection.paint_and_freestyle,(never,)),
                   (protection.validate_paint_freestyle,(never,never)),(protection.validate_layout,(never,never)),
                   (resources.stock_collection_allowed,(never,)),(resources.capture_stock_resources,(never,never)),
                   (resources.validate_stock_resources,(never,never))]
        with patch('builtins.open',no_access),patch('pathlib.Path.read_bytes',no_access),patch('pathlib.Path.lstat',no_access),patch('os.open',no_access):
            for f,args in functions:
                with self.subTest(f=f),self.assertRaises(Refused):f(*args)
if __name__=='__main__':unittest.main()
