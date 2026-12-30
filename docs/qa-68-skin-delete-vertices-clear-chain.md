# QA-68 · Skin Add → Delete Vertices → Skin Clear

## Scope

QA-68 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-149 Delete Selected Vertices and MESH-159 Skin CustomData Clear. QA-34 covers Add→Delete Vertices but does not verify explicit Skin cleanup after destructive vertex deletion. This card closes that lifecycle gap without changing production adapters, shared CORE or README.

## Fixture and expected result

Blender 4.3.2 starts with an isolated cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers, two material slots, a seam, and an unrelated triangle. MESH-149 deletes vertex ID `[0]` and all incident edges/faces/loops, reducing target topology to `7/9/3/12` while Skin rows reduce from 8 to 7. MESH-159 then clears Skin using `[0,1,2]`, leaving the destructive topology and every non-Skin identity intact.

Rows are `8 → 7 → 0`; counts are `8/12/6/24 → 7/9/3/12`. Middle and final `.blend` states are saved/reopened. UV/material/seam/hidden/selection/unrelated identity, source bytes, native oracle parity and stale/duplicate zero-write are asserted.

## Evidence gates

- `chain`: runs Add, Delete Vertices and Clear adapters and saves `chain.blend` plus `chain.blend.middle.blend`.
- `oracle`: runs equivalent native Blender operations and saves both oracle stages.
- `compare`: compares final and middle chain/oracle states by coordinate-key topology/UV/material/Skin identity.
- `stale`: rejects invalid Add, Delete and Clear inputs without mutating state.
- `inspect`: reopens both saved stages and checks counts `7/9/3/12` and Skin rows `7`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build, and `git diff --check` are required. No production adapter, shared CORE, or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
