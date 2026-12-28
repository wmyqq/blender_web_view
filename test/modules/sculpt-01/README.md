# SCULPT-01 · S0 原生雕刻笔划可行性验证

This leaf is a capability probe only. It does not simulate a brush, modify
`App.vue`, change the public worker/API, or claim Sculpt mode is implemented.
The probe enters and exits native Sculpt mode, records the background
`bpy.ops.sculpt.brush_stroke.poll()` result, enumerates any real `VIEW_3D`
window/region, and records whether the mesh topology/coordinate digest remained
unchanged. It does not save or rewrite a `.blend` file in this subsection.

Run the first section with:

```sh
BLENDER_BIN=blender node --test test/modules/sculpt-01/native-probe.test.mjs
```

The expected 4.3.2 background result has `sculptMode: "SCULPT"`,
`afterMode: "OBJECT"`, `strokeAttempted: false`, `meshUnchanged: true`, and
`hasView3DWindow: false`. That is a context limitation, not a conclusion that
native strokes are impossible. A
future S0 section must use a safe real `VIEW_3D` context before attempting a
stroke, and must retain cancel/undo evidence.

Scope is intentionally limited to `test/modules/sculpt-01/` and its handoff
record. It is not a production feature or a replacement for native Blender
UI execution.
