# CORE20 Geometry to Origin — unwired native leaf

Source-only, default-off, isolated from exact CORE19
cd6d1e38bb041b3fde337b88c5c95dbfab24e3a0. Actual Blender runtime validation,
HTTP, browser and release are pending.

This card moves original **mesh geometry to its existing origin**. Object
location, full transform/basis, rotation and scale remain unchanged; world
geometry moves as native local recentering dictates. Not Origin to Geometry
(world-preserving inverse object translation), Origin to 3D Cursor, Snap or
merge. Existing routes/CORE19 code unchanged.

Native menu types defined in [4.3.2 object_transform.cc](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/object/object_transform.cc#L1822-L1877)
and [5.3.1](https://github.com/blender/blender/blob/v5.3.1/source/blender/editors/object/object_transform.cc#L1750-L1806).
Our only actual mutation is **`bpy.ops.object.origin_set(type='GEOMETRY_ORIGIN',center=mode)`**
after genuine native poll and exact singleton staging, in owning transaction.
It never directly assigns mesh vertices or object transforms. Python float32
plan is read-only independent expected verification, not a geometry executor.

## Strict source behavior and guards

Native omitted center picks BOUNDS only when raw native pivot BOUNDING_BOX_CENTER,
MEDIAN for other four known modes ([4.3.2 default](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/object/object_transform.cc#L1255-L1270),
[5.3.1 default](https://github.com/blender/blender/blob/v5.3.1/source/blender/editors/object/object_transform.cc#L1233-L1248)).
First menu path honors that exact native default, with explicit native parameter
bound by raw pivot proof. Do not add an arbitrary caller-provided center or
fallback to displayed viewport pivot. Separate independent actual default-omitted
and explicit-center oracle compare both versions and all five native pivots.

Native original-local median 4.3 sequential Float32 vertex sum
([source](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/mesh_evaluate.cc#L226-L238)),
5.3 deterministic 1024-vertex chunks
([source](https://github.com/blender/blender/blob/v5.3.1/source/blender/blenkernel/intern/mesh_evaluate.cc#L221-L233),
[chunk reduction](https://github.com/blender/blender/blob/v5.3.1/source/blender/blenlib/BLI_array_utils.hh#L100-L121)).
First strict cap 1–1024 vertices, original array order, one partial sum in 5.3
then final sum; finite native Float32 center reciprocal multiplication.
Bounds midpoint uses float32 (min+max)*0.5 in both. Native translation uses
uniform addition of negative local center ([4.3.2 mesh.cc](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/mesh.cc#L1181-L1210),
[5.3.1 mesh.cc](https://github.com/blender/blender/blob/v5.3.1/source/blender/blenkernel/intern/mesh.cc#L1907-L1939)).
Both vertex-coordinate and native position attribute raw bits must exactly
match preview and actual native result. No double centroid, world bbox or
reconstructed algorithm. Source precision uncertainties (subnormal, negative
zero raw target input, out of bounds, collapsed originally nonzero edge, all numeric
no-op) fail closed. Initial no-op policy stricter than native FINISHED.
Native hidden/loose original vertices included; actual proof mandatory.

Exact singleton local visible selectable root mesh in OBJECT mode; one user,
no shape keys/custom normals/modification/dependency/animation/constraints/
rigidbody/particles/locks/delta/custom props/collection instance/other scene/
linked/override. Ordinary positive nonsingular Euler only. Native flags
origin/skip-child/auto-key false, actual raw pivot known. Global geometric
witness bounded across all Mesh IDs (selected plus unselected, known raw
attribute schema only, no silent omission); material ID/user/fake/slot refs,
diffuse/raw witness and node tree identity preserved. Target Mesh original
position and per-vertex coordinate are only permitted changed raw fields.
Topology, face winding/material slots/indices, UV/active/render/clone, colors/
generic attrs/index, hidden/select/sharp/seam/smooth flags, Mesh/Object IDs,
every object's full transform raw bits, saved native selected/active, all
scene cursors/raw pose, scene/frame preserved. Exact raw Float32 bytes for
known mesh/material numerical witness in before/after comparison.
Derived shader/normal/bounds appearance may follow world position, not promised
identical. No shape-key or world-preserving Origin to Geometry claim.

## Adapter contract (proposal only)

New op `geometry_to_origin`, exact data
`{target:"GEOMETRY_ORIGIN",object:"A"}`. Browser explicit singleton active must
match command object; existing native saved selection need not match browser.
No caller-supplied center, position, transform, or other object array.
Separate default-off metadata/proof/receipt; no reuse of old origin_to_cursor
or Snap commands. Only existing CORE17 certified pure structural/bit/witness
helpers imported unchanged, including preexisting stable module path; no
legacy request/plan/apply or public/shared source edits.

`plan(context,bpy.data,data,bpy.app.version)` returns native object, private
before witness, center mode, exact center vector, exact target per-vertex
coordinate sequence. Private RNA pointers never serialize. Owning adapter
should build bounded native source/target fingerprint and exact center bits,
raw scene/pivot/flags/cursor/transform/identity/saved selection and geometry
proof; one-use worker/archive-bound nonce, fresh same plan on commit and
exact native after receipt. `apply(context,bpy.data,data,enabled=True)`
stages only target native selected editable and invokes actual native
origin_set, restores full original native selected flags and active in
finally, updates native layer, verifies all protected and planned raw
positions. Returns `{target,object,centerMode,center}`. Default false.
Every exception (including failed after-write check or selection restoration)
must rollback original checkpoint/discard pending output. Leaf never saves.
No UI/backend activation without independently measured native dual proof,
HTTP exact rollback+history/owner guards, actual browser and full gate.
