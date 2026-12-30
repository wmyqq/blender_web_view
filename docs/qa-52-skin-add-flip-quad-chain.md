# QA-52 · Skin CustomData Add → Flip Quad Tessellation

## Scope

QA-52 is a test-only lifecycle contract for the existing leaf adapters:

- **MESH-158** `customdata_skin_add` creates one native Skin CustomData layer on explicit vertex IDs.
- **MESH-143** `flip_quad_tessellation` invokes Blender's native quad winding flip on selected quad faces.

The chain is isolated from production dispatch and shared CORE wiring. It verifies that a native loop-order change preserves Skin, UV, material, and geometry identity.

## Fixture and expected result

Blender 4.3.2 starts with a cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers, two material slots with alternating face assignments, a seam, and an unrelated triangle object. MESH-158 seeds vertices `[0, 1, 2]`, creating eight Skin rows. MESH-143 then receives quad face ID `[0]`.

The expected counts remain `8/12/6/24`; face 0's vertex/loop winding changes while all vertex coordinates remain stable. The Skin layer remains one layer with eight rows, and the complete radius/root/loose state is unchanged by coordinate identity. UV layers are compared by face-corner identity, material slots/assignments, seam/hidden/selection state, and unrelated object remain stable. The source `.blend` remains byte-identical until the chain output is explicitly saved.

## Evidence gates

The fixture runs six actions:

- `create`: writes the source fixture.
- `chain`: executes the two Python adapters, saves the chain output, and prints `QA52_CHAIN_PASS`.
- `oracle`: executes the same native Blender Skin Add and quad flip directly and prints `QA52_ORACLE_PASS`.
- `compare`: reopens both outputs and compares topology, UV, material, Skin, selection, hidden, and custom-normal state by stable identity (`QA52_ORACLE_COMPARE_PASS`).
- `stale`: rejects invalid/duplicate Skin vertex IDs and face IDs without mutating state (`QA52_INVALID_PASS`).
- `inspect`: reopens the chain `.blend` and verifies persisted counts and Skin rows (`QA52_REOPEN_PASS`).

The Node test also asserts source-byte stability after every source-only action. It does not modify MESH-143/MESH-158 or any `src/App.vue`, `server/index.mjs`, `server/worker.py`, or menu file.

## Verification snapshot

- Blender 4.3.2: chain, direct native oracle, face-winding identity comparison, stale/duplicate zero-write, and save/reopen all pass.
- Expected result: `8/12/6/24 → 8/12/6/24`, Skin rows `8 → 8`, custom normals remain `false`.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
