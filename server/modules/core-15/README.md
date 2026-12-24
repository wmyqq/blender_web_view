# CORE-15 — Native cursor-to-world-origin full transform reset

## Source contract

The separate release-conversion candidate enables only
`cursor_place {target:'ORIGIN_MATRIX'}` by default. Independent
`MODELER_DISABLE_CURSOR_ORIGIN_RESET=1` stops both server and worker and removes
the cursorOriginReset metadata. Existing cursor_place routes, CORE13/14 and all
mesh proof capability flags stay independent. The older `ORIGIN` target remains
position-only; all Shift+S paths are unchanged. Only the UI22 Object-mode Snap
submenu child uses this new full reset. Exact converted native/browser/full
gate acceptance is pending; this tree is not released.

Exact Blender 5.3.1 build source 6dba84d904e6:

- [view3d_snap.cc:1095–1121](https://github.com/blender/blender/blob/6dba84d904e6/source/blender/editors/space_view3d/view3d_snap.cc#L1095-L1121):
  the actual operator sets cursor matrix to identity with compatibility false.
- [rna_scene.cc:2481–2493](https://github.com/blender/blender/blob/6dba84d904e6/source/blender/makesrna/intern/rna_scene.cc#L2481-L2493):
  the writable cursor matrix RNA property normalizes the input matrix and uses
  the same native setter with compatibility false. Exact identity stays identity.
- [scene.cc:3808–3841,3883–3887](https://github.com/blender/blender/blob/6dba84d904e6/source/blender/blenkernel/intern/scene.cc#L3808-L3887):
  that setter changes location and the active rotation representation only, not
  rotation mode or inactive representations.
- [math_rotation_c.cc:1087–1118](https://github.com/blender/blender/blob/6dba84d904e6/source/blender/blenlib/intern/math_rotation_c.cc#L1087-L1118):
  the identity quaternion converts to zero axis-angle with Y axis.
- Blender 4.3.2 [native operator](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/space_view3d/view3d_snap.cc#L966-L991)
  and [native RNA setter](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_scene.cc#L2251-L2257)
  use the same identity setter. 4.3.2 operator is UNDO; 5.3.1 is not. Web archive
  history undo is independent of desktop undo flags.

Real headless mutation is exactly one `cursor.matrix = Matrix.Identity(4)`
assignment. This is the native RNA implementation of the transform reset, not
a replicated algorithm or proof that the VIEW_3D editor poll succeeds. Tests
record whether the independent actual editor operator can run through a real
screen area override, otherwise explicitly label RNA source-equivalent oracle.

## Bounds and receipts

- Same revision, exact new target, no client transform coordinates, no other
  keys. Ordinary local editable active scene, Object-mode worker, finite
  bounded location/rotation, normalized active quaternion or axis, valid
  rigid right-handed matrix; maximum 32 scenes / 4096 current-layer objects.
- Read-only optional top-level `cursorOriginReset` snapshot with native
  rotation mode, raw active representation, actual matrix/location and
  `needed`, null on unsupported pose, absent under the explicit kill switch or null on
  frame preview. Existing transformPivot shape is unchanged.
- Genuine raw canonical identity is a rejected no-op. An equivalent but
  noncanonical quaternion sign or zero-angle axis is reset intentionally
  through native canonicalization. No epsilon hides nonzero rotation.
- Exact native postcondition must retain rotation mode, both inactive channels,
  all other scene cursors, native layer/object identities, selection/visibility,
  mode, frame/subframe, pivot and world matrices. Verify again after snapshot.
  The standard worker/archive transaction restores old checkpoint on any
  exception, never commits a partial output. No claim of complete downstream
  dependency-graph equivalence for driven scenes.
- HTTP native oracle compares reopened archive raw pose, scene, native object
  transforms/selection, source mesh topology/UV/material and undo/redo bytes.
  Tests also cover malformed/stale/no-op/gate-off, unchanged legacy ORIGIN.

## Future integration

After actual dual runtime evidence, use exact current metadata (not inferred
location) to enable Snap Cursor to World Origin. The first UI22 context submenu integration alone uses this explicit target;
Shift+S (including edit mode) stays legacy position-only until a separate
explicit parity card. Retain
scope/revision/epoch/scene/frame/owner and modal cancellation rules. Existing
legacy direct placement/location-only API remains unchanged. A successful
operation clears both position and rotation while preserving native rotation
mode. Opening/canceling either menu must never commit.

## Test commands and honest state

Pure adapter tests (fake setter only) and static JS/Python validation:
`python test/modules/core-15/test_cursor_origin_reset.py`.
Native tests were authored before the exclusive slot. The converted native
regression is always discovered (no opt-in skip), positive server with kill
switch absent, negative independent kill control explicitly set to 1. Exact gated native
source bd77481d passed the official 5.3.1 targeted HTTP suite 1/1 in 39.60s
and Linux Blender 4.3.2 1/1 in 96.45s (same exact gated source); both runs
reported
all 12 direct independent editor oracles actually executed VIEW3D_OPERATOR per runtime,
11 positive archived readbacks + undo/redo matched, canonical identity
no-op and default-off legacy ORIGIN passed. Only test-only signed-zero JSON
normalization differs from original d5a1 native backend. Exact backend command:
`BLENDER_BIN=/absolute/path/to/blender node --test --test-concurrency=1 test/modules/core-15/cursor-origin-http.test.mjs`.
Requires built dist/index.html; run separately on actual Blender 4.3.2 and
5.3.1. Physical browser and full regression pending. No production release yet.

UI22 guarded integration requires an existing selected visible local editable
mesh (same 1–64 ordinary selection gate as other Snap children), exact native
rotation mode, location and active representation + rigid matrix metadata.
Only a genuine needed reset is available; a bare position at origin cannot
infer readiness. Captured metadata in the full scope key prevents stale
shallowRef nested changes; original/live scope rechecked before owner release
and one cursor_place ORIGIN_MATRIX command. Full reset clears both location
and rotation, preserves mode. No new shortcut/Shift+S path or fake geometry.
