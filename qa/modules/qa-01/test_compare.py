from copy import deepcopy
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

try:
    from PIL import Image
except ImportError:
    Image=None


SCRIPT=Path(__file__).with_name("compare.py")
WIDTH,HEIGHT=9,6


def meta(x=3,kind="synthetic",build=None):
    return dict(schemaVersion=1,captureKind=kind,buildHash=build,clientSize=[WIDTH,HEIGHT],
                dpi=96,displayScale=1,uiScale=1,devicePixelRatio=1,browserZoom=1,
                coordinateSpace="client-physical-top-left-half-open",colorSpace="sRGB",
                layoutState=dict(workspace="Layout",screen="Layout",case="frozen-layout"),
                regions=[dict(id="divider",role="DIVIDER",rect=[x,0,1,HEIGHT],state=dict(visible=True))])


@unittest.skipUnless(Image,"Optional QA dependency Pillow is not installed")
class EvidenceTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)
        self.left_path=self.root/"left.png"
        self.right_path=self.root/"right.png"
        self.left_meta=self.root/"left.json"
        self.right_meta=self.root/"right.json"

    def split(self,x=3,width=WIDTH):
        image=Image.new("RGBA",(width,HEIGHT),(12,21,34,255))
        for y in range(HEIGHT):
            image.putpixel((x,y),(90,100,110,255))
        return image

    def run_case(self,left,right,meta_left=None,meta_right=None,*,heatmap=False):
        left.save(self.left_path)
        if right is not None:
            right.save(self.right_path)
        self.left_meta.write_text(json.dumps(meta_left if meta_left is not None else meta()),encoding="utf-8")
        self.right_meta.write_text(json.dumps(meta_right if meta_right is not None else meta()),encoding="utf-8")
        args=[sys.executable,str(SCRIPT),str(self.left_path),str(self.left_meta),
              str(self.right_path),str(self.right_meta)]
        if heatmap:
            args+=["--diff-png",str(self.root/"diff.png")]
        p=subprocess.run(args,capture_output=True,text=True,check=False)
        return p.returncode,json.loads(p.stdout)

    def test_synthetic_exact_is_not_native_pass(self):
        rc,report=self.run_case(self.split(),self.split())
        self.assertEqual((rc,report["status"],report["nativeParity"]),(0,"SYNTHETIC_MATCH","UNVERIFIED"))
        self.assertEqual(report["pixel"]["differenceCount"],0)
        self.assertEqual(report["pixel"]["bbox"],None)
        self.assertEqual(report["structure"]["differenceCount"],0)

    def test_one_physical_color_pixel_with_unchanged_alpha_and_layout(self):
        right=self.split()
        right.putpixel((6,2),(22,21,34,255))
        rc,report=self.run_case(self.split(),right,heatmap=True)
        self.assertEqual((rc,report["status"]),(1,"SYNTHETIC_DIFFERENT"))
        self.assertEqual(report["pixel"]["differenceCount"],1)
        self.assertEqual(report["pixel"]["bbox"],[6,2,7,3])
        self.assertEqual(report["pixel"]["maxChannelDelta"],[10,0,0,0])
        self.assertEqual(report["structure"]["status"],"equal")
        with Image.open(self.root/"diff.png") as diff:
            self.assertEqual(diff.getpixel((6,2)),(255,0,0,255))
            self.assertEqual(diff.getpixel((5,2))[3],0)

    def test_alpha_only_changes_count_even_at_unchanged_rgb(self):
        right=self.split()
        right.putpixel((1,0),(12,21,34,127))
        rc,report=self.run_case(self.split(),right)
        self.assertEqual(rc,1)
        self.assertEqual(report["pixel"]["differenceCount"],1)
        self.assertEqual(report["pixel"]["maxChannelDelta"],[0,0,0,128])

    def test_divider_move_is_structural_separately_from_rgba(self):
        rc,report=self.run_case(self.split(),self.split(4),meta(),meta(4))
        self.assertEqual((rc,report["status"]),(1,"SYNTHETIC_DIFFERENT"))
        self.assertEqual(report["pixel"]["differenceCount"],2*HEIGHT)
        self.assertEqual(report["pixel"]["bbox"],[3,0,5,HEIGHT])
        self.assertEqual(report["structure"]["differences"],[
            dict(kind="rectangle",id="divider",reference=[3,0,1,HEIGHT],
                 candidate=[4,0,1,HEIGHT],delta=[1,0,0,0])])

    def test_mismatched_or_missing_native_provenance_does_not_suppress_observations(self):
        left=meta(kind="native-gui",build="11111111")
        right=meta(kind="web-browser",build="22222222")
        rc,report=self.run_case(self.split(),self.split(4),left,right)
        self.assertEqual((rc,report["status"],report["nativeParity"]),(2,"UNVERIFIED","UNVERIFIED"))
        self.assertTrue(report["pixel"]["observedOnly"])
        self.assertEqual(report["pixel"]["differenceCount"],2*HEIGHT)
        self.assertEqual(report["structure"]["status"],"equal")
        self.assertIn("build-hash-mismatch",[r["code"] for r in report["gates"]["reasons"]])
        right["buildHash"]=left["buildHash"]
        right.pop("dpi")
        right["layoutState"]["case"]="other-state"
        left["buildHash"]=None
        rc,report=self.run_case(self.split(),self.split(),left,right)
        self.assertEqual((rc,report["status"]),(2,"UNVERIFIED"))
        self.assertTrue({"buildHash","dpi","layoutState"}.issubset(r["field"] for r in report["gates"]["reasons"]))

    def test_mismatched_dimensions_and_coordinate_spaces_are_never_aligned(self):
        left,right=meta(),meta()
        right["clientSize"]=[WIDTH+1,HEIGHT]
        right["coordinateSpace"]="client-css-top-left-half-open"
        rc,report=self.run_case(self.split(),self.split(width=WIDTH+1),left,right)
        self.assertEqual((rc,report["status"]),(2,"UNVERIFIED"))
        self.assertEqual(report["pixel"]["status"],"unavailable")
        self.assertEqual(report["pixel"]["candidateSize"],[WIDTH+1,HEIGHT])
        self.assertEqual(report["structure"]["status"],"unavailable")
        self.assertIsNone(report["pixel"]["differenceCount"])

    def test_region_state_is_semantic_even_when_pixels_match(self):
        right=meta()
        right["regions"][0]["state"]["visible"]=1
        rc,report=self.run_case(self.split(),self.split(),meta(),right)
        self.assertEqual((rc,report["status"]),(1,"SYNTHETIC_DIFFERENT"))
        self.assertEqual(report["pixel"]["status"],"equal")
        self.assertEqual(report["structure"]["differences"][0]["kind"],"state")

    def test_missing_image_is_unverified_without_inventing_pixels(self):
        rc,report=self.run_case(self.split(),None)
        self.assertEqual((rc,report["status"]),(2,"UNVERIFIED"))
        self.assertEqual(report["structure"]["status"],"equal")
        self.assertEqual(report["pixel"]["status"],"unavailable")

    def test_image_digest_detects_stale_metadata_but_keeps_observed_pixel_diff(self):
        left,right=meta(),meta()
        image=self.split()
        image.save(self.left_path)
        digest=sha256(self.left_path.read_bytes()).hexdigest()
        left["pngSha256"]=digest
        right["pngSha256"]=digest
        rc,report=self.run_case(image,self.split(4),left,right)
        self.assertEqual((rc,report["status"]),(2,"UNVERIFIED"))
        self.assertEqual(report["pixel"]["status"],"different")
        self.assertIn("png-digest-mismatch",[r["code"] for r in report["gates"]["reasons"]])

    def test_complete_capture_pair_requires_all_gates_including_display_scale(self):
        # Pure CLI branch coverage using authored labels, not actual native evidence.
        left,right=meta(kind="native-gui",build="12345678"),meta(kind="web-browser",build="12345678")
        rc,report=self.run_case(self.split(),self.split(),left,right)
        self.assertEqual((rc,report["status"],report["nativeParity"]),(0,"PASS","PASS"))
        mismatch=deepcopy(right)
        mismatch["devicePixelRatio"]=1.25
        rc,report=self.run_case(self.split(),self.split(),left,mismatch)
        self.assertEqual((rc,report["status"],report["nativeParity"]),(2,"UNVERIFIED","UNVERIFIED"))


if __name__ == "__main__":
    unittest.main()
