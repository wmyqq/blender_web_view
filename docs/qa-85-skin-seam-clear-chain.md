# QA-85 · Skin Add → UV Seam → Skin Clear

## Scope

QA-85 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-109 native UV Seam mark/clear and MESH-159 Skin CustomData Clear. It is isolated from production adapters and shared CORE. QA-84 covers Edge Rotate; MESH-110 Sharp is intentionally a separate future card.

## Fixture and expected result

A visible cube (`8/12/6/24` vertices/edges/faces/loops) carries two material slots, an existing seam on edge 1, one vertex group and an unrelated triangle object. MESH-158 adds Skin to `[0,1,2]`. MESH-109 marks edge 0 as a seam (`clear=false`) through native `bpy.ops.mesh.mark_seam`; only the requested seam flag changes while coordinates, topology, materials, group, hidden state and Skin rows remain stable. MESH-159 clears Skin with `[0,1,2,3,4,5,6,7]`. Skin rows are `8 → 8 → 0`.

## Evidence gates

- `chain`: adapter lifecycle and middle/final `.blend` saves; seam identity changes only at edge 0.
- `oracle`: equivalent Blender 4.3.2 native operations and saves.
- `compare`: coordinate-key topology/material/seam/group/Skin/hidden identity.
- `stale`: invalid, duplicate and stale Add/Seam/Clear IDs zero-write.
- `inspect`: saved middle/final states reopen with `8/12/6/24` and Skin rows `8`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build and `git diff --check` are required. No production adapter, shared CORE or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
