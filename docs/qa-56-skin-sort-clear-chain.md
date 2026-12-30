# QA-56 · Skin Add → Sort Elements → Skin Clear

## Scope

QA-56 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-146 Sort Elements, and MESH-159 Skin CustomData Clear. It verifies that an explicit Skin layer survives a native vertex reorder and can then be removed without changing geometry or unrelated objects.

## Fixture and expected result

Blender 4.3.2 starts with a cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers, two material slots, a seam, and an unrelated triangle. MESH-158 creates one Skin layer on vertices `[0,1,2]` (8 rows). MESH-146 sorts selected `VERT` IDs `[0,1,2]` with native `REVERSE`, `reverse=false`, `seed=0`; counts stay `8/12/6/24`, selected vertex order reverses deterministically, and Skin rows remain 8 by coordinate identity. MESH-159 then clears the Skin layer using `[0,1,2]`, leaving reordered topology intact and zero Skin layers.

Both post-sort and post-clear `.blend` states are saved and reopened. UV/material/seam/hidden/selection/unrelated identity, source bytes, direct native oracle parity, and stale/duplicate zero-write are asserted for all three steps.

## Evidence gates

- `chain`: runs adapters and saves `chain.blend` plus `chain.blend.middle.blend`.
- `oracle`: runs equivalent native Blender operations and saves both oracle stages.
- `compare`: compares final and middle chain/oracle states by coordinate-key topology/UV/material/Skin identity.
- `stale`: rejects invalid Add, Sort and Clear IDs without mutating state.
- `inspect`: reopens both saved stages and checks Skin rows `8` at middle, `0` at final.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build, and `git diff --check` are required. No production adapter, shared CORE, or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
