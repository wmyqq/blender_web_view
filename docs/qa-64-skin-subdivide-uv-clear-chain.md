# QA-64 · Skin Add → Subdivide Edge Ring → UVs Reverse → Skin Clear

## Scope

QA-64 is a test-only lifecycle contract combining MESH-158 Skin CustomData Add, MESH-156 Subdivide Edge Ring, MESH-153 UVs Reverse and MESH-159 Skin CustomData Clear. It verifies topology growth and a UV attribute edit while Skin remains attached, followed by explicit Skin cleanup.

QA-55 covers Add→Subdivide→Clear without UV, and QA-61 covers Add→UV Reverse→Clear. QA-64 covers the combined topology/UV lifecycle.

## Fixture and expected result

Blender 4.3.2 starts with a cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers, two material slots, a seam, and an unrelated triangle. MESH-158 adds one Skin layer (8 rows). MESH-156 subdivides edge-ring seed `[0]` with one PATH/SMOOTH cut, producing `12/20/10/40` and 12 Skin rows. MESH-153 reverses active UV faces `[0,2]`, preserving topology and Skin. MESH-159 clears Skin using `[0,1,2]`, leaving subdivided geometry and reversed UV intact.

Rows are `8 → 12 → 12 → 0`; counts are `8/12/6/24 → 12/20/10/40`. Middle and final `.blend` states are saved/reopened. UV/material/seam/hidden/selection/unrelated identity, source bytes, native oracle parity and stale/duplicate zero-write are asserted.

## Evidence gates

- `chain`: runs four adapters and saves `chain.blend` plus `chain.blend.middle.blend`.
- `oracle`: runs equivalent native Blender operations and saves both oracle stages.
- `compare`: compares final and middle chain/oracle states by coordinate-key topology/UV/material/Skin identity.
- `stale`: rejects invalid Add, Subdivide, UV Reverse and Clear inputs without mutating state.
- `inspect`: reopens both saved stages and checks counts `12/20/10/40` and Skin rows `12`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build, and `git diff --check` are required. No production adapter, shared CORE, or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
