# UV-04 native edit map activation

From the workspace root with Blender 4.3.2:

```sh
for case in native guards archive; do
  UV_ACTIVATE_PROBE="$case" blender --factory-startup -b -t 1 --python-exit-code 1 --python test/modules/uv-04/test_uv_activate.py
done
```

API: `uv_activate_block(obj,limit,*,uv_metadata)` and `activate_uv_layer(obj,{uvMap:exactTarget,fromMap:exactCurrent},limit,*,uv_metadata)` returning `{uvMap,fromMap}`. This is a native edit-focus write, not a browser UV preview change. Existing names are exact (including whitespace and native casing). Missing, stale or already-active requests are rejected; the native setter is never called with a raw user-supplied numeric index. Only `mesh.uv_layers.active_index` is written, with markers, ordinary attribute/color focus and schema postconditions. There are no UV coordinate, lazy flag, material, topology, scene selection, mode or render/clone setters.

Blender 4.3.2 allows activating imported maps at index 8 and beyond: eight is the native **creation** limit, not the switching limit. The command shares the UV-01 64-layer metadata cap; the sixty-fourth map can be activated, too many imported maps are rejected. No-map state is native index -1 / None. With existing maps raw index -1 clamps to 0 and assigning `.active=None` does not clear it; these are not exposed as product operations. The native generic mesh attribute None focus is separate and is preserved.

Native tests verify two independent Mesh IDs sharing data, raw coords/flags incl. absent flags, exact render/clone/ordinary and color selection, hidden/unwritable targets, actual view-layer selection restriction, stale names and injected setter rollback, and separate before/after native archive reopening. The independent native tests complement the HTTP and browser regression.


The separate read helper `uv_layer_roles(obj,limit,*,uv_metadata)` reports `{render:exactNameOrNull,clone:exactNameOrNull}` from only the native role markers on the validated UV-01 map list. It does not change `uvInfo`, does not read per-corner flags or coordinate values, and does not consult write eligibility. The active edit map is still represented separately. No maps, unavailable/invalid native metadata, name mismatches, ambiguous duplicate role markers, and the existing 65-map over-cap case return two null roles. The probe checks separate render/clone names at 4 and 64 existing maps, the role read on a visible nonselectable object, and preservation before and after an active edit-map change.
