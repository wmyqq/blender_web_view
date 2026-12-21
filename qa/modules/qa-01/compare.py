#!/usr/bin/env python3
"""Compare QA-01 UI evidence, without alignment, cropping, or resizing.

Pillow is an optional QA-only PNG decoder; this module is not used by Blender
Link itself. A synthetic control cannot establish native-to-web parity.
"""
import argparse
from hashlib import sha256
import json
import math
import re
from pathlib import Path
import struct
import sys

SCHEMA = 1
COORDINATES = "client-physical-top-left-half-open"
KINDS = ("native-gui", "web-browser", "synthetic")
SCALES = ("dpi", "displayScale", "uiScale", "devicePixelRatio", "browserZoom")
MAX_PIXELS = 16_777_216
PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
PNG_COLOR_FIELDS = ("icc_profile", "gamma", "srgb", "chromaticity")


def positive(value):
    if type(value) not in (int, float):
        return False
    try:
        return math.isfinite(value) and value > 0
    except OverflowError:
        return False


def size(value):
    return isinstance(value,list) and len(value) == 2 and all(type(x) is int and x > 0 for x in value)


def nonempty(value):
    return isinstance(value,str) and bool(value.strip())


def valid_layout_state(value):
    return isinstance(value,dict) and all(nonempty(value.get(k)) for k in ("workspace","screen","case"))


def same_json(a,b):
    if isinstance(a,dict) and isinstance(b,dict):
        return a.keys() == b.keys() and all(same_json(a[key],b[key]) for key in a)
    if isinstance(a,list) and isinstance(b,list):
        return len(a) == len(b) and all(same_json(x,y) for x,y in zip(a,b))
    if type(a) in (int,float) and type(b) in (int,float):
        return a == b
    return type(a) is type(b) and a == b


def reason(code, field, reference=None, candidate=None):
    return dict(code=code,field=field,reference=reference,candidate=candidate)


def unique(pairs):
    obj={}
    for key,value in pairs:
        if key in obj:
            raise ValueError(f"Duplicate JSON key: {key}")
        obj[key]=value
    return obj


def parse_float(text):
    value=float(text)
    if not math.isfinite(value):
        raise ValueError("Nonfinite JSON number")
    return value


def reject_constant(_):
    raise ValueError("Nonfinite JSON constant")


def read_metadata(path):
    with open(path,encoding="utf-8") as file:
        metadata=json.load(file,object_pairs_hook=unique,parse_float=parse_float,parse_constant=reject_constant)
    if not isinstance(metadata,dict):
        raise ValueError("Expected a capture metadata object")
    return metadata


def read_png(path, Image, hash_capture=False):
    # Verify RGB/RGBA 8-bit source before Pillow can silently reduce 16-bit RGB.
    with open(path,"rb") as file:
        header=file.read(29)
        if (len(header) != 29 or header[:8] != PNG_MAGIC or
                header[8:16] != b"\x00\x00\x00\rIHDR"):
            raise ValueError("Expected a PNG image")
        width,height,depth,color=struct.unpack(">IIBB",header[16:26])
        if depth != 8 or color not in (2,6):
            raise ValueError("Expected an 8-bit RGB or RGBA PNG")
        if not width or not height or width*height > MAX_PIXELS:
            raise ValueError("Capture is empty or exceeds the supported dimensions")
        digest=None
        if hash_capture:
            file.seek(0)
            hasher=sha256()
            for block in iter(lambda:file.read(65536),b""):
                hasher.update(block)
            digest=hasher.hexdigest()
        file.seek(0)
        with Image.open(file) as image:
            if image.format != "PNG" or image.n_frames != 1 or image.size != (width,height):
                raise ValueError("Expected one PNG image matching its header")
            rgba=image.convert("RGBA")
            color_tags=tuple(image.info.get(k) for k in PNG_COLOR_FIELDS)
    return rgba,color_tags,digest


def region_table(metadata):
    if metadata.get("schemaVersion") != SCHEMA or type(metadata.get("schemaVersion")) is not int:
        return None,"missing or unsupported schema version"
    if metadata.get("coordinateSpace") != COORDINATES:
        return None,"coordinates are not normalized physical client pixels"
    if not size(metadata.get("clientSize")):
        return None,"physical client size unavailable"
    regions=metadata.get("regions")
    if not isinstance(regions,list) or not regions:
        return None,"no captured semantic regions"
    width,height=metadata["clientSize"]
    table={}
    for index,region in enumerate(regions):
        if not isinstance(region,dict) or (region.keys() - {"id","role","rect","state"}):
            return None,f"invalid region descriptor at index {index}"
        ident,role,rect=region.get("id"),region.get("role"),region.get("rect")
        if not nonempty(ident) or ident in table or not nonempty(role):
            return None,f"missing/duplicate region ID or role at index {index}"
        if not isinstance(rect,list) or len(rect) != 4 or not all(type(x) is int for x in rect):
            return None,f"invalid rectangle for region {ident}"
        x,y,w,h=rect
        if x < 0 or y < 0 or w <= 0 or h <= 0 or x+w > width or y+h > height:
            return None,f"rectangle outside client area for region {ident}"
        state=region.get("state",{})
        if not isinstance(state,dict):
            return None,f"invalid state for region {ident}"
        table[ident]=dict(role=role,rect=rect,state=state)
    return table,None


def compare_regions(reference,candidate):
    if reference is None or candidate is None:
        return dict(status="unavailable",differenceCount=None,differences=[])
    found=[]
    common=reference.keys() & candidate.keys()
    orders=([k for k in reference if k in common],[k for k in candidate if k in common])
    if orders[0] != orders[1]:
        found.append(dict(kind="order",id=None,reference=orders[0],candidate=orders[1]))
    for ident in sorted(reference.keys() | candidate.keys()):
        left,right=reference.get(ident),candidate.get(ident)
        if left is None or right is None:
            found.append(dict(kind="missing",id=ident,reference=left,candidate=right))
            continue
        if left["rect"] != right["rect"]:
            found.append(dict(kind="rectangle",id=ident,reference=left["rect"],candidate=right["rect"],
                              delta=[b-a for a,b in zip(left["rect"],right["rect"])]))
        for key in ("role","state"):
            if not same_json(left[key],right[key]):
                found.append(dict(kind=key,id=ident,reference=left[key],candidate=right[key]))
    return dict(status="different" if found else "equal",differenceCount=len(found),differences=found)


def compare_pixels(reference,candidate,ImageChops):
    left=list(reference.size) if reference is not None else None
    right=list(candidate.size) if candidate is not None else None
    result=dict(status="unavailable",referenceSize=left,candidateSize=right,comparedPixels=None,
                differenceCount=None,maxChannelDelta=None,bbox=None)
    if left is None or right is None or left != right:
        return result,None
    bands=ImageChops.difference(reference,candidate).split()
    # Combine all four channels so alpha-only changes and RGB changes at
    # unchanged alpha are both counted; Pillow RGBA getbbox alone is not enough.
    mask=bands[0]
    for band in bands[1:]:
        mask=ImageChops.lighter(mask,band)
    count=sum(mask.histogram()[1:])
    box=mask.getbbox()
    result.update(status="different" if count else "equal",comparedPixels=left[0]*left[1],
                  differenceCount=count,maxChannelDelta=[band.getextrema()[1] for band in bands],
                  bbox=list(box) if box else None)
    return result,mask


def evidence_gates(left,right,reference,candidate,colors_left,colors_right,initial):
    reasons=list(initial)
    kinds=(left.get("captureKind"),right.get("captureKind"))
    synthetic=kinds == ("synthetic","synthetic")
    native=kinds == ("native-gui","web-browser")
    scope="synthetic" if synthetic else "native-web" if native else "unverified"
    if not (synthetic or native):
        reasons.append(reason("capture-kind","captureKind",*kinds))
    for side,metadata in (("reference",left),("candidate",right)):
        of_schema=metadata.get("schemaVersion")
        if type(of_schema) is not int or of_schema != SCHEMA:
            reasons.append(reason("metadata-schema",f"{side}.schemaVersion",of_schema,SCHEMA))
    if not synthetic:
        builds=(left.get("buildHash"),right.get("buildHash"))
        if not all(nonempty(x) and x.strip().lower() != "unknown" for x in builds):
            reasons.append(reason("build-hash-missing","buildHash",*builds))
        elif builds[0] != builds[1]:
            reasons.append(reason("build-hash-mismatch","buildHash",*builds))
    for key,validate in (("clientSize",size), *((name,positive) for name in SCALES),
                         ("layoutState",valid_layout_state)):
        a,b=left.get(key),right.get(key)
        if not (validate(a) and validate(b)):
            reasons.append(reason("evidence-missing-or-invalid",key,a,b))
        elif not same_json(a,b):
            reasons.append(reason("evidence-mismatch",key,a,b))
    for key,expected in (("coordinateSpace",COORDINATES),("colorSpace","sRGB")):
        a,b=left.get(key),right.get(key)
        if a != expected or b != expected:
            reasons.append(reason("capture-space-unverified",key,a,b))
    if reference is not None and candidate is not None:
        if reference.size != candidate.size:
            reasons.append(reason("png-size-mismatch","pngSize",list(reference.size),list(candidate.size)))
        for side,metadata,image in (("reference",left,reference),("candidate",right,candidate)):
            if metadata.get("clientSize") != list(image.size):
                reasons.append(reason("png-client-size-mismatch",f"{side}.clientSize",
                                      metadata.get("clientSize"),list(image.size)))
        if colors_left != colors_right:
            reasons.append(reason("png-color-tags-mismatch","pngColorTags"))
    else:
        reasons.append(reason("pixel-unavailable","png"))
    return scope,reasons


def report(initial,left,right,reference,candidate,colors_left,colors_right,ImageChops):
    scope,reasons=evidence_gates(left,right,reference,candidate,colors_left,colors_right,initial)
    a,a_err=region_table(left)
    b,b_err=region_table(right)
    if a_err or b_err:
        reasons.append(reason("structure-unavailable","regions",a_err,b_err))
    structure=compare_regions(a,b)
    pixel,mask=compare_pixels(reference,candidate,ImageChops)
    pixel["observedOnly"]=structure["observedOnly"]=bool(reasons)
    if reasons:
        status,parity="UNVERIFIED","UNVERIFIED"
    else:
        different=pixel["status"] == "different" or structure["status"] == "different"
        if scope == "synthetic":
            status="SYNTHETIC_DIFFERENT" if different else "SYNTHETIC_MATCH"
            parity="UNVERIFIED"
        else:
            status="DIFFERENT" if different else "PASS"
            parity="FAIL" if different else "PASS"
    return dict(schemaVersion=SCHEMA,status=status,scope=scope,nativeParity=parity,
                gates=dict(comparable=not reasons,reasons=reasons),pixel=pixel,structure=structure),mask


def main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference_png")
    parser.add_argument("reference_json")
    parser.add_argument("candidate_png")
    parser.add_argument("candidate_json")
    parser.add_argument("--diff-png",type=Path,
                        help="Optional new transparent PNG mask: red pixels show observed RGBA changes")
    args=parser.parse_args(argv)
    try:
        from PIL import Image,ImageChops
    except ImportError:
        print(json.dumps(dict(schemaVersion=SCHEMA,status="INVALID",scope="unverified",nativeParity="UNVERIFIED",
            gates=dict(comparable=False,reasons=[reason("missing-qa-dependency","Pillow")]),
            pixel=None,structure=None),indent=2))
        return 2

    initial,meta,images,colors=[],{}, {}, {}
    for side in ("reference","candidate"):
        try:
            meta[side]=read_metadata(getattr(args,f"{side}_json"))
        except (OSError,ValueError,RecursionError) as exc:
            initial.append(reason("metadata-unavailable",f"{side}.json",str(exc)))
            meta[side]={}
        try:
            wants_digest="pngSha256" in meta[side]
            images[side],colors[side],digest=read_png(getattr(args,f"{side}_png"),Image,wants_digest)
            if wants_digest:
                stated=meta[side]["pngSha256"]
                if not isinstance(stated,str) or not re.fullmatch(r"[0-9a-f]{64}",stated) or stated != digest:
                    initial.append(reason("png-digest-mismatch",f"{side}.pngSha256",stated,digest))
        except (OSError,ValueError,Image.DecompressionBombError) as exc:
            initial.append(reason("image-unavailable",f"{side}.png",str(exc)))
            images[side],colors[side]=None,None
    captured,mask=report(initial,meta["reference"],meta["candidate"],images["reference"],images["candidate"],
                         colors["reference"],colors["candidate"],ImageChops)
    if args.diff_png is not None and mask is not None:
        try:
            heat=Image.new("RGBA",mask.size,(255,0,0,0))
            heat.putalpha(mask.point([0]+[255]*255))
            with args.diff_png.open("xb") as file:
                heat.save(file,format="PNG")
        except OSError as exc:
            captured["status"]="INVALID"
            captured["nativeParity"]="UNVERIFIED"
            captured["gates"]["comparable"]=False
            captured["gates"]["reasons"].append(reason("diff-output-unavailable","diffPng",str(exc)))
    print(json.dumps(captured,ensure_ascii=False,allow_nan=False,indent=2))
    return {"PASS":0,"DIFFERENT":1,"UNVERIFIED":2,"SYNTHETIC_MATCH":0,
            "SYNTHETIC_DIFFERENT":1,"INVALID":2}[captured["status"]]


if __name__ == "__main__":
    sys.exit(main())
