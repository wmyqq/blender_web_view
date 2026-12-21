from hashlib import sha256
import json
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import unittest
import zlib

ENTRY=Path(__file__).with_name("verify.py")
PLAN=json.loads(Path(__file__).with_name("plan.json").read_text(encoding="utf-8"))


def hash_of(data):
    return sha256(data).hexdigest()


def png():
    def chunk(kind,content):
        return struct.pack(">I",len(content)) + kind + content + struct.pack(">I",zlib.crc32(kind+content))
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR",struct.pack(">IIBBBBB",1,1,8,6,0,0,0)) +
            chunk(b"IDAT",zlib.compress(bytes([0,100,0,0,255]))) + chunk(b"IEND",b""))


class ReplayEvidenceTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.path=self.root/"observations.json"
        baseline=dict(session="fixture-main",document="doc-1",revision=0,vertices=4,edges=4,faces=1,
                      sceneSha256=hash_of(b"BLENDERtest-baseline"),meshSha256=hash_of(b"quad"),mirror=False)
        native=b"BLENDERtest-two-quads"
        self.download=self.root/"download.blend"
        self.download.write_bytes(native)
        cut=dict(baseline,revision=1,vertices=6,edges=7,faces=2,sceneSha256=hash_of(native),
                 meshSha256=hash_of(b"two-quads"))
        rows=[
            dict(baseline,mode="OBJECT",viewportFocused=True),
            dict(baseline,mode="EDIT"),
            dict(baseline,mode="EDIT",selectedVertices=[2]),
            dict(baseline,loopPreviewVisible=True),
            dict(baseline,loopPreviewVisible=False),
            dict(baseline,loopPreviewVisible=True),
            cut,
            dict(cut,revision=2,mirror=True,sceneSha256=hash_of(b"BLENDERtest-mirror")),
            dict(cut,revision=3),
            dict(cut,revision=3,downloadPath=self.download.name),
            dict(cut,session="fixture-reopen",document="doc-2",revision=0,
                 freshSession=True,sourceSha256=cut["sceneSha256"]),
        ]
        self.evidence=dict(schemaVersion=1,planId=PLAN["id"],scope="exploratory",
            metadata=dict(captureKind="synthetic",testedCommit="a"*40,mainCommit="b"*40,
                          ui03Integrated=False,browser="fixture",fixture="fixture-quad",
                          viewport=[1,1],devicePixelRatio=1),steps=[])
        for rule,observed in zip(PLAN["steps"],rows,strict=True):
            screenshot=self.root/(rule["id"]+".png")
            screenshot.write_bytes(png())
            self.evidence["steps"].append(dict(id=rule["id"],status="pass",
                screenshot=screenshot.name,observed=observed))

    def run_case(self):
        self.path.write_text(json.dumps(self.evidence),encoding="utf-8")
        p=subprocess.run([sys.executable,str(ENTRY),str(self.path)],check=False,capture_output=True,text=True)
        return p.returncode,json.loads(p.stdout)

    def by(self,name):
        return next(s for s in self.evidence["steps"] if s["id"] == name)

    def test_complete_synthetic_form_is_never_a_full_pass(self):
        rc,out=self.run_case()
        self.assertEqual((rc,out["status"],out["fullPassed"]),(2,"EXPLORATORY",False))
        self.assertEqual(out["counts"],{"pass":11,"fail":0,"blocked":0})
        self.evidence["scope"]="full"
        rc,out=self.run_case()
        self.assertEqual((rc,out["status"],out["fullPassed"]),(2,"BLOCKED",False))

    def test_missing_step_blocks_later_asserted_passes(self):
        self.evidence["steps"].remove(self.by("select-vertex"))
        rc,out=self.run_case()
        self.assertEqual(rc,2)
        cut=next(s for s in out["steps"] if s["id"]=="commit-loop")
        self.assertEqual((cut["status"],cut["reportedStatus"]),("blocked","pass"))
        self.assertEqual(out["counts"]["pass"],2)

    def test_browser_reload_is_not_cancel_even_when_file_and_revision_stay_equal(self):
        self.by("cancel-loop")["observed"]["document"]="same-url-reloaded"
        rc,out=self.run_case()
        self.assertEqual(rc,2)
        cancel=next(s for s in out["steps"] if s["id"]=="cancel-loop")
        self.assertEqual(cancel["status"],"fail")
        self.assertIn("reloaded",cancel["reason"])
        self.assertEqual(out["steps"][-1]["status"],"blocked")

    def test_data_and_screenshot_fail_closed(self):
        self.download.write_bytes(b"BLENDERtest-unexpected")
        _,out=self.run_case()
        failed=next(s for s in out["steps"] if s["id"]=="download")
        self.assertEqual(failed["status"],"fail")
        self.assertIn("bytes",failed["reason"])
        self.assertEqual(out["steps"][-1]["status"],"blocked")
        (self.root/self.by("focus")["screenshot"]).write_bytes(png()[:-5])
        _,out=self.run_case()
        self.assertEqual(out["steps"][0]["status"],"fail")
        self.assertEqual(out["counts"]["pass"],0)

    def test_reopen_browser_import_commits_exactly_once(self):
        reopened=self.by("reopen")["observed"]
        reopened.update(reopenMethod="browser-import",beforeImportRevision=0,revision=1,
                        sceneSha256=hash_of(b"BLENDERreserialized"))
        _,out=self.run_case()
        self.assertEqual(out["steps"][-1]["status"],"pass")
        reopened["revision"]=2
        _,out=self.run_case()
        self.assertEqual(out["steps"][-1]["status"],"fail")

    def capture_diagnostics(self):
        preview=self.by("loop-preview-cancel")["observed"]
        (self.root/"modal-after.png").write_bytes(png())
        self.evidence["modalRoutingDiagnostic"]=dict(action="Ctrl+R",before=dict(preview),
            after=dict(preview),screenshot="modal-after.png")
        document=self.by("reopen")["observed"]["document"]
        self.evidence["focusRoutingDiagnostic"]=dict(revisionUnchanged=True,bytesUnchanged=True,
            observations=[dict(case="native text input focus, pointer over canvas",pointerOnCanvas=True,
                typedValue="Open",before=dict(focus="INPUT",mode="EDIT",document=document),
                after=dict(focus="BUTTON",mode="EDIT",document=document))])

    def formal_shape(self):
        # Authored browser-shaped negative controls do not prove actual capture.
        self.evidence["scope"]="full"
        meta=self.evidence["metadata"]
        meta.update(captureKind="browser",ui03Integrated=True,testedCommit=meta["mainCommit"])

    def test_full_form_cannot_pass_without_product_routing_diagnostics(self):
        self.formal_shape()
        rc,out=self.run_case()
        self.assertEqual((rc,out["status"]),(2,"BLOCKED"))
        self.assertEqual(out["counts"],{"pass":11,"fail":0,"blocked":0})
        self.assertEqual(out["diagnostics"]["modalRouting"]["status"],"blocked")
        self.assertEqual(out["diagnostics"]["focusRouting"]["status"],"blocked")

    def test_modal_repeat_must_not_reload_even_if_native_bytes_unchanged(self):
        self.formal_shape()
        self.capture_diagnostics()
        self.evidence["modalRoutingDiagnostic"]["after"]["document"]="same-url-new-doc"
        rc,out=self.run_case()
        self.assertEqual((rc,out["status"]),(1,"FAIL"))
        self.assertIn("document",out["diagnostics"]["modalRouting"]["reason"])

    def test_text_focused_tab_cannot_switch_modeling_mode(self):
        self.formal_shape()
        self.capture_diagnostics()
        self.evidence["focusRoutingDiagnostic"]["observations"][0]["after"]["mode"]="OBJECT"
        rc,out=self.run_case()
        self.assertEqual((rc,out["status"]),(1,"FAIL"))
        self.assertIn("changed modeling mode",out["diagnostics"]["focusRouting"]["reason"])

    def test_complete_diagnostics_do_not_upgrade_exploratory_fixture(self):
        self.capture_diagnostics()
        rc,out=self.run_case()
        self.assertEqual((rc,out["status"]),(2,"EXPLORATORY"))
        self.assertEqual(out["diagnostics"]["modalRouting"]["status"],"pass")
        self.assertEqual(out["diagnostics"]["focusRouting"]["status"],"pass")

    def test_duplicate_and_unknown_steps_not_silently_accepted(self):
        self.evidence["steps"].append(self.by("focus"))
        rc,out=self.run_case()
        self.assertEqual((rc,out["status"]),(2,"INVALID"))


if __name__ == "__main__":
    unittest.main()
