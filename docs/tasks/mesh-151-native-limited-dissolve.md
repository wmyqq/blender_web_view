# MESH-151 · Native Limited Dissolve (`dissolve_limited`)

- Issue: [#518](https://github.com/wmyqq/blender_web_view/issues/518)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.dissolve_limited`.
- Scope: isolated leaf under `server/modules/mesh-151/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

```json
{"face_ids":[0],"angle_degrees":180.0,"use_dissolve_boundaries":false,"delimit":["NORMAL","MATERIAL","SEAM","SHARP","UV"]}
```

The adapter validates a unique visible face selection, an angle in 0–180 degrees, a boolean boundary flag, and a duplicate-free delimiter list from Blender's `NORMAL`, `MATERIAL`, `SEAM`, `SHARP`, `UV` enums. It enters face-select mode and invokes the native operator once with radians conversion. Blender owns topology and attribute changes; this leaf does not reimplement MESH-07's BMesh `dissolve_limit` and does not migrate attributes. The test runs an independent native Blender oracle from the same `.blend` and compares counts, coordinate-key topology, UV, materials, hidden state, and selection after save/reopen.

Malformed/stale/hidden selections, active viewport modifiers, custom normals, shape keys, non-finite/coincident coordinates, and oversized meshes are rejected before Edit Mode.

## De-duplication

MESH-07 and MESH-10 use BMesh limited dissolve/preview; this leaf is only the native `bpy.ops.mesh.dissolve_limited` adapter. It does not touch shared CORE files or collaborator MESH-120–123.

## Evidence

Blender 4.3.2 native oracle parity, guards/no-write, `.blend` save/reopen, py_compile, node --check, App sanity, and Vite build.
