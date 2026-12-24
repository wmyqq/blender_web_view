# CORE18: Selection to Cursor (without Keep Offset) — default-off, unwired

Source-only first leaf. No actual Blender command, archive, HTTP, browser or
release validation at this checkpoint. Based on CORE17 exact
60ff28c121046c8d6015e71015e84e7c99b845fe. No existing paths touched.

Native Blender menus set `view3d.snap_selected_to_cursor.use_offset=False`
([4.3.2 menu](https://github.com/blender/blender/blob/v4.3.2/scripts/startup/bl_ui/space_view3d.py#L1267-L1281),
[5.3.1 menu](https://github.com/blender/blender/blob/v5.3.1/scripts/startup/bl_ui/space_view3d.py#L1372-L1386)).
5.3 optional rotation is false by default and explicit false in the oracle
([native operator](https://github.com/blender/blender/blob/v5.3.1/source/blender/editors/space_view3d/view3d_snap.cc#L666-L707)).
Centroid/pivot is only read in offset branch
([4.3.2](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/space_view3d/view3d_snap.cc#L282-L307),
[5.3.1](https://github.com/blender/blender/blob/v5.3.1/source/blender/editors/space_view3d/view3d_snap.cc#L294-L324)).
Both independent-root object implementations copy cursor target, subtract world
origin, then add rounded delta to stored location
([4.3.2](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/space_view3d/view3d_snap.cc#L476-L519),
[5.3.1](https://github.com/blender/blender/blob/v5.3.1/source/blender/editors/space_view3d/view3d_snap.cc#L527-L568)).
4.3 skips selected descendants unconditionally, 5.3 only with offset; all
hierarchy/constraints are unsupported in this initial scope.

## Guarded candidate

- 1–64 distinct explicit visible selectable ordinary independent local root
  meshes, active selected, actual stored native mode OBJECT. Raw stored pivot
  must be one of five known enum values (MEDIAN_POINT, BOUNDING_BOX_CENTER,
  ACTIVE_ELEMENT, INDIVIDUAL_ORIGINS, CURSOR) but does not affect this calculation.
  Preserve pivot. Native origin/skip-child/autokey flags must be false.
- Exact structural/incoming ID checks retained from CORE17: no parent/children,
  modifiers, animation, constraint, rigidbody, position lock, shared Mesh,
  linked/override, custom normal, unsupported attributes, collection instance,
  custom property, nondefault delta channels or graph ambiguity. Existing
  known-schema budgets and exact protected witness reused unmodified.
- Bind original ViewLayer Base order for receipt, verify actual evaluated
  identity/world-origin bits equal native root location. No guessed ordering.
  Original/evaluated order can differ; there is no centroid or arithmetic
  order dependence because roots have no interdependency.
- Per axis `q = f32(p + f32(cursor - p))`, no Python/JS double fusion, no
  direct cursor assignment or common offset. Native Float32 can leave actual
  target a few ULPs from cursor. Unknown subnormal arithmetic refuses.
- Individual origin overlap is the operation, not geometry merge/weld.
  Deselecting or collision rejection would be incorrect. Do not alter local
  geometry, object/mesh/material identities, raw world basis, rotation/scale,
  UV/color/generic attributes, raw cursor, scene/frame/mode/flags or saved
  Blender active/selection. Reuse protected native float32 witness.
- Include numerical no-op members in plan and verify exact expected coordinate
  bits for them too. Require at least one actual numerical move overall (pure
  signed-zero-only displacement across whole batch is no-op). The native
  operator may report FINISHED with no displacement; Web deliberately rejects
  all-no-op history writes. For a mixed batch preserve native per-member q,
  including any signed-zero result; changed names are the numeric subset.

## Adapter hand-off (no public wiring yet)

Exact request data `{target:"OBJECT_SELECTION_TO_CURSOR",objects:[...],active:"..."}`;
operation proposal `objects_to_cursor_individual`. Separate from legacy
`objects_to_cursor` and CORE17 `objects_to_cursor_keep_offset`. Additional keys
including use_offset/use_rotation/position reject before any context read.
Keep old endpoint, all menu routes, existing proof and helper files unchanged.

The certified `object_keep_offset` module is import-only (worker already imports
it via a private module path; standalone fixture explicitly adds that known
sibling path). Only import stable primitive/witness/structural functions:
member_safe, local_id, collection_tree, scene_flags, evaluated_origins,
context_witness, owner_transform_bits, rounded, bits, finite and caps.
Never call CORE17 request/strict_context/plan/apply or fake median/pivot.
The local structural membership checks duplicate only the narrow verified
context parts in order to keep existing shared helper immutable.

`plan(context,bpy.data,data)` returns (request-order obs, private before witness,
proposed map insertion-ordered in actual original Base order, changed_names numeric
subset in that order). Private pointers and witnesses never serialize over HTTP.
`apply(...,enabled=True)` returns exact `{target,objects,active,changed}`.
Default false, do not connect unless dual actual oracle succeeds. No common
offset field. A public adapter must bind per-member before/after/matrix
binary32 bit fields, native original Base order, numeric changed subset,
scene/frame/subframe, raw native pivot/false flags, cursor bits and saved native
active/selection, with exact archive-bound one-use preflight/commit/cancel.
Any exception (even unexpected RNA or after-write witness failure) must rollback
owning worker and discard output. Leaf never saves .blend. Don't compute
geometry in UI; only schema/bits/actual native receipt validation. Distinct
proof kind and separate metadata, default-off capability. Existing Keep Offset
requires every changed member+median+common offset; do not broaden it to
accommodate new row. New proof retirement must interlock with all other owners.

No native tests executed yet. Read test README for actual oracle matrix.
