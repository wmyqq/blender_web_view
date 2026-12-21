"""Capture the raw Blender client in a dedicated GUI session, or emit a headless build probe."""
import argparse
import hashlib
import math
import os
from pathlib import Path
import platform
import shutil
import struct
import sys
import tempfile
import time
from collections import defaultdict
import json

import bpy
import gpu


TARGET = {"version": "5.3.1", "buildHash": "6dba84d904e6"}
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


def save_json(path, value):
    text = json.dumps(value, ensure_ascii=False, allow_nan=False, indent=2) + "\n"
    with path.open("x", encoding="utf-8") as stream:
        stream.write(text)


def installed():
    raw_hash = bpy.app.build_hash
    hash_ = raw_hash.decode("ascii", "replace") if isinstance(raw_hash, bytes) else str(raw_hash)
    if not (7 <= len(hash_) <= 64 and all(c in "0123456789abcdef" for c in hash_.lower())):
        hash_ = None
    return {
        "version": bpy.app.version_string,
        "buildHash": hash_,
        "background": bpy.app.background,
        "os": platform.system(),
        "architecture": platform.machine(),
        "displayEnvironmentPresent": bool(os.environ.get("DISPLAY") or os.environ.get("WAYLAND_DISPLAY")),
    }


def unavailable(reason, evidence=None):
    return {
        "schemaVersion": 1, "status": "unverified", "reason": reason,
        "target": TARGET, "installed": installed(), "nativeScreenshot": None,
        "matchedWebCandidate": None, "pixelParityVerified": False,
        **({"evidence": evidence} if evidence is not None else {}),
    }


def png_size(path):
    with path.open("rb") as stream:
        prefix = stream.read(24)
    if len(prefix) != 24 or prefix[:8] != PNG_SIGNATURE or prefix[8:16] != b"\0\0\0\rIHDR":
        raise ValueError("Screenshot is not a PNG with a valid IHDR")
    width, height = struct.unpack(">II", prefix[16:24])
    if width == 0 or height == 0:
        raise ValueError("Screenshot pixel size is empty")
    return width, height


def physical_rect(x, y, w, h, logical_height, ratio, dims):
    """Blender bottom-left client bounds to top-left physical half-open bounds."""
    l, r = round(x * ratio), round((x + w) * ratio)
    t, b = round((logical_height - y - h) * ratio), round((logical_height - y) * ratio)
    if min(l, t) < 0 or max(r - dims[0], b - dims[1]) > 0 or r <= l or b <= t:
        raise ValueError("Blender area/region rectangle is outside the captured client")
    return [l, t, r - l, b - t]


def sorting_key(item):
    return (-item.y - item.height, item.x, item.type, -item.width, -item.height)


def regions(window, ratio, dims):
    areas = defaultdict(int)
    result = []
    for area in sorted(window.screen.areas, key=sorting_key):
        a_type = area.type
        area_id = f"area:{a_type}:{areas[a_type]}"
        areas[a_type] += 1
        state = {"uiType": area.ui_type}
        if a_type == "VIEW_3D":
            space = area.spaces.active
            state["projection"] = space.region_3d.view_perspective
            state["shading"] = space.shading.type
            state["showOverlays"] = bool(space.overlay.show_overlays)
        result.append({
            "id": area_id, "role": f"area:{a_type}", "state": state,
            "rect": physical_rect(area.x, area.y, area.width, area.height, window.height, ratio, dims),
        })
        by_type = defaultdict(int)
        for region in sorted(area.regions, key=sorting_key):
            if region.width <= 0 or region.height <= 0:
                continue
            r_type = region.type
            result.append({
                "id": f"{area_id}/region:{r_type}:{by_type[r_type]}", "role": f"region:{r_type}",
                "rect": physical_rect(region.x, region.y, region.width, region.height, window.height, ratio, dims),
            })
            by_type[r_type] += 1
    return result


def record_gpu():
    platform_api = gpu.platform
    result = {
        label: str(method()) for label, method in (
            ("backend", platform_api.backend_type_get),
            ("deviceType", platform_api.device_type_get),
            ("renderer", platform_api.renderer_get),
            ("vendor", platform_api.vendor_get),
            ("version", platform_api.version_get),
        )
    }
    renderer = result["renderer"].lower()
    result["renderingClass"] = (
        "software" if any(x in renderer for x in ("llvmpipe", "softpipe", "swiftshader", "software"))
        else "unknown-not-certified-native"
    )
    return result


def capture(window, args):
    logical = (window.width, window.height)
    if min(logical) <= 0:
        raise ValueError("Blender client dimensions are unavailable")
    display_device = window.scene.display_settings.display_device
    if display_device.lower() != "srgb":
        raise ValueError("Native capture requires Blender display device sRGB")
    with tempfile.TemporaryDirectory(prefix="qa01-blender-screen-") as directory:
        # The operator writes only a fresh temporary file. Reuse of an output
        # path is refused, and raw pixels are never rescaled or cropped here.
        stage = Path(directory) / "raw-client.png"
        with bpy.context.temp_override(window=window):
            result = bpy.ops.screen.screenshot(filepath=str(stage), check_existing=False, hide_props_region=False)
        if "FINISHED" not in result:
            raise RuntimeError("Blender screen.screenshot did not finish")
        dims = png_size(stage)
        if dims != tuple(args.client_px):
            raise ValueError(f"Raw client bitmap is {dims}, not requested {tuple(args.client_px)}")
        rx, ry = dims[0]/logical[0], dims[1]/logical[1]
        if not math.isclose(rx, ry, rel_tol=1e-7):
            raise ValueError("Screen client UI coordinates and PNG disagree on scale")
        capture_rects = regions(window, rx, dims)
        if not capture_rects:
            raise ValueError("No native Area/Region measurements were captured")
        preferences = bpy.context.preferences
        env = installed()
        env.update({
            "targetBuildMatch": env["version"] == TARGET["version"] and env["buildHash"] == TARGET["buildHash"],
            "windowBackend": "X11" if os.environ.get("DISPLAY") and not os.environ.get("WAYLAND_DISPLAY") else "not-verified",
            "blenderWindowCoordinates": list(logical),
            "measuredPixelRatioXY": [rx, ry],
            "theme": preferences.themes[0].name if preferences.themes else None,
            "blenderPixelSizePreference": preferences.system.pixel_size,
            "sceneDisplayDevice": display_device,
            "scene": window.scene.name, "frame": window.scene.frame_current,
            "activeObjectMode": window.view_layer.objects.active.mode if window.view_layer.objects.active else None,
            "gpu": record_gpu(),
        })
        metadata = {
            "schemaVersion": 1, "status": "captured-not-compared", "captureKind": "native-gui",
            "buildHash": env["buildHash"], "blenderVersion": env["version"],
            "pngSha256": hashlib.sha256(stage.read_bytes()).hexdigest(),
            "clientSize": list(dims), "dpi": preferences.system.dpi,
            "displayScale": args.display_scale, "uiScale": preferences.system.ui_scale,
            "devicePixelRatio": rx, "browserZoom": 1,
            "coordinateSpace": "client-physical-top-left-half-open", "colorSpace": "sRGB",
            "layoutState": {"workspace": window.workspace.name, "screen": window.screen.name, "case": args.case},
            "regions": capture_rects, "nativeEnvironment": env, "pixelParityVerified": False,
        }
        with stage.open("rb") as source, args.png.open("xb") as output:
            shutil.copyfileobj(source, output)
        save_json(args.metadata, metadata)
        print(f"QA-01 captured a native {dims[0]}×{dims[1]} client; no web comparison performed")


def main():
    if "--" not in sys.argv:
        raise SystemExit("Pass QA options after Blender's -- separator")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--metadata", type=Path, required=True)
    parser.add_argument("--probe-only", action="store_true")
    parser.add_argument("--png", type=Path)
    parser.add_argument("--workspace", default="Layout")
    parser.add_argument("--case", default="factory-default")
    parser.add_argument("--display-scale", type=float)
    parser.add_argument("--client-px", nargs=2, type=int, metavar=("WIDTH", "HEIGHT"))
    parser.add_argument("--delay", type=float, default=5.0)
    parser.add_argument("--quit", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if args.metadata.suffix.lower() != ".json" or args.metadata.exists():
        parser.error("--metadata must be a new .json output (existing files are never overwritten)")
    if args.probe_only or bpy.app.background:
        save_json(args.metadata, unavailable("Native framebuffer capture was not attempted in build-probe/headless mode"))
        return
    if (
        args.png is None or args.png.suffix.lower() != ".png" or args.png.exists() or
        not args.client_px or min(args.client_px) <= 0 or args.display_scale is None or
        not math.isfinite(args.display_scale) or args.display_scale <= 0 or
        not math.isfinite(args.delay) or args.delay < 1
    ):
        parser.error("GUI capture needs a new PNG output, positive physical --client-px and --display-scale, and delay >= 1")
    requested = bpy.data.workspaces.get(args.workspace)
    if requested is None:
        parser.error("Unknown workspace")
    bpy.context.preferences.view.show_splash = False
    switch_at = None

    def acquire():
        nonlocal switch_at
        try:
            windows = list(bpy.context.window_manager.windows)
            if len(windows) != 1:
                raise ValueError("Start an isolated Blender instance with one visible client")
            window = windows[0]
            if switch_at is None:
                window.workspace = requested
                switch_at = time.monotonic()
                return args.delay
            if window.workspace != requested:
                raise ValueError("Requested workspace did not become active")
            capture(window, args)
        except Exception as error:
            if not args.metadata.exists():
                save_json(args.metadata, unavailable(f"Native capture failed: {type(error).__name__}: {error}"))
            print(f"QA-01 native capture not verified: {error}", file=sys.stderr)
        if args.quit:
            bpy.ops.wm.quit_blender()
        return None

    bpy.app.timers.register(acquire, first_interval=args.delay)


if __name__ == "__main__":
    main()
