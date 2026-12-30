# QA-61 · Skin Add → UVs Reverse → Skin Clear

## Scope

QA-61 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-153 UVs Reverse and MESH-159 Skin CustomData Clear. It verifies a non-no-op UV attribute change while Skin remains attached, followed by explicit Skin cleanup.

QA-41 covers MESH-153→158 in the opposite order, and QA-39 covers Skin Add→UV Rotate. QA-61 covers the distinct Skin Add→UV Reverse→Clear lifecycle.

## Fixture and expected result

Blender 4.3.2 starts with a cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers, two material slots, a seam, and an unrelated triangle. MESH-158 adds one Skin layer on vertices `[0,1,2]` (8 rows). MESH-153 reverses the active UV layer on face IDs `[0,2]`, changing only that UV layer while preserving Skin and topology. MESH-159 clears Skin using `[0,1,2]`, leaving the reversed UV data and all other non-Skin state intact.

Rows are `0 → 8 → 8 → 0`; counts remain `8/12/6/24`; custom normals remain false. Middle and final `.blend` states are saved/reopened. UV/material/seam/hidden/selection/unrelated identity, source bytes, native oracle parity and stale/duplicate zero-write are asserted.

## Evidence gates

- `chain`: runs the three adapters and saves `chain.blend` plus `chain.blend.middle.blend`.
- `oracle`: runs equivalent native Blender operations and saves both oracle stages.
- `compare`: compares final and middle chain/oracle states by coordinate-key topology/UV/material/Skin identity.
- `stale`: rejects invalid Add, UV Reverse and Clear IDs without mutating state.
- `inspect`: reopens both saved stages and checks UV change and Skin rows `8`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build, and `git diff --check` are required. No production adapter, shared CORE, or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
