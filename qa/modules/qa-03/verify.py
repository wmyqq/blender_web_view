#!/usr/bin/env python3
"""Verify QA-03 browser replay observations without driving the application."""
import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import struct
import sys
import zlib

SCHEMA = 1
PLAN = Path(__file__).with_name("plan.json")
SHA = re.compile(r"[0-9a-f]{64}")
COMMIT = re.compile(r"[0-9a-f]{40}")
COMMON = ("session","document","revision","vertices","edges","faces","sceneSha256","meshSha256","mirror")
GEOMETRY = ("vertices","edges","faces","meshSha256")
UNCHANGED = ("revision","sceneSha256","mirror",*GEOMETRY)
MAX_SCREENSHOT_BYTES = 64 * 1024 * 1024
MAX_DOWNLOAD_BYTES = 256 * 1024 * 1024


def text(value):
    return isinstance(value,str) and bool(value.strip())


def integer(value):
    return type(value) is int and value >= 0


def positive(value):
    if type(value) not in (int,float):
        return False
    try:
        return value > 0 and math.isfinite(value)
    except OverflowError:
        return False


def digest(value):
    return isinstance(value,str) and SHA.fullmatch(value) is not None


def git_sha(value):
    return isinstance(value,str) and COMMIT.fullmatch(value) is not None


def check(ok, message):
    if not ok:
        raise ValueError(message)


def reject_constant(_):
    raise ValueError("Nonfinite JSON values are not valid evidence")


def unique_keys(pairs):
    obj={}
    for key,value in pairs:
        check(key not in obj,f"Duplicate JSON field: {key}")
        obj[key]=value
    return obj


def read_document(path):
    with path.open(encoding="utf-8") as file:
        return json.load(file,object_pairs_hook=unique_keys,parse_constant=reject_constant)


def local_artifact(value,root,ext,limit):
    check(text(value),f"Missing {ext} artifact")
    supplied=Path(value)
    check(not supplied.is_absolute(),f"{ext} path must be relative to the observation file")
    absolute=(root/supplied).resolve(strict=True)
    check(absolute.is_relative_to(root),f"{ext} path leaves the observation directory")
    check(absolute.suffix.lower() == ext and absolute.is_file(),f"Expected a regular {ext} file")
    check(0 < absolute.stat().st_size <= limit,f"{ext} artifact is empty or exceeds evidence size limit")
    return absolute


def png_dimensions(path):
    """Verify PNG framing and CRCs without requiring a third-party image loader."""
    with path.open("rb") as file:
        check(file.read(8)==b"\x89PNG\r\n\x1a\n","Invalid PNG signature")
        dimensions=None
        idat=False
        remaining=path.stat().st_size-8
        while remaining >= 12:
            head=file.read(8)
            check(len(head) == 8,"Incomplete PNG chunk")
            length,kind=struct.unpack(">I4s",head)
            check(length <= remaining-12,"PNG chunk exceeds file size")
            content=file.read(length)
            crc=file.read(4)
            check(len(content) == length and len(crc) == 4 and
                  zlib.crc32(content,zlib.crc32(kind)) == int.from_bytes(crc,"big"),"Invalid PNG chunk CRC")
            remaining-=12+length
            if dimensions is None:
                check(kind == b"IHDR" and length == 13,"PNG must start with an IHDR")
                dimensions=struct.unpack(">II",content[:8])
                check(min(dimensions)>0,"Invalid PNG dimensions")
            else:
                check(kind != b"IHDR","Duplicate PNG IHDR")
            if kind == b"IDAT":
                idat |= length>0
            if kind == b"IEND":
                check(idat and remaining == 0 and length == 0,"PNG is missing image data or has trailing bytes")
                return dimensions
        raise ValueError("PNG lacks an IEND")


def check_screenshot(value,root,metadata):
    file=local_artifact(value,root,".png",MAX_SCREENSHOT_BYTES)
    found=png_dimensions(file)
    # viewport is in CSS pixels and CDP output is in physical pixels.
    if "viewport" in metadata and "devicePixelRatio" in metadata:
        expected=tuple(math.floor(x * metadata["devicePixelRatio"] + .5) for x in metadata["viewport"])
        check(found == expected,f"Screenshot {found} does not match physical viewport {expected}")
    return file


def check_download(value,root,expected_digest):
    file=local_artifact(value,root,".blend",MAX_DOWNLOAD_BYTES)
    with file.open("rb") as stream:
        magic=stream.read(8)
        check(magic.startswith((b"BLENDER",b"\x1f\x8b",b"\x28\xb5\x2f\xfd")),
              "Download lacks a recognized native Blender file signature")
        stream.seek(0)
        signed=sha256()
        length=0
        for block in iter(lambda:stream.read(65536),b""):
            signed.update(block)
            length+=len(block)
    check(signed.hexdigest() == expected_digest,"Download bytes do not match the reported confirmed scene")
    return length


def checkpoint(raw):
    check(isinstance(raw,dict),"Missing semantic observation")
    missing=set(COMMON) - raw.keys()
    check(not missing,"Missing checkpoint fields: " + ", ".join(sorted(missing)))
    check(text(raw["session"]),"Expected a nonsecret backend session label")
    check(text(raw["document"]),"Expected a nonsecret browser document identity")
    for field in ("revision","vertices","edges","faces"):
        check(integer(raw[field]),f"Expected nonnegative integer {field}")
    for field in ("sceneSha256","meshSha256"):
        check(digest(raw[field]),f"Invalid {field}")
    check(type(raw["mirror"]) is bool,"Expected a Boolean Mirror observation")
    return raw


def same(current,previous,fields=UNCHANGED):
    changed=[f for f in fields if current[f] != previous[f]]
    check(not changed,"Unexpected change to: " + ", ".join(changed))


def add_revision(current,previous,target):
    check(current["revision"] == previous["revision"] + 1,f"{target} must confirm exactly one new revision")


def semantic(step,current,known,root):
    if step == "focus":
        check(current.get("viewportFocused") is True,"Viewport input focus was not demonstrated")
        check(current.get("mode") == "OBJECT","The initial viewport must start in object mode")
        check(current["mirror"] is False,"Fixture starts with no Mirror modifier")
        check(current["vertices"] > 0 and current["edges"] > 0 and current["faces"] > 0,
              "Fixture must include an editable mesh")
        return
    if step == "reopen":
        saved=known["download"]
        check(current["session"] != saved["session"] and current.get("freshSession") is True,
              "Reopen must use a fresh backend/session")
        check(current["document"] != saved["document"],"Reopen must create a different browser document")
        method=current.get("reopenMethod","source-start")
        if method == "source-start":
            check(current["revision"] == 0,"Fresh source session must start at revision zero")
        elif method == "browser-import":
            before=current.get("beforeImportRevision")
            check(integer(before) and before == 0 and current["revision"] == before + 1,
                  "A browser import in a fresh backend must move R0 to R1")
        else:
            raise ValueError("Unknown reopen method")
        check(current.get("sourceSha256") == saved["sceneSha256"],"Reopen source bytes do not match the download")
        same(current,saved,("mirror",*GEOMETRY))
        return
    check(current["session"] == known["focus"]["session"],"Checkpoint is from another session")
    check(current["document"] == known["focus"]["document"],"Browser navigated or reloaded instead of staying in the same document")
    if step == "edit-mode":
        check(current.get("mode") == "EDIT","Tab did not enter edit mode")
        same(current,known["focus"])
    elif step == "select-vertex":
        selection=current.get("selectedVertices")
        check(current.get("mode") == "EDIT","Vertex selection was not in edit mode")
        check(isinstance(selection,list) and len(selection) == 1 and integer(selection[0]) and
              selection[0] < current["vertices"],"Expected exactly one actual, in-range original vertex index")
        same(current,known["edit-mode"])
    elif step in ("loop-preview-cancel","loop-preview-commit"):
        check(current.get("loopPreviewVisible") is True,"No visible loop-cut guide was observed")
        same(current,known["select-vertex" if step == "loop-preview-cancel" else "cancel-loop"])
    elif step == "cancel-loop":
        check(current.get("loopPreviewVisible") is False,"Esc did not clear the loop-cut guide")
        same(current,known["loop-preview-cancel"])
    elif step == "commit-loop":
        previous=known["loop-preview-commit"]
        add_revision(current,previous,"Loop Cut")
        check(all(current[k] > previous[k] for k in ("vertices","edges","faces")),
              "Loop Cut did not increase the original point, edge and face counts")
        check(current["sceneSha256"] != previous["sceneSha256"] and current["meshSha256"] != previous["meshSha256"],
              "Loop Cut did not change saved bytes and the original mesh")
        same(current,previous,("mirror",))
    elif step == "add-mirror":
        previous=known["commit-loop"]
        add_revision(current,previous,"Mirror")
        check(current["mirror"] is True,"No unapplied Mirror modifier was observed")
        check(current["sceneSha256"] != previous["sceneSha256"],"Mirror did not alter the saved bytes")
        same(current,previous,GEOMETRY)
    elif step == "undo-mirror":
        add_revision(current,known["add-mirror"],"Undo")
        same(current,known["commit-loop"],("sceneSha256","mirror",*GEOMETRY))
    elif step == "download":
        same(current,known["undo-mirror"])
        return check_download(current.get("downloadPath"),root,current["sceneSha256"])


def check_header(record,plan):
    check(isinstance(record,dict),"Expected an observation object")
    check(type(record.get("schemaVersion")) is int and record["schemaVersion"] == SCHEMA,
          "Unsupported observation schema")
    check(record.get("planId") == plan["id"],"Observation does not belong to this plan")
    scope=record.get("scope")
    check(scope in ("exploratory","full"),"Missing/invalid observation scope")
    metadata=record.get("metadata")
    check(isinstance(metadata,dict),"Missing capture metadata")
    check(metadata.get("captureKind") in ("browser","synthetic"),"Unknown capture kind")
    check(git_sha(metadata.get("testedCommit")) and git_sha(metadata.get("mainCommit")),
          "Expected exact testedCommit and mainCommit")
    check(type(metadata.get("ui03Integrated")) is bool,"UI-03 integration state is missing")
    check(text(metadata.get("browser")) and text(metadata.get("fixture")),"Browser and fixture metadata are required")
    viewport=metadata.get("viewport")
    check(isinstance(viewport,list) and len(viewport) == 2 and all(integer(x) and x > 0 for x in viewport),
          "Expected positive CSS viewport dimensions")
    check(positive(metadata.get("devicePixelRatio")),"Expected a positive devicePixelRatio")
    steps=record.get("steps")
    check(isinstance(steps,list),"Expected a step observation list")
    order={step["id"]:i for i,step in enumerate(plan["steps"])}
    seen=-1
    by_id={}
    for step in steps:
        check(isinstance(step,dict) and isinstance(step.get("id"),str) and step["id"] in order,
              "Unknown replay step")
        ident=step["id"]
        check(order[ident]>seen,"Replay steps are duplicated or out of plan order")
        seen=order[ident]
        check(step.get("status") in ("pass","fail","blocked"),f"Invalid reported status for {ident}")
        if step["status"] != "pass":
            check(text(step.get("reason")),f"A failed or blocked step needs a reason: {ident}")
        by_id[ident]=step
    return scope,metadata,by_id


def integration_diagnostics(record,metadata,known,root,used_screenshots):
    """Check product-specific probes separately from the 11 baseline modeling steps."""
    modal_key="modalRoutingDiagnostic"
    focus_key="focusRoutingDiagnostic"
    diagnostics={}
    if modal_key not in record:
        diagnostics["modalRouting"]=dict(status="blocked",reason="No discrete repeated Ctrl+R probe supplied")
    elif "loop-preview-cancel" not in known:
        diagnostics["modalRouting"]=dict(status="blocked",reason="First loop preview is not verified")
    else:
        try:
            modal=record[modal_key]
            check(isinstance(modal,dict) and modal.get("action") == "Ctrl+R",
                  "Expected a discrete Ctrl+R during an active loop preview")
            before=checkpoint(modal.get("before"))
            after=checkpoint(modal.get("after"))
            check(before.get("loopPreviewVisible") is True and after.get("loopPreviewVisible") is True,
                  "The loop guide must remain visible across repeated Ctrl+R")
            fields=("session","document",*UNCHANGED)
            same(before,known["loop-preview-cancel"],fields)
            same(after,before,fields)
            screenshot=check_screenshot(modal.get("screenshot"),root,metadata)
            check(screenshot not in used_screenshots,"Repeated Ctrl+R must have a distinct screenshot file")
        except (OSError,ValueError,RuntimeError,OverflowError) as exc:
            diagnostics["modalRouting"]=dict(status="fail",reason=str(exc))
        else:
            diagnostics["modalRouting"]=dict(status="pass",screenshot=modal["screenshot"])

    if focus_key not in record:
        diagnostics["focusRouting"]=dict(status="blocked",reason="No text-focus Tab probe supplied")
    elif "reopen" not in known:
        diagnostics["focusRouting"]=dict(status="blocked",reason="Fresh session checkpoint is not verified")
    else:
        try:
            focus=record[focus_key]
            check(isinstance(focus,dict),"Invalid focus diagnostic")
            check(focus.get("revisionUnchanged") is True and focus.get("bytesUnchanged") is True,
                  "Text-focus probe must not write a revision or native bytes")
            rows=focus.get("observations")
            check(isinstance(rows,list),"Expected browser focus observations")
            cases=[row for row in rows if isinstance(row,dict) and
                   row.get("case") == "native text input focus, pointer over canvas"]
            if not cases:
                diagnostics["focusRouting"]=dict(status="blocked",reason="No text-input Tab observation")
                return diagnostics
            check(len(cases) == 1,"Expected one text-input focus probe with pointer on the viewport")
            case=cases[0]
            check(case.get("pointerOnCanvas") is True and text(case.get("typedValue")),
                  "Expected typed text while pointer was on the real canvas for Tab")
            before,after=case.get("before"),case.get("after")
            check(isinstance(before,dict) and isinstance(after,dict),"Expected focus before and after Tab")
            check(before.get("focus") in ("INPUT","TEXTAREA") and text(after.get("focus")),
                  "Expected native text-input focus before Tab and an observed focus afterwards")
            check(before.get("mode") in ("OBJECT","EDIT") and before["mode"] == after.get("mode"),
                  "Text-focus Tab unexpectedly changed modeling mode")
            check(before.get("document") == known["reopen"]["document"] == after.get("document"),
                  "Text-focus probe left the fresh browser document")
        except (ValueError,RuntimeError) as exc:
            diagnostics["focusRouting"]=dict(status="fail",reason=str(exc))
        else:
            diagnostics["focusRouting"]=dict(status="pass")
    return diagnostics


def verify(record,plan,root):
    scope,metadata,entries=check_header(record,plan)
    known={}
    used_screenshots=set()
    results=[]
    issues=[]
    for rule in plan["steps"]:
        ident=rule["id"]
        entry=entries.get(ident)
        reported=entry["status"] if entry else None
        missing=[dep for dep in rule["requires"] if dep not in known]
        result=dict(id=ident,status="blocked",reportedStatus=reported)
        if missing:
            result["reason"]="Dependencies not verified: " + ", ".join(missing)
            if entry and reported != "pass":
                result["reportedReason"]=entry["reason"]
        elif not entry:
            result["reason"]="No observation was supplied"
        elif reported != "pass":
            result.update(status=reported,reason=entry["reason"])
        else:
            try:
                current=checkpoint(entry.get("observed"))
                screenshot=check_screenshot(entry.get("screenshot"),root,metadata)
                if scope == "full" and metadata["captureKind"] == "browser":
                    check(screenshot not in used_screenshots,"A prior step already used this screenshot file")
                length=semantic(ident,current,known,root)
            except (OSError,ValueError,RuntimeError,OverflowError) as exc:
                result.update(status="fail",reason=str(exc))
            else:
                known[ident]=current
                used_screenshots.add(screenshot)
                result.update(status="pass",screenshot=entry["screenshot"])
                result["checkpoint"]={key:current[key] for key in COMMON}
                if length is not None:
                    result["downloadBytes"]=length
        results.append(result)

    diagnostics=integration_diagnostics(record,metadata,known,root,used_screenshots)
    formal=(metadata["captureKind"] == "browser" and metadata["ui03Integrated"] and
            metadata["testedCommit"] == metadata["mainCommit"])
    if not formal:
        issues.append("Full browser acceptance requires a browser run on the observed main commit with UI-03 integrated.")
    counts={name:sum(r["status"] == name for r in results) for name in ("pass","fail","blocked")}
    if scope == "full":
        issues.extend(f"{key}: {entry['reason']}" for key,entry in diagnostics.items() if entry["status"] != "pass")
    diagnostic_fail=any(entry["status"] == "fail" for entry in diagnostics.values())
    all_diagnostics=all(entry["status"] == "pass" for entry in diagnostics.values())
    if scope == "exploratory":
        status="EXPLORATORY"
    elif counts["fail"] or (formal and diagnostic_fail):
        status="FAIL"
    elif not formal or counts["blocked"] or not all_diagnostics:
        status="BLOCKED"
    else:
        status="PASS"
    return dict(schemaVersion=SCHEMA,planId=plan["id"],scope=scope,status=status,
                fullPassed=status == "PASS",counts=counts,issues=issues,steps=results,diagnostics=diagnostics)


def main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("observations",type=Path)
    args=parser.parse_args(argv)
    try:
        root=args.observations.resolve().parent
        outcome=verify(read_document(args.observations),read_document(PLAN),root)
    except (OSError,ValueError,RuntimeError,OverflowError) as exc:
        outcome=dict(schemaVersion=SCHEMA,status="INVALID",fullPassed=False,issues=[str(exc)],steps=[])
    print(json.dumps(outcome,ensure_ascii=False,allow_nan=False,indent=2))
    return {"PASS":0,"FAIL":1,"BLOCKED":2,"EXPLORATORY":2,"INVALID":2}[outcome["status"]]


if __name__ == "__main__":
    sys.exit(main())
