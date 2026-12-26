# UV-11 Smart UV Project — leaf module (not yet wired)
Issue #298; base 8fb5e41. Native Blender 4.3.2. Run:
```sh
node --test test/modules/uv-11/smart-project.test.mjs
blender -b --factory-startup --python-exit-code 1 --python test/modules/uv-11/test_smart_project.py
```
Uses bpy.ops.uv.smart_project on isolated copy of original mesh; native parameters angleLimit degrees 0..90, islandMargin 0..1, areaWeight 0..1, SCALED/ADD/FRACTION, three native axis rotation modes, correctAspect and scaleToBounds. The current active UV map must exist. Original selected corners only are copied; other maps, geometry, UV flags and unselected coordinates are retained. Native smart projection may reposition selected pinned UVs; pins themselves are retained. No save or persistent revision by the leaf itself. Preview returns coordinates with no writes. Native direct independent geometry/UV fixture agrees on selected corners within 1e-6; invalid angle/duplicate face/stale map rejected; preview, unrelated UV and saved native reopen verified. Frontend tests confirm defaults, invalid inputs, cancelled/stale scope. Blender 5.3.1 and production main integration not yet verified. See core-handoff.md for temporary browser/undo and non-square texture verification.
## CORE integration proposal
Worker loads UV-11 and injects existing uv_read.uv_metadata and uv_unwrap module. Add `uv_smart_project` action and optionally read-only preview, using same epoch/revision/object/map/selection fence as UV-02 and normal confirmed native checkpoint path. App uses smartProjectCommand(), original U menu disabled placeholder uv-smart-project, F3 catalog, explicit confirmation dialog with numeric controls and drop-downs; keep UV editor drawing and map selection. Enable only on valid scope. Native HTTP/reopen/undo and real browser menu/F3/Cancel acceptance follow integration; no performance test.

## Parameter dialog and extended verification
`UvSmartProjectDialog.vue` provides all seven native options, explicit confirm/cancel,
initial cancel focus, bounded numeric inputs and a latched parent scope-invalidated
state. Run the real Chromium leaf fixture (not production):
```sh
CHROME_BIN=/path/to/chrome-headless-shell node --test test/modules/uv-11/browser.test.mjs
blender -b --factory-startup --python-exit-code 1 --python test/modules/uv-11/test_smart_project_variants.py
```
Chromium verifies default angle, cancellation via Esc, invalid 91° rejection, actual
keyboard/mouse edits to 45° and aspect toggle, and one confirmed payload; invalidated
scope cannot submit. Three independent native scenarios cover adjoining and disjoint
faces, a concave n-gon, triangle, folded surface, all three margin and rotation modes,
area weights, scale bounds, selected and unselected pin flags. All selected coordinates
matched direct Blender 4.3.2 operators exactly; unselected coordinates, untouched map,
UV flags and original topology remain unchanged. Additional scope and actual image-specific aspect tests are in test_smart_project_scope.py. UV-11 now has independent scope validation using the common mesh limit, not UV-02 subset limits. Blender 5.3.1 remains unverified.
