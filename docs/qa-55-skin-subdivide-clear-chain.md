# QA-55 · Skin Add → Subdivide Edge Ring → Clear

## Scope

QA-55 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-156 Subdivide Edge Ring, and MESH-159 Skin CustomData Clear. It verifies that Skin data survives topology creation and can then be completely removed.

## Fixture and expected result

Blender 4.3.2 starts with a cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers, two material slots, a seam, and an unrelated triangle. MESH-158 creates one Skin layer on vertices `[0,1,2]` (8 rows). MESH-156 subdivides edge-ring seed `[0]` with one PATH/SMOOTH cut, producing `12/20/10/40` and 12 finite Skin rows; old coordinate-key rows retain radius/root/loose values and new rows are valid. MESH-159 then clears the Skin layer using `[0,1,2]`, leaving the 12-vertex topology intact and zero Skin layers.

Both the post-subdivide and post-clear `.blend` states are saved and reopened. UV/material/seam/hidden/selection/unrelated identity, source bytes, direct native oracle parity and stale/duplicate zero-write are asserted for all three steps.

## Evidence gates

- `chain`: runs the three adapters and saves `chain.blend` plus `chain.blend.middle.blend`.
- `oracle`: runs the equivalent native Blender operations and saves both oracle stages.
- `compare`: compares final and middle chain/oracle states by coordinate-key topology/UV/material/Skin identity.
- `stale`: rejects invalid Add, Subdivide and Clear IDs without mutating state.
- `inspect`: reopens both saved stages and checks rows `12` at middle, `0` at final.

Node 1/1, Python compile, Node syntax, App.vue sanity, Vite 1092-module build (existing chunk warning), and `git diff --check` all pass. No production adapter, shared CORE, or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
