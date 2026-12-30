# QA-69 · Skin Add → Flip Quad Tessellation → Skin Clear

## Scope

QA-69 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-143 Flip Quad Tessellation and MESH-159 Skin CustomData Clear. QA-52 covers Add→Flip Quad but does not verify explicit Skin cleanup after the topology-preserving winding operation. This card closes that lifecycle gap without changing production adapters, shared CORE or README.

## Fixture and expected result

Blender 4.3.2 starts with an isolated cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers, two material slots, a seam, and an unrelated triangle. MESH-143 flips face ID `[0]` through Blender's native tessellation operator, preserving counts and all eight Skin rows while changing the selected face's vertex winding. MESH-159 then clears Skin using `[0,1,2]`, leaving topology, winding, and every non-Skin identity intact.

Rows are `8 → 8 → 0`; counts remain `8/12/6/24`. Middle and final `.blend` states are saved/reopened. Face winding, UV/material/seam/hidden/selection/unrelated identity, source bytes, native oracle parity and stale/duplicate zero-write are asserted.

## Evidence gates

- `chain`: runs Add, Flip Quad and Clear adapters and saves `chain.blend` plus `chain.blend.middle.blend`.
- `oracle`: runs equivalent native Blender operations and saves both oracle stages.
- `compare`: compares final and middle chain/oracle states by coordinate-key topology/UV/material/Skin identity plus face winding.
- `stale`: rejects invalid Add, Flip and Clear inputs without mutating state.
- `inspect`: reopens both saved stages and checks counts `8/12/6/24` and Skin rows `8`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build, and `git diff --check` are required. No production adapter, shared CORE, or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
