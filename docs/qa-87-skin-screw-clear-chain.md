# QA-87 · Skin Add → Screw → Skin Clear

## Scope

QA-87 is a test-only lifecycle contract for the actual MESH-101 leaf [`server/modules/mesh-101/screw.py`](../server/modules/mesh-101/screw.py), plus MESH-158 Skin Add and MESH-159 Skin Clear. It is isolated from production adapters and shared CORE. MESH-102 Average Normals is a different leaf and is documented separately in [DOC-06](coverage/qa-79-86-and-mesh-101-106-111-113-boundaries.md).

## Fixture and expected result

The fixture starts with a complete visible profile of two vertices and one edge (`2/1/0/0` vertices/edges/faces/loops), no UV/color/shape-key data, a vertex group and an unrelated triangle object. MESH-158 adds Skin to `[0,1]`. MESH-101 applies native `bpy.ops.mesh.screw` with the full edge selection, `steps=3`, `turns=1`, center `[0,0,0]` and Z axis. Blender 4.3.2 produces `8/10/3/12` with unique finite coordinates; Skin rows expand `2 → 8`. MESH-159 clears Skin with all generated IDs `[0..7]`, yielding rows `2 → 8 → 0` while geometry remains unchanged.

## Evidence gates

- `chain`: adapter lifecycle and middle/final `.blend` saves; unique-coordinate and topology-count assertions.
- `oracle`: equivalent Blender 4.3.2 native operations and saves.
- `compare`: coordinate-key topology/material/seam/group/Skin/hidden identity.
- `stale`: invalid, duplicate and stale Add/Screw/Clear IDs zero-write.
- `inspect`: saved middle/final states reopen with `8/10/3/12` and Skin rows `8`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build and `git diff --check` are required. No production adapter, shared CORE or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
