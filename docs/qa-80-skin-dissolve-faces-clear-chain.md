# QA-80 · Skin Add → Dissolve Faces → Skin Clear

## Scope

QA-80 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-119 native Dissolve Faces, and MESH-159 Skin CustomData Clear. It is intentionally isolated from production adapters and shared CORE. QA-48/50 cover Skin with destructive delete leaves; QA-79 covers Skin with Edge Ring selection. This card covers the distinct two-triangle dissolve lifecycle.

## Fixture and expected result

The fixture is a visible quad represented by two adjacent triangles (`4/5/2/6` vertices/edges/faces/loops), with two material slots, matching material/smooth state, one seam and one vertex group. MESH-119's explicit contract rejects UV and color layers, so this boundary is recorded rather than faking UV coverage. An unrelated triangle object is included.

MESH-158 adds Skin to `[0,1,2]`; MESH-119 dissolves face IDs `[0,1]` through native `bpy.ops.mesh.dissolve_faces(use_verts=False)`, producing `4/4/1/4`; MESH-159 clears Skin with `[0,1,2,3]`. Skin rows are `4 → 4 → 0`. Coordinates, materials, seam, vertex-group assignments, hidden state and unrelated object identity remain stable except for the expected shared-edge/face topology change.

## Evidence gates

- `chain`: adapter lifecycle and middle/final `.blend` saves.
- `oracle`: equivalent Blender 4.3.2 native operations and saves.
- `compare`: coordinate-key topology/material/seam/group/Skin/hidden identity; UV is intentionally out of scope because MESH-119 rejects UV layers.
- `stale`: invalid, duplicate and stale Add/Dissolve/Clear IDs zero-write.
- `inspect`: saved middle/final states reopen with `4/4/1/4` and Skin rows `4`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build and `git diff --check` are required. No production adapter, shared CORE or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
