# QA-82 · Skin Add → Make Edge/Face → Skin Clear

## Scope

QA-82 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-117 native Make Edge/Face and MESH-159 Skin CustomData Clear. The collaborator-owned MESH-117 production branch remains untouched; this card adds only isolated QA fixtures/docs. QA-80/81 cover Dissolve Faces/Edges on existing triangles; QA-82 covers creating a face from a loose edge cycle.

## Fixture and expected result

The fixture starts with one visible closed cycle of four loose edges and no faces (`4/4/0/0` vertices/edges/faces/loops), two material slots, one seam, a vertex group and an unrelated triangle object. MESH-158 adds Skin to `[0,1,2]`. MESH-117 creates a face from edge IDs `[0,1,2,3]` through native `bpy.ops.mesh.edge_face_add`, producing `4/4/1/4`; MESH-159 clears Skin with `[0,1,2,3]`. Skin rows are `4 → 4 → 0`.

Coordinates, materials, seam, vertex-group assignments, hidden state and unrelated object identity remain stable except for the expected new face/loops. There are no face loops before Make Edge/Face, so UV/color coverage is not fabricated.

## Evidence gates

- `chain`: adapter lifecycle and middle/final `.blend` saves.
- `oracle`: equivalent Blender 4.3.2 native operations and saves.
- `compare`: coordinate-key topology/material/seam/group/Skin/hidden identity.
- `stale`: invalid, duplicate and stale Add/Make/Clear IDs zero-write.
- `inspect`: saved middle/final states reopen with `4/4/1/4` and Skin rows `4`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build and `git diff --check` are required. No production adapter, shared CORE or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
