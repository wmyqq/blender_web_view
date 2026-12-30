# QA-83 · Skin Add → Flip Normals → Skin Clear

## Scope

QA-83 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-107 native Flip Normals and MESH-159 Skin CustomData Clear. It is isolated from production adapters and shared CORE. QA-79–82 cover selection, dissolve and face-creation lifecycles; this card covers the distinct winding-only operation.

## Fixture and expected result

A visible cube (`8/12/6/24` vertices/edges/faces/loops) carries two material slots, one seam and one vertex group; an unrelated triangle object is included. MESH-158 adds Skin to `[0,1,2]`. MESH-107 flips face ID `[0]` through native `bpy.ops.mesh.flip_normals`, reversing only that face's directed winding while counts, coordinates, topology, materials, seam, group, hidden state and Skin rows remain stable. MESH-159 clears Skin with `[0,1,2,3,4,5,6,7]`. Skin rows are `8 → 8 → 0`.

## Evidence gates

- `chain`: adapter lifecycle and middle/final `.blend` saves; directed cycle reversal is asserted.
- `oracle`: equivalent Blender 4.3.2 native operations and saves.
- `compare`: coordinate-key topology/material/seam/group/Skin/hidden plus winding identity.
- `stale`: invalid, duplicate and stale Add/Flip/Clear IDs zero-write.
- `inspect`: saved middle/final states reopen with `8/12/6/24` and Skin rows `8`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build and `git diff --check` are required. No production adapter, shared CORE or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
