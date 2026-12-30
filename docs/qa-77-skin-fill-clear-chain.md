# QA-77 · Skin Add → Native Fill → Skin Clear

## Scope

QA-77 is a test-only lifecycle contract for MESH-158 Skin CustomData Add, MESH-144 Native Fill and MESH-159 Skin CustomData Clear. QA-30 covers Fill→EDGE_FACE deletion but has no Skin lifecycle; this card verifies topology creation while Skin remains attached and explicit cleanup afterward. It does not modify production adapters, shared CORE or README.

## Fixture and expected result

Blender 4.3.2 starts with an open square boundary (`4/4/0/0` vertices/edges/faces/loops), two empty UV layers, two material slots, a seam and an unrelated triangle. MESH-158 adds Skin to visible vertex IDs `[0,1,2]`. MESH-144 fills the single closed edge cycle, creating one face and four loops (`4/4/0/0 → 4/5/2/6`) while preserving non-Skin identities. MESH-159 clears Skin using `[0,1,2]`.

Skin rows are `4 → 4 → 0`. Middle and final `.blend` states are saved/reopened. Topology, UV/material/seam/hidden/unrelated identity, source bytes, native oracle parity and stale/duplicate/invalid zero-write are asserted.

## Evidence gates

- `chain`: runs Add, Native Fill and Clear adapters and saves `chain.blend` plus `chain.blend.middle.blend`.
- `oracle`: runs equivalent native Blender operations and saves both oracle stages.
- `compare`: compares final and middle chain/oracle states by coordinate-key topology/UV/material/Skin identity.
- `stale`: rejects invalid Add, Native Fill and Clear inputs without mutating state.
- `inspect`: reopens both saved stages and checks native counts `4/5/2/6` and Skin rows `4`/`0`.

Node 1/1, Python compile, Node syntax, App.vue NUL/transcript-marker sanity, Vite build, and `git diff --check` are required. No production adapter, shared CORE, or README file is changed.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
