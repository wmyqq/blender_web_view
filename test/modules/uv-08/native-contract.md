# UV-08: native Pin / Unpin on selected mesh faces

Verified on Linux Blender 4.3.2. Blender 5.x uses shared UV selection; the scratch scene disables Sticky Selection to retain exact per-face-corner Pin/Unpin semantics. The source scene's UV selection settings remain intact.

- Command `uv_pin`: `{uvMap: exact native active map name, ids: [raw native polygon IDs], pin: boolean}`. The web client must use its explicit 3D **face** selection. This is not a UV editor point-selection, vertex, edge, island, expand selection, or invert action. The same geometry vertex, shared edge or coincident UV position on an adjacent unselected face is not affected: pinning is per original UV face corner.
- The complete native action runs in a disposable Blender Edit Mode scene with FACE mode and UV selection sync, using `bpy.ops.uv.pin(clear=not pin, invert=False)`. The original archivable source never enters Edit Mode. The output must match the exact requested corner-wise changes, preserve original corner order, and preserve UV positions/layer roles before using only the named `CORNER/BOOLEAN` pin attribute for paste-back. Returns `{uvMap,pin,faces,changedLoops}`.
- If the active map initially has no pin attribute, pinning initializes that one exact native companion name. Existing all-false or absent pin data cleared again is a no-op; no attributes are materialized or deleted. Clearing a last **true** pin discards only that map's now-empty target pin layer, as native Blender does after leaving Edit Mode. Native BMesh may prune unrelated all-false flag arrays on conversion, so scratch attributes, scene, selection and topology are never assigned back.
- Imported UVs may overlap, coincide, or be zero-initialized: this operation does not unfold, move, pack or normalize them. The native source mesh's UV coordinates, roles, pre-existing selection, other layers and pin/selection flags, ordinary attribute focus and material slots all stay unchanged. Blender's hidden pin companion cannot be the visible generic active attribute; its raw hidden index state is tested across last-pin removal. Exact 63-byte UTF-8 map/67-byte derived names, absent flag reads, and distinct Mesh IDs with initially shared CustomData have native witnesses.
- Eligibility is conservative: visible, selectable original Object-Mode local single-user mesh without hidden elements, shape keys, animation or modifiers; ordinary materials and OBJECT overrides are allowed. The selected IDs must be unique integers, no more than 2000 faces, no more than 12000 selected corners, and within the pre-existing mesh editor budgets. Existing active map and exact companion names/types are validated. Native scratch evaluation refuses non-finite active UV or original vertex coordinates; finite zero or degenerate UVs remain pin-eligible. The UI can use general `uv_pin_block` without inspecting UV coordinates or knowing the submitted IDs.

Fixed-release source: [Pin implementation](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/uvedit/uvedit_ops.cc#L1192-L1266), [UV sync FACE loop selection](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/uvedit/uvedit_select.cc#L547-L571), [typed attribute detach path](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_attribute.cc#L352-L371).

Run standalone from the workbench:

```sh
for case in present absent generic; do
  UV_PIN_PROBE=$case blender -b --factory-startup --threads 2 --python-exit-code 1 \
    --python test/modules/uv-08/probe_pin.py || exit
done
for case in native scopes invalid archive; do
  UV_PIN_TEST=$case blender -b --factory-startup --threads 2 --python-exit-code 1 \
    --python test/modules/uv-08/test_uv_pin.py || exit
done
```

The optional HTTP GET query `pins=1` exposes the existing exact CORNER Boolean pin attribute per visible face corner without materializing any missing attribute. Malformed typed flags produce a pinWarning and ordinary UV geometry remains readable. The default query response is unchanged. The viewport draws real pinned corners separately from orange face selection, culls offscreen markers and coalesces markers in 4 CSS pixel cells, counting actual pinned corners. The ordinary mesh selection and history are not modified by viewing pins. End-to-end HTTP, cross-operation pin/unpin/unwrap/pack, and actual UI reader/Canvas checks are colocated.
