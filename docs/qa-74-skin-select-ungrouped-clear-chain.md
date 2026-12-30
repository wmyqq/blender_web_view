# QA-74 · Skin Add → Select Ungrouped → Skin Clear

## Scope

QA-74 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-136 Select Ungrouped and MESH-159 Skin CustomData Clear. QA-26 covers Select Mirror→Select Ungrouped but has no Skin lifecycle; this card verifies ungrouped vertex selection while Skin remains attached and explicit cleanup afterward. It does not modify production adapters, shared CORE or README.

## Fixture and expected result

Blender 4.3.2 starts with an isolated cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers, two material slots, a seam, a vertex group containing `[0,1,2]`, and an unrelated triangle. MESH-158 adds Skin to visible vertex IDs `[0,1,2]`. MESH-136 runs vertex-domain Select Ungrouped with `extend=false`, selecting the ungrouped vertices `[3,4,5,6,7]` while topology, geometry, UV, materials and Skin rows stay stable. MESH-159 clears Skin using `[0,1,2]`.

Counts remain `8/12/6/24`; Skin rows are `8 → 8 → 0`. Middle and final `.blend` states are saved/reopened. Selection propagation, UV/material/seam/hidden/unrelated identity, source bytes, native oracle parity and stale/duplicate/invalid zero-write are asserted. Native edge/face selection side effects are normalized because MESH-136 exposes only vertex-domain selection.

## Evidence gates

- `chain`: runs Add, Select Ungrouped and Clear adapters and saves `chain.blend` plus `chain.blend.middle.blend`.
- `oracle`: runs equivalent native Blender operations and saves both oracle stages.
- `compare`: compares final and middle chain/oracle states by coordinate-key topology/UV/material/Skin/selection identity.
- `stale`: rejects invalid Add, Select Ungrouped and Clear inputs without mutating state.
- `inspect`: reopens both saved stages and checks counts `8/12/6/24` and Skin rows `8`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build, and `git diff --check` are required. No production adapter, shared CORE, or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
