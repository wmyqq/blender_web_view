"""Read real factory-startup Blender UV Editing Area/Region geometry.
Headless stored screen data; not a live native GUI screenshot or focus test.
"""
import json

import bpy


def area_rect(area):
    return {"type":area.type,"uiType":area.ui_type,"x":area.x,"y":area.y,
            "width":area.width,"height":area.height,
            "regions":[{"type":r.type,"x":r.x,"y":r.y,"width":r.width,"height":r.height} for r in area.regions]}


workspace=bpy.data.workspaces.get("UV Editing")
assert workspace and workspace.screens
screen=workspace.screens[0]
areas=[area_rect(a) for a in screen.areas]
uv=next(a for a in areas if a["type"]=="IMAGE_EDITOR" and a["uiType"]=="UV")
viewport=next(a for a in areas if a["type"]=="VIEW_3D")
assert uv["x"]<viewport["x"] and uv["y"]==viewport["y"] and uv["height"]==viewport["height"]
assert uv["width"]>0 and viewport["width"]>0
seam=viewport["x"]-(uv["x"]+uv["width"])
assert seam>=0
editors_width=uv["width"]+viewport["width"]+seam
ratio=uv["width"]/(uv["width"]+viewport["width"])
for area in (uv,viewport):
    assert any(r["type"]=="WINDOW" and r["width"]>0 and r["height"]>0 for r in area["regions"])
    assert any(r["type"]=="HEADER" and r["height"]>0 for r in area["regions"])
evidence={"version":bpy.app.version_string,"buildHash":bpy.app.build_hash.decode(errors="replace"),
          "workspace":workspace.name,"screen":screen.name,"uv":uv,"viewport":viewport,
          "areas":areas,"editorWidth":editors_width,"editorHeight":uv["height"],"seam":seam,
          "ratio":ratio,"currentWindowSize":[bpy.context.window.width,bpy.context.window.height] if bpy.context.window else None}
print("UI30_NATIVE_EVIDENCE "+json.dumps(evidence,ensure_ascii=False,sort_keys=True))
