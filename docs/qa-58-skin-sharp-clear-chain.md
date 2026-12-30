# QA-58 · Skin Add → Select Sharp Edges → Skin Clear

## Scope

QA-58 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-147 Select Sharp Edges and MESH-159 Skin CustomData Clear. It verifies a non-no-op selection operation while Skin data remains attached, followed by explicit Skin cleanup.

MESH-147 requires an empty pre-selection, so the fixture explicitly resets the selection after Skin Add before invoking the leaf. This is a documented context prerequisite, not a production change.

## Fixture and expected result

Blender 4.3.2 starts with a cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers, two material slots, a seam, and an unrelated triangle. MESH-158 adds one Skin layer on vertices `[0,1,2]` (8 rows). MESH-147 runs native `edges_select_sharp` with finite `sharpness=0.5`, selecting the cube edge domain and flushing vertex/face selection while preserving the Skin layer. MESH-159 clears Skin using `[0,1,2]`, leaving selection and all non-Skin mesh data intact.

Rows are `0 → 8 → 8 → 0`; counts remain `8/12/6/24`; custom normals remain false. Middle and final `.blend` states are saved/reopened. UV/material/seam/hidden/selection/unrelated identity, source bytes, native oracle parity and stale/duplicate zero-write are asserted.

## Evidence gates

- `chain`: runs the three adapters and saves `chain.blend` plus `chain.blend.middle.blend`.
- `oracle`: runs equivalent native Blender operations and saves both oracle stages.
- `compare`: compares final and middle chain/oracle states by coordinate-key topology/UV/material/Skin/selection identity.
- `stale`: rejects invalid Add, sharpness and Clear inputs without mutating state.
- `inspect`: reopens both saved stages and checks selected edges at middle and Skin rows `8`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build, and `git diff --check` are required. No production adapter, shared CORE, or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
