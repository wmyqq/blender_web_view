# QA-54 · Skin CustomData Add → Faces Mirror UV

## Scope

QA-54 is a test-only lifecycle contract for the existing leaf adapters:

- **MESH-158** `customdata_skin_add` creates one native Skin CustomData layer on explicit vertex IDs.
- **MESH-155** `faces_mirror_uv` invokes Blender's native face-UV mirror operation with the requested direction and precision.

The chain is isolated from production dispatch and shared CORE wiring. Blender 4.3.2 may legally finish with no observable UV delta for an isolated cube fixture; the contract therefore asserts native oracle parity, UV validity and no unintended Skin/mesh writes rather than claiming a UV change.

## Fixture and expected result

Blender 4.3.2 starts with a cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers with asymmetric selected-face corner values, two material slots, a seam, and an unrelated triangle object. MESH-158 seeds vertices `[0, 1, 2]`, creating eight Skin rows. MESH-155 receives `face_ids=[0,2]`, `direction=POSITIVE`, and `precision=4`.

The expected counts remain `8/12/6/24`; the active UV layer and both layer identities remain valid. The Skin layer remains one layer with eight rows and the complete radius/root/loose state is unchanged by coordinate identity. UV data is compared by face-corner identity against the direct native oracle, which records the legal no-op if Blender produces no delta. Material slots/assignments, seam/hidden/selection state and unrelated object remain stable. The source `.blend` remains byte-identical until the chain output is explicitly saved.

## Evidence gates

The fixture runs six actions:

- `create`: writes the source fixture.
- `chain`: executes the two Python adapters, saves the chain output, and prints `QA54_CHAIN_PASS`.
- `oracle`: executes the same native Blender Skin Add and Faces Mirror UV directly and prints `QA54_ORACLE_PASS`.
- `compare`: reopens both outputs and compares topology, UV, material, Skin, selection, hidden, and custom-normal state by stable identity (`QA54_ORACLE_COMPARE_PASS`).
- `stale`: rejects invalid/duplicate Skin vertex IDs and face IDs without mutating state (`QA54_INVALID_PASS`).
- `inspect`: reopens the chain `.blend` and verifies persisted counts and Skin rows (`QA54_REOPEN_PASS`).

The Node test asserts source-byte stability after every source-only action. It does not modify MESH-155/MESH-158 or any `src/App.vue`, `server/index.mjs`, `server/worker.py`, or menu file.

## Verification snapshot

- Blender 4.3.2: chain, direct native oracle, legal native no-op parity, stale/duplicate zero-write, and save/reopen all pass.
- Expected result: `8/12/6/24 → 8/12/6/24`, Skin rows `8 → 8`, custom normals remain `false`.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
