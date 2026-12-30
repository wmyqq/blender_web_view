# QA-59 · Skin Add → Select Random → Skin Clear

## Scope

QA-59 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-131 Select Random and MESH-159 Skin CustomData Clear. It verifies a deterministic native random-selection side effect while Skin data remains attached, followed by explicit Skin cleanup.

## Fixture and expected result

Blender 4.3.2 starts with a cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers, two material slots, a seam, and an unrelated triangle. MESH-158 adds one Skin layer on vertices `[0,1,2]` (8 rows). MESH-131 runs native vertex selection with seeds `[0,1,2]`, `ratio=0.5`, `seed=7`, `action=SELECT`, returning deterministic selected IDs `[0,1,2,6]` while preserving Skin. MESH-159 clears Skin using `[0,1,2]`, leaving selection and all non-Skin mesh data intact.

Rows are `0 → 8 → 8 → 0`; counts remain `8/12/6/24`; custom normals remain false. Middle and final `.blend` states are saved/reopened. UV/material/seam/hidden/selection/unrelated identity, source bytes, native oracle parity and stale/duplicate zero-write are asserted.

## Evidence gates

- `chain`: runs the three adapters and saves `chain.blend` plus `chain.blend.middle.blend`.
- `oracle`: runs equivalent native Blender operations and saves both oracle stages.
- `compare`: compares final and middle chain/oracle states by coordinate-key topology/UV/material/Skin/selection identity.
- `stale`: rejects invalid Add, Random seeds/ratio/action and Clear inputs without mutating state.
- `inspect`: reopens both saved stages and checks random selection at middle and Skin rows `8`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build, and `git diff --check` are required. No production adapter, shared CORE, or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
