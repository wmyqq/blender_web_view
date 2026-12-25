# UI23: Native grid view-classification foundation (source only)

## Narrow implemented repair

The existing browser keypad-roll path takes exactly 15° and already changes
the internal view key to free/user ("iso"). In the previous source, it did not
refresh the visible grid selection at that transition. An orthographic front
or side grid could remain enabled after the camera was classified as a user
view. Refresh the existing gridView immediately after that existing key
change. No new geometry, picking, grid density, native view persistence,
object operation, or Snap command is introduced.

Official Blender dual source rationale: [4.3.2 view roll L32–55](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/space_view3d/view3d_navigate_view_roll.cc#L32-L55)
and [5.3.1 view roll L34–57](https://github.com/blender/blender/blob/6dba84d904e6d8ed72ba6c96396bd0417bf821b5/source/blender/editors/space_view3d/view3d_navigate_view_roll.cc#L34-L57).
Native roll only retains the axis label for an exact 90° roll when the
existing view is axis aligned and that policy is requested. The ordinary
non-90° path becomes free/user. Blender Link's existing 15° keyboard step
falls into that branch; repeated steps or reversing the roll do not justify
inferring axis metadata from the final quaternion.

The test executes the literal production gridView and stepRoll functions
with real Three orthographic/perspective cameras, the existing roll helper,
and simple visibility objects instead of a WebGL renderer. It checks all
six initial cardinal classifications, resulting floor/axes flags, exact eye,
pivot and projection preservation, invalid/blocked roll, reverse and
repeated roll. This is source-level regression evidence only; not a visual
native/browser parity claim. Both grid-snap rows stay disabled.

## Future dedicated gated native metadata (not implemented)

The actual native grid source is the active SpaceView3D + real WINDOW region
and scene, not saved arbitrary layout or current fixed GridHelper. Proposed
isolated read-only capability (example names, not an activated API):

- nativeGridEnabled=true only when independent explicit development gate is on
  and the validated native runtime can supply the requested scope.
- nativeGridContext includes blocker, scene/frame/subframe, intended active
  workspace/screen/view-region identity; actual SpaceView3D overlay.grid_scale,
  grid_subdivisions, grid_scale_unit (float32 bits), scene.unit_settings.system
  and scale_length; RegionView3D.is_perspective and is_orthographic_side_view,
  projection enum/window_matrix/region dimensions and overlay visibility.
  Verify actual window.screen association and unique active VIEW_3D/WINDOW,
  not inactive screen fallback. Do not expose process-local native pointers
  or write archive/layout to acquire metadata.
- First subset only NONE ordinary perspective or verified free non-axis
  orthographic, positive native G and bounded safe subdivisions, actual base
  unit step equals G bit-exact. Source-supplied positive scalar, not 1.0
  default. Axis orthographic later requires width and P00 exact projection
  (native threshold 12/(region width × P00), first native step strictly
  greater, else final), unit-system tables and DPR/resize calibration, all
  actual native witness first. See [4.3.2 grid functions](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/space_view3d/view3d_draw.cc#L768-L881)
  and [5.3.1 grid functions](https://github.com/blender/blender/blob/6dba84d904e6d8ed72ba6c96396bd0417bf821b5/source/blender/editors/space_view3d/view3d_draw.cc#L623-L737).
  RNA grid_scale_unit is base only and has inactive-screen fallback, so
  cannot alone certify view. Native axis boolean is not projection boolean.
- Browser nativeView currently defaults unknown saved view to iso; don't
  silently interpret imported axis alignment from quaternion or saved label.
  Require explicit native axis metadata plus verified camera classification.
  The new roll repair is not a general native-view metadata solution.
- Later browser grid-lattice renderer shares exact native step metadata,
  draws world-origin lattice in active plane (Blender (X,Y,Z) -> Three
  (X,Z,-Y)), distinguishes actual snap step from adaptive visible overlay
  levels, labels actual increment and blocks operation if no matching
  visual lattice can be verified. Viewport current generation binds camera,
  projection, zoom, region dimensions/DPR and overlay state; source gate
  absent/unverified leaves original display and both Grid Snap rows disabled.
- Later actual stock operator witness using native window/area/real WINDOW
  region temp_override, region matrix update, poll, true readback both
  versions including G≠1, near/far zoom, negative/positive half ties, no-op,
  original cursor rotation/geometry/selection invariants. Native source
  float32 results and archive checkpoint exact. Distinguish Blender 5.3
  Cursor to Grid's omission of native Undo flag from project journal undo.
  Actual browser test must verify matching lattice/step/density/plane
  rendered and real menu operation. No native/browser execution here.

This card only repairs the observed stale classification seam and records the
separate prerequisites. Do not activate Cursor to Grid or Selection to Grid.

## Cumulative restore-plane correction

On exact later cumulative viewport blob 25e13621, two restoration paths
still selected axis grids from a stored view key without testing the actual
projection. Saved workspace views pass the pose's PERSP/ORTHO plus the saved
cardinal key to nativeView. Restoring Local View likewise retains the saved
camera object and label. A perspective front/back/side/left classification is
not an axis ORTHO grid: native overlay uses the XY floor branch for perspective
or USER views. Fix both paths (only grid plane selection); keep the stored
view key so toggling back to orthographic retains its known axis classification.

Official source references: Blender 4.3.2 overlay_grid.cc:112–134, and
overlay_next_grid.hh:203–224; exact 5.3.1 6dba84d904e6 overlay_grid.hh:244–250
and subsequent aligned branch. The native grid scale/snap increment remains a
separate calculation in view3d_draw.cc. No density, grid geometry, display
settings, camera math, native state, snapping, or metadata is changed.

The new pure test extracts actual viewport nativeView, localView, project,
and gridView with real Three cameras and a narrow pose observer; it verifies
all seven labels × both projections and the restore/toggle paths. Earlier
actual-source roll tests are retained. This does not exercise WebGL pixels,
Blender GUI, native snap steps or archived native viewport metadata.
