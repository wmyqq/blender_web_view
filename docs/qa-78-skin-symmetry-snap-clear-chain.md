# QA-78 · Skin Add → Symmetry Snap → Skin Clear

## Scope

QA-78 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-142 Symmetry Snap and MESH-159 Skin CustomData Clear. The asymmetric fixture makes native geometry movement observable; this card verifies coordinate mutation while Skin remains attached and explicit cleanup afterward. It does not modify production adapters, shared CORE or README.

## Fixture and expected result

Blender 4.3.2 starts with a cube whose selected vertex 0 is offset to x=`-0.8`, two named UV layers, two material slots, a seam and an unrelated triangle. MESH-158 adds Skin to visible vertex IDs `[0,1,2]`. MESH-142 runs `POSITIVE_X` Symmetry Snap with threshold `10`, factor `1`, and `use_center=true`, moving the asymmetric vertex to its mirror while preserving topology, UV, materials and Skin identity. MESH-159 clears Skin using `[0,1,2]`.

Counts remain `8/12/6/24`; Skin rows are `8 → 8 → 0`. Middle and final `.blend` states are saved/reopened. Coordinate mutation, topology/UV/material/seam/hidden/unrelated identity, source bytes, native oracle parity and stale/duplicate/invalid zero-write are asserted.

## Evidence gates

- `chain`: runs Add, Symmetry Snap and Clear adapters and saves `chain.blend` plus `chain.blend.middle.blend`.
- `oracle`: runs equivalent native Blender operations and saves both oracle stages.
- `compare`: compares final and middle chain/oracle states by coordinate-key topology/UV/material/Skin identity.
- `stale`: rejects invalid Add, Symmetry Snap and Clear inputs without mutating state.
- `inspect`: reopens both saved stages and checks counts `8/12/6/24` and Skin rows `8`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build, and `git diff --check` are required. No production adapter, shared CORE, or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
