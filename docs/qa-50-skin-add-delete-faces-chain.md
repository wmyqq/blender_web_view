# QA-50 · Skin CustomData Add → Delete ONLY_FACE

## Scope

QA-50 is a test-only lifecycle contract for the existing leaf adapters:

- **MESH-158** `customdata_skin_add` creates one native Skin CustomData layer on explicit vertex IDs.
- **MESH-145** `delete(type="ONLY_FACE")` removes the selected faces and any faces that use them.

The chain is intentionally isolated from production dispatch and shared CORE wiring. It verifies that a destructive face-only operation preserves Skin CustomData when vertex identity survives.

## Fixture and expected result

Blender 4.3.2 starts with a cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers, two material slots with alternating face assignments, a seam on a non-boundary edge, and an unrelated triangle object. MESH-158 seeds vertices `[0, 1, 2]`, creating eight Skin rows. MESH-145 then receives face ID `[0]` and runs the native `ONLY_FACE` delete.

The expected target result is `8/12/5/20`: one selected face and its four loops are removed, while all eight vertex coordinates remain. The complete Skin row state (radius, root, loose flags) is compared by coordinate identity before and after deletion. The surviving seam, UV layer names/data, materials, selected/hidden state, and unrelated object must remain stable. The source `.blend` remains byte-identical until the chain output is explicitly saved.

## Evidence gates

The fixture runs six actions:

- `create`: writes the source fixture.
- `chain`: executes the two Python adapters, saves the chain output, and prints `QA50_CHAIN_PASS`.
- `oracle`: executes the same native Blender operators directly and prints `QA50_ORACLE_PASS`.
- `compare`: reopens both outputs and compares topology, UV, material, seam, Skin, selection, hidden, and custom-normal state by stable identity (`QA50_ORACLE_COMPARE_PASS`).
- `stale`: rejects invalid/duplicate Skin vertex IDs and face IDs without mutating state (`QA50_INVALID_PASS`).
- `inspect`: reopens the chain `.blend` and verifies the persisted counts and Skin rows (`QA50_REOPEN_PASS`).

The Node test also asserts source-byte stability after every source-only action. It does not modify MESH-145/MESH-158 or any `src/App.vue`, `server/index.mjs`, `server/worker.py`, or menu file.

## Verification snapshot

- Blender 4.3.2: chain, direct native oracle, identity comparison, stale/duplicate zero-write, and save/reopen all pass.
- Expected result: `8/12/6/24 → 8/12/5/20`, Skin rows `0 → 8`, custom normals remain `false`.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
