# QA-86 · Skin Add → Sharp → Skin Clear

## Scope

QA-86 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-110 native Sharp mark/clear and MESH-159 Skin CustomData Clear. It is isolated from production adapters and shared CORE. QA-85 covers UV Seam; this card covers the distinct sharp-edge flag.

## Fixture and expected result

A visible cube (`8/12/6/24` vertices/edges/faces/loops) carries two material slots, an existing sharp flag on edge 1, one vertex group and an unrelated triangle object. MESH-158 adds Skin to `[0,1,2]`. MESH-110 marks edge 0 as sharp (`clear=false`) through native `bpy.ops.mesh.mark_sharp`; only the requested sharp flag changes while coordinates, topology, materials, seam, group, hidden state and Skin rows remain stable. MESH-159 clears Skin with `[0,1,2,3,4,5,6,7]`. Skin rows are `8 → 8 → 0`.

## Evidence gates

- `chain`: adapter lifecycle and middle/final `.blend` saves; sharp identity changes only at edge 0.
- `oracle`: equivalent Blender 4.3.2 native operations and saves.
- `compare`: coordinate-key topology/material/seam/sharp/group/Skin/hidden identity.
- `stale`: invalid, duplicate and stale Add/Sharp/Clear IDs zero-write.
- `inspect`: saved middle/final states reopen with `8/12/6/24` and Skin rows `8`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build and `git diff --check` are required. No production adapter, shared CORE or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
