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

## Command

```sh
BLENDER_BIN=blender node --test test/modules/sculpt-01/native-probe.test.mjs
```

## Scope and next step

The leaf does not modify `src/App.vue`, `src/viewport.js`, `server/index.mjs`,
`server/worker.py`, or public API. The next subsection must use a safe real
`VIEW_3D` screen/region (not a fabricated background override) to test stroke
initialisation, ray hit and fixed samples. If that cannot be established, keep
the reproducible limitation evidence and do not claim production Sculpt.
