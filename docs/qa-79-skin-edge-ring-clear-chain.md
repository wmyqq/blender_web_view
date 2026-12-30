# QA-79 · Skin Add → Edge Ring Select → Skin Clear

## Scope

QA-79 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-141 Edge Ring Select and MESH-159 Skin CustomData Clear. QA-09 covers Edge Ring→Subdivide but has no Skin lifecycle; this card verifies nontrivial ring selection while Skin remains attached and explicit cleanup afterward. It uses the headless-safe `loop_multi_select(ring=true)` contract, not modal `edgering_select`.

## Fixture and expected result

Blender 4.3.2 starts with a 4×4 planar grid (`25/40/16/64` vertices/edges/faces/loops), two named UV layers, two material slots, a seam and an unrelated triangle. MESH-158 adds Skin to visible vertex IDs `[0,1,2]`. MESH-141 selects edge ring seed `[6]`, returning a nontrivial ring while topology, geometry, UV, materials and Skin rows stay stable. MESH-159 clears Skin using `[0,1,2]`.

Counts remain `25/40/16/64`; Skin rows are `25 → 25 → 0`. Middle and final `.blend` states are saved/reopened. Ring selection, topology/UV/material/seam/hidden/unrelated identity, source bytes, native oracle topology/attribute parity, independent native ring selection, and stale/duplicate/invalid zero-write are asserted. Native edge/face selection side effects vary by headless context and are reported separately.

## Evidence gates

- `chain`: runs Add, Edge Ring and Clear adapters and saves `chain.blend` plus `chain.blend.middle.blend`.
- `oracle`: runs equivalent native Blender operations and saves both oracle stages.
- `compare`: compares final and middle chain/oracle states by coordinate-key topology/UV/material/Skin/selection identity; raw selection parity is intentionally not required because native and adapter headless contexts can materialize side effects differently.
- `stale`: rejects invalid Add, Edge Ring and Clear inputs without mutating state.
- `inspect`: reopens both saved stages and checks counts `25/40/16/64` and Skin rows `25`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build, and `git diff --check` are required. No production adapter, shared CORE, or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
