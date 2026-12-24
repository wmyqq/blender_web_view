# UV-09: native Reset UV for selected original faces

Verified on Linux Blender 4.3.2.

- Command `uv_reset {uvMap,ids}`: `uvMap` is the exact existing native active map name; `ids` explicitly lists 1–2000 different raw polygon IDs. The UI takes the current **3D face** selection, not vertices, edges, UV editor point-selection or the currently browsed inactive map. No more than 12000 explicitly selected original face corners and the existing editor-wide mesh size limits. Reply `{uvMap,selectedFaces,changedLoops}`, both counts.
- The actual action is `bpy.ops.uv.reset()` executed in disposable native FACE edit mode with UV selection sync and exactly those face IDs. Blender assigns each face its independent default shape: the standard triangle; the four-corner unit square; or a multi-sided shape on the unit tile's inscribed circle. Independent defaults can overlap one another or unselected UVs. This is not Unwrap, Pack, projection from a view, stretching based on the 3D geometry, or a request to make a new layer.
- Source holds an existing active map. Native would allocate one for a missing map; the candidate explicitly refuses that path, never creates or activates maps, and keeps all old pin/selection flags, edit/render/clone roles, generic/color focus, original selection, topology, and material slots. Adjacent unselected faces keep exact original coordinates even if the source UV edge was continuous with a selected face.
- Native Reset moves coordinates on selected true pins while keeping the flag set. Therefore an actual selected pinned corner rejects the entire request; unselected pins on the active layer and any pins on other maps remain unchanged, do not block, and are never cleared. The general `uv_reset_block` is independent of submitted face IDs, so this check is performed during the command.
- Existing active UV and original XYZ values must be finite and within ±1,000,000, consistent with other computed UV commands. Zero-initialized UVs and finite collinear or coincident-position geometry are eligible when the native face ring has valid ordered corner and edge references and distinct original vertex IDs. Selected output must match each Blender default pattern with checked FLOAT32 rounding bounds for large N-gons. No coordinates are normalized or synthesized during validation; selected values come directly from Blender and all unselected coordinates remain exact. Exact repeated native results produce no writes/no new revision.
- Candidate is conservative around unsupported source state: only visible, selectable original local single-user Object Mode meshes with corners; no hidden elements, attached modifiers, animation or shape keys. Bound materials and valid overrides are allowed. Generic typed FLOAT2 writes detach implicitly shared RNA buffers; temporary BMesh schemas (which can eliminate unrelated empty flags) are never copied back. Failed validation or known write errors leave the archive untouched, with an independent original-data witness.
- Standalone limit tests with native mesh inputs: 500-, 1000-, 12000-corner N-gons accepted; 12001 rejected. Actual measured complete native leaf runs were about 0.010 s, 0.021 s and 0.238 s, respectively, on the test computer. These are timings of those fixtures, not viewport FPS or guaranteed latency. 2000 selected triangles pass and 2001 reject.

Fixed release source: [Reset operator and implicit creation condition](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/uvedit/uvedit_unwrap_ops.cc#L3318-L3360), [per-corner native template and selected-face writes](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/mesh/mesh_data.cc#L106-L208).

```sh
for case in scope pin absent_empty; do
  UV_RESET_PROBE=$case blender -b --factory-startup --threads 2 --python-exit-code 1 \
    --python test/modules/uv-09/probe_reset.py || exit
done
for case in native scopes invalid limits archive; do
  UV_RESET_TEST=$case blender -b --factory-startup --threads 2 --python-exit-code 1 \
    --python test/modules/uv-09/test_uv_reset.py || exit
done
```


## Blender 5.3.1 targeted witness (test-only adaptation)

The independent native scratch oracle has a runtime-specific witness for a legacy per-map selection attribute: 4.3.2 may drop the existing `.vs.<other map>` during its native BMesh round-trip, whereas the actually observed exact 5.3.1 oracle retains it. The fixture emits its actual runtime version; the assertion checks the corresponding observed native side effect. Neither production archive preservation assertions nor original reset geometry, selected-face, pin/selection, nonactive UV map, malformed-request/no-write and undo checks are weakened. No production UV reset or Web UI code changed.

Targeted real HTTP/native tests on exact witness tree `e4bed8fe`: Linux Blender 4.3.2 1/1 (41.93 s total) and official Linux Blender 5.3.1 1/1 (20.02 s total), zero failures, cancellation, skips or todos. Includes the independent native reset oracle, source and reopened archives, explicit selected original face scope and exact history witness. This is a targeted acceptance of the HTTP test/fixture pair only, not a claim that every optional native script above was rerun, the full application passed 5.3.1, all legacy attributes are supported, or Windows was validated. Timings are fixture runs.
