# MESH-159 Native Skin CustomData Clear

- Issue: #536
- Owner Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: isolated Blender 4.3.2 `bpy.ops.mesh.customdata_skin_clear` leaf adapter.

## Native contract

Blender 4.3.2 exposes no user parameters for `customdata_skin_clear`; the
adapter requires exactly one existing Skin CustomData layer and a non-empty
explicit `vertex_ids` list, establishes that vertex selection in Edit Mode,
then invokes only the native operator. Shared/modified/shape-key/custom-normal
sources, hidden/non-finite/coincident geometry, missing skin data, and
invalid/stale IDs fail before writing.

The result must remove exactly the skin layer while topology/coordinates, UV
names/active layer/values, material slots/indices, and hidden state stay
identity-stable. No replacement geometry is built.

## De-duplication

Fresh main `17a9c08ad9c6205a8449d16bf259c918342991e6` contains MESH-158 add but
no skin-clear module, Issue, open PR, or branch. MESH-20 vertex groups are
unrelated. This leaf does not touch MESH-120–123 or shared CORE/App/server
wiring.

## Evidence

The fixture creates a cube, adds one skin layer with the independent native
operator, then compares adapter and independent clear-oracle outputs after
save/reopen. Invalid, hidden, and missing-layer paths are no-write. The Node
test is 1/1; repository checks also run `py_compile`, `node --check`, Vite
build, App source sanity, and `git diff --check`.
