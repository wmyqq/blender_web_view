# QA-76 · Skin Add → Limited Dissolve → Skin Clear

## Scope

QA-76 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-151 Limited Dissolve and MESH-159 Skin CustomData Clear. QA-23/31 cover Limited Dissolve with other operations but have no Skin lifecycle; this card verifies topology reduction while Skin remains attached and explicit cleanup afterward. It does not modify production adapters, shared CORE or README.

## Fixture and expected result

Blender 4.3.2 starts with an isolated 3×3 grid (`16/24/9/36` vertices/edges/faces/loops), two named UV layers, two material slots, a seam and an unrelated triangle. MESH-158 adds Skin to visible vertex IDs `[0,1,2]`. MESH-151 runs Limited Dissolve on all six cube faces (`angle_degrees=180`, `delimit=NORMAL`), reducing coplanar topology while preserving non-Skin identities and Skin rows. MESH-159 clears Skin using `[0,1,2]`.

Grid counts and Skin rows are asserted from the native result (`16 → 4 → 0` Skin rows). Middle and final `.blend` states are saved/reopened. Topology, UV/material/seam/hidden/unrelated identity, source bytes, native oracle parity and stale/duplicate/invalid zero-write are asserted.

## Evidence gates

- `chain`: runs Add, Limited Dissolve and Clear adapters and saves `chain.blend` plus `chain.blend.middle.blend`.
- `oracle`: runs equivalent native Blender operations and saves both oracle stages.
- `compare`: compares final and middle chain/oracle states by coordinate-key topology/UV/material/Skin/selection identity.
- `stale`: rejects invalid Add, Limited Dissolve and Clear inputs without mutating state.
- `inspect`: reopens both saved stages and checks native counts and Skin rows `4`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build, and `git diff --check` are required. No production adapter, shared CORE, or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
