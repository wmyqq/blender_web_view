# Object Snap — Selection to Cursor (Keep Offset), gated draft

This is an **unwired, default-off source leaf**, not implemented menu support. No legacy
`objects_to_cursor` behavior or shared `server/worker.py`, `server/index.mjs`,
`src/App.vue` changes. Exact initial baseline d412af7c1588828559675a91eea09643e8b28682.
CORE15 cursor reset and CORE16 object shading are independent.

## Semantics and gate

Blender native source [4.3.2 snap](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/space_view3d/view3d_snap.cc)
and [5.3.1 snap](https://github.com/blender/blender/blob/v5.3.1/source/blender/editors/space_view3d/view3d_snap.cc)
resolve selected object origins with `use_offset=True`, then one shared delta.
The first proposed subset is 2–64 ordinary independent local selected meshes, explicit
active within exact set, native raw MEDIAN_POINT, no hierarchy/locks/animation/constraints/
modifier/shape key/shared mesh/collection instance/incoming ID references/unsupported flags.
Unknown RNA, custom split normals, or unsupported generic attribute schemas refuse. No fallback to UI pivot.
Other pivot modes, mixed selection, per-object/no-offset/grid/active rows remain disabled.

The candidate uses guarded RNA location writes only. **It is not the Blender operator.**
The independent oracle in the tests must execute `bpy.ops.view3d.snap_selected_to_cursor`
with a real VIEW_3D/WINDOW context, `poll()==True` and `FINISHED`. 5.3 optionally
passes `use_rotation=False`; 4.3 lacks that property. If authentic context is not
available, produce BLOCKED, not PASS, and keep the draft disabled. No formula replaces
the oracle. Initial v2 official Linux 5.3.1 actual VIEW_3D/WINDOW operator with
use_offset=True, use_rotation=False FINISHED, observed evaluated Base A/B/C.
Native reopen confirmed A=(1,-3,2), B=(7,0,3), C=(16,-6,7), D unchanged;
v2 leaf refused pre-write on required .edge_verts type INT32_2D, no saved leaf.
The original v2 source and archived result are preserved. Full native protected
witness also exposed a factory orphan material dropping on native second save;
v3 fixture removes only leftover unused factory-startup data before authored fixture
creation. Comparator remains exact, not relaxed. V3 actual matching official Linux 5.3.1 passed independent native operator and
candidate/reopen comparisons for median, fractional, and cancellation-ACB;
all three native vs candidate JSON witnesses are byte-identical. Median exact
output above; fractional evaluated Base C/A/B with A .7999999523162842,
B .8999999165534973, C .9999999403953552; cancellation Base A/C/B, C X
.0002099999983329326. All tested requests reversed as C/B/A. V4 expands
protected owner/cursor raw bit witnesses and requires both actual ABC and ACB
cancellation paths, not just an either-value acceptance. V4 source has NOT yet
been native-tested; dual oracle, cross-order and negative suite still due.

## Native binary32 precision and evaluated order

Both actual native sources accumulate centroid in float32, multiply by float32
reciprocal rather than divide in double, subtract cursor, then per object add
world origin to offset, subtract original world origin, and add that parent-relative
delta to original location (no parent in this subset). All intermediate rounding
is preserved, including roundoff from the apparently redundant origin add/subtract.
[4.3.2 object calculation 482–515](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/space_view3d/view3d_snap.cc#L482-L515)
and [centroid 784–810](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/space_view3d/view3d_snap.cc#L784-L810);
[5.3.1 object calculation 538–566](https://github.com/blender/blender/blob/v5.3.1/source/blender/editors/space_view3d/view3d_snap.cc#L538-L566)
and [centroid 905–931](https://github.com/blender/blender/blob/v5.3.1/source/blender/editors/space_view3d/view3d_snap.cc#L905-L931).

Do not iterate names in request or alphabetic order. The centroid macro walks
the evaluated view layer Base linked list ([4.3.2 layer.cc](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/layer.cc#L1890-L1977),
[5.3.1 layer.cc](https://github.com/blender/blender/blob/v5.3.1/source/blender/blenkernel/intern/layer.cc#L1970-L2066)).
RNA [4.3.2 ViewLayer.objects](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_layer.cc#L589-L600)
and [5.3.1 ViewLayer.objects](https://github.com/blender/blender/blob/v5.3.1/source/blender/makesrna/intern/rna_layer.cc#L614-L625)
expose that object_bases list; RNA [4.3.2](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_depsgraph.cc#L494-L500)
and [5.3.1](https://github.com/blender/blender/blob/v5.3.1/source/blender/makesrna/intern/rna_depsgraph.cc#L491-L498)
view_layer_eval both get the same actual evaluated ViewLayer. Bind each original
by exact evaluated pointer, require all present/unique, require original/native
evaluated world origins bitwise equal to root locations. No fallback if unavailable.
Subnormal intermediate arithmetic is rejected. A signed-zero-only displacement
does not satisfy no-op policy. V3 already checked selected local/world translation
bits exactly; V4 also checks every owner raw native float32 world matrix, location,
Euler/quaternion/axis-angle, scale and cursor raw pose channels. Numeric comparison
remains for identity and protected structural data. Independent reopened JSON
comparison canonicalizes text so signed zero is not silently treated equal. These
strengthened checks do not broaden the accepted native scope. This source reasoning is not a
substitute for the actual operator oracle. Explicit fractional/.1/.2/.3 and large
positive/negative cancellation oracles with reversed request order and archived
actual Base order are mandatory. Exact float32 output location/translation bits
must agree after native reopen, not just epsilon.

## Required native edge endpoint attribute

5.3 initial actual fixture's only unsupported type was `.edge_verts / EDGE /
INT32_2D`. This is native required topology storage, not user-authored generic
int2 data: [4.3.2 mesh.cc 452–460, 567–571](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/mesh.cc#L452-L571),
[5.3.1 mesh.cc 593–597, 1119–1123](https://github.com/blender/blender/blob/v5.3.1/source/blender/blenkernel/intern/mesh.cc#L593-L1123).
The RNA value is exactly two integers in both
[4.3.2 rna_attribute.cc 1184–1193](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_attribute.cc#L1184-L1193)
and [5.3.1 rna_attribute.cc 1646–1655](https://github.com/blender/blender/blob/v5.3.1/source/blender/makesrna/intern/rna_attribute.cc#L1646-L1655).
V3 witnesses only this exact name/domain/type and ordered endpoint pairs;
each integer must be in actual vertex range, data length and every pair must
exactly match public MeshEdge.vertices, and every nonempty edge domain must
have one such required layer. No other INT32_2D layer is allowed, nor wrong
type/domain, missing layer, or endpoint mismatch. Pure typed guard tests are not
native proof; a native unknown-int2 negative is included.

## Adapter contract (proposal only; never enable before dual proof)

- New explicit operation name, e.g. `objects_to_cursor_keep_offset`, separate from legacy.
- Request data exact `{target:"OBJECT_SELECTION_KEEP_OFFSET", objects:[...],active:"..."}`,
  unique 2–64 names and explicit active. Revision/auth/session ownership belong to existing
  transaction envelope; enforce those before leaf import/call. Never add default target or
  accept extra position from caller. Do not change old Shift+S.
- Call `plan(context,bpy.data,data)` only in current valid Blender context. This performs
  validation and bounded witness without writing. Do not claim a metadata capability
  from stale Web object flags alone; scope availability must include fresh backend proof.
- `apply(context,bpy.data,data,enabled=True)` is explicit gated call only within rollback-
  owning worker transaction. Any exception, including unexpected RNA/API incompatibility
  and failed after-write verification, must abort and restore original checkpoint.
  No archive is saved by leaf. Only successful checked output may be saved and returned
  by adapter. Do not treat a leaf exception as a recoverable partial mutation.
- Fresh frozen UI scope, strict visibility and actual raw scene pivot/flag metadata,
  selected names/active/revision/scene/frame/current owner, including ABA/late click and
  all M43–46/CORE13–14 modal protections. Release UI owner before sending one exact write,
  use real history receipt. No client-only math, no later click if stale.
- Backend startup explicit opt-in kill switch and state capability default false until
  inspected exact combined runtime evidence; retain disabled UI row while no capability.
  Production tests must not be silently skipped due to a hidden kill switch.

## Oracle execution, after native slot allocation

Fresh separate paths for each native runtime. Use installed Linux 4.3.2 then matching
official Linux 5.3.1, independently; never reopen 5.3 archives in 4.3.
See test fixture README. No heavy execution performed at source-only checkpoint.
