# QA-65 · Skin Add → Delete EDGE_FACE → Skin Clear

## Scope

QA-65 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-150 Delete EDGE_FACE and MESH-159 Skin CustomData Clear. It verifies destructive topology deletion while Skin remains attached, followed by explicit Skin cleanup.

QA-48 covers Add→EDGE_FACE without Clear. QA-65 covers the distinct Add→Delete→Clear lifecycle.

## Fixture and expected result

Blender 4.3.2 starts with a cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers, two material slots, a seam, a Skin layer and an unrelated triangle. MESH-150 deletes face ID `[0]`, its boundary edges and adjacent faces, reducing topology to `8/8/1/4` while Skin remains 8 rows. MESH-159 clears Skin using `[0,1,2]`, leaving deleted topology and all other non-Skin state intact.

Rows are `8 → 8 → 0`; counts are `8/12/6/24 → 8/8/1/4`. Middle and final `.blend` states are saved/reopened. UV/material/seam/hidden/selection/unrelated identity, source bytes, native oracle parity and stale/duplicate zero-write are asserted.

## Evidence gates

- `chain`: runs three adapters and saves `chain.blend` plus `chain.blend.middle.blend`.
- `oracle`: runs equivalent native Blender operations and saves both oracle stages.
- `compare`: compares final and middle chain/oracle states by coordinate-key topology/UV/material/Skin identity.
- `stale`: rejects invalid Add, Delete and Clear inputs without mutating state.
- `inspect`: reopens both saved stages and checks counts `8/8/1/4` and Skin rows `8`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build, and `git diff --check` are required. No production adapter, shared CORE, or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
