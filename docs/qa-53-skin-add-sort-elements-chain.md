# QA-53 · Skin CustomData Add → Sort Elements

## Scope

QA-53 is a test-only lifecycle contract for the existing leaf adapters:

- **MESH-158** `customdata_skin_add` creates one native Skin CustomData layer on explicit vertex IDs.
- **MESH-146** `sort_elements` reverses a selected single vertex domain with Blender's native element sort.

The chain is isolated from production dispatch and shared CORE wiring. It verifies that index reordering preserves Skin data by coordinate identity rather than mistaking row order for vertex identity.

## Fixture and expected result

Blender 4.3.2 starts with a cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers, two material slots, a seam, and an unrelated triangle object. MESH-158 seeds vertices `[0, 1, 2]`, creating eight Skin rows. MESH-146 then receives `elements=VERT`, `ids=[0,1,2]`, `type=REVERSE`, `reverse=false`, `seed=0`.

The expected counts remain `8/12/6/24`; the selected vertex coordinate order reverses. The Skin layer remains one layer with eight rows, but indices may move. Radius/root/loose values are compared by coordinate identity, and all UV/material/topology/coordinates remain stable. Hidden/selection state, seam, unrelated object, source `.blend` bytes, save/reopen, and native oracle parity are checked.

## Evidence gates

The fixture runs six actions:

- `create`: writes the source fixture.
- `chain`: executes the two Python adapters, saves the chain output, and prints `QA53_CHAIN_PASS`.
- `oracle`: executes the same native Blender Skin Add and Sort Elements directly and prints `QA53_ORACLE_PASS`.
- `compare`: reopens both outputs and compares topology, UV, material, Skin, selection, hidden, and custom-normal state by stable identity (`QA53_ORACLE_COMPARE_PASS`).
- `stale`: rejects invalid/duplicate Skin vertex IDs and sort IDs without mutating state (`QA53_INVALID_PASS`).
- `inspect`: reopens the chain `.blend` and verifies persisted counts and Skin rows (`QA53_REOPEN_PASS`).

The Node test asserts source-byte stability after every source-only action. It does not modify MESH-146/MESH-158 or any `src/App.vue`, `server/index.mjs`, `server/worker.py`, or menu file.

## Verification snapshot

- Blender 4.3.2: chain, direct native oracle, coordinate-key Skin comparison, stale/duplicate zero-write, and save/reopen all pass.
- Expected result: `8/12/6/24 → 8/12/6/24`, selected vertex order reversed, Skin rows `8 → 8`, custom normals remain `false`.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
