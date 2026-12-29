# QA-51 · Skin CustomData Add → Subdivide Edge Ring

## Scope

QA-51 is a test-only lifecycle contract for the existing leaf adapters:

- **MESH-158** `customdata_skin_add` creates one native Skin CustomData layer on explicit vertex IDs.
- **MESH-156** `subdivide_edgering` selects a native edge ring from one seed and subdivides that ring with the requested cut/profile parameters.

The chain is intentionally isolated from production dispatch and shared CORE wiring. It verifies that a topology-changing edge-ring subdivision preserves existing Skin CustomData and creates valid Skin rows for new vertices.

## Fixture and expected result

Blender 4.3.2 starts with a cube (`8/12/6/24` vertices/edges/faces/loops), two named UV layers, two material slots with alternating face assignments, a seam on a non-boundary edge, and an unrelated triangle object. MESH-158 seeds vertices `[0, 1, 2]`, creating eight Skin rows. MESH-156 then receives edge seed `[0]` with `number_cuts=1`, `interpolation=PATH`, `smoothness=0`, `profile_shape_factor=0`, and `profile_shape=SMOOTH`.

The expected target result is `12/20/10/40`. All eight original vertex coordinates remain, four new vertices are generated, and the single Skin layer expands from eight to twelve rows. Every row must have finite radius data; the original coordinate-keyed Skin rows retain their radius/root/loose values. UV layer names/data remain valid, material slots remain stable, the seam/hidden/selection state is legal, and the unrelated object is unchanged. The source `.blend` remains byte-identical until the chain output is explicitly saved.

## Evidence gates

The fixture runs six actions:

- `create`: writes the source fixture.
- `chain`: executes the two Python adapters, saves the chain output, and prints `QA51_CHAIN_PASS`.
- `oracle`: executes the same native Blender edge-ring selection and subdivision directly and prints `QA51_ORACLE_PASS`.
- `compare`: reopens both outputs and compares topology, UV, material, Skin, selection, hidden, and custom-normal state by stable identity (`QA51_ORACLE_COMPARE_PASS`).
- `stale`: rejects invalid/duplicate Skin vertex IDs and edge seeds without mutating state (`QA51_INVALID_PASS`).
- `inspect`: reopens the chain `.blend` and verifies persisted `12/20/10/40` counts and twelve Skin rows (`QA51_REOPEN_PASS`).

The Node test also asserts source-byte stability after every source-only action. It does not modify MESH-156/MESH-158 or any `src/App.vue`, `server/index.mjs`, `server/worker.py`, or menu file.

## Verification snapshot

- Blender 4.3.2: chain, direct native oracle, identity comparison, stale/duplicate zero-write, and save/reopen all pass.
- Expected result: `8/12/6/24 → 12/20/10/40`, Skin rows `8 → 12`, custom normals remain `false`.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
