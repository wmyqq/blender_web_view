# SCULPT-01 · S0 原生雕刻笔划可行性验证

Dot-ID: `083958448a01130d6f38c4b018114dbb5d120984fb34468e1857d4979d98f01a~6b23c40e0f0083eabf43ddb50139c524`

Issue: https://github.com/wmyqq/blender_web_view/issues/417

Branch: `work/sculpt-01-native-stroke-probe`

## 首小节已完成

`test/modules/sculpt-01/native_probe.py` runs Blender 4.3.2 with factory
startup, creates an isolated quad Mesh, enters and exits Sculpt Mode, records
`bpy.ops.sculpt.brush_stroke.poll()` and the available area/region context, and
compares a topology/coordinate digest before and after. It deliberately does
not fabricate a `VIEW_3D` override in background mode and does not send a
stroke. Therefore a headless `poll=False` is recorded as a context limitation,
not as evidence that native Sculpt is impossible.

## 第二小节已完成

`test/modules/sculpt-01/screen_context_probe.py` inspects the factory
Window/Screen definition without inventing a background `VIEW_3D` override or
calling `brush_stroke`. Blender 4.3.2 exposes one `VIEW_3D` area with a positive
`WINDOW` region, but the event context still has `area=None` and `region=None`;
the native poll remains `False`. The mesh digest is unchanged and
`strokeAttempted` remains `False`. This is a reproducible context boundary, not
a claim that native Sculpt strokes cannot work in an interactive window.

## 第三小节已完成

`test/modules/sculpt-01/context-poll-matrix.py` uses Blender's official
`bpy.context.temp_override` with the actual factory Window/Screen, `VIEW_3D`
Area and `WINDOW` Region, but only reads `brush_stroke.poll()` and never calls
the stroke operator. All three safe combinations produce `VIEW_3D/WINDOW`
context, active Sculpt mode and sculpt settings, yet the native poll remains
`False`; the mesh digest remains unchanged. This proves that the available
background screen objects are not sufficient to establish an interactive
Sculpt event context. No production Sculpt claim is made.

## Verification

`BLENDER_BIN=blender node --test test/modules/sculpt-01/*.test.mjs` -> 3/3 PASS
on Blender 4.3.2. Python compilation and `git diff --check` also pass.

## Scope

The leaf does not modify `src/App.vue`, `src/viewport.js`,
`server/index.mjs`, `server/worker.py`, or public API. The evidence is
validation-only and keeps stroke invocation disabled until a real displayed
Blender window/event loop can be established.
