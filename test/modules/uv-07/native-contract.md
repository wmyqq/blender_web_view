# UV-07: native UV map rename

Verified with Linux Blender 4.3.2.

- Explicit command `uv_rename`: `{uvMap: exact stored old name, newName: exact requested new name}`. Select any existing map; choosing it in the viewer does not activate it. Returns the two names. No creation, deletion, copy, sorting, or recalculation.
- Source may contain imported boundary whitespace. New name uses the UV-03 exact 1–63 UTF-8-byte rule, without trimming or normalizing; no control characters, leading/trailing ECMAScript whitespace, reserved `.pn./.vs./.es.` prefixes, or existing base or derived attribute names. Explicit no-op is rejected. Up to 64 already present layers can be renamed; there is no UV layer allocation.
- Uses Blender’s existing `MeshUVLoopLayer.name` RNA setter. Renaming keeps the layer's index and edit/render/clone identities, native UV values, and existing UV pin and vertex/edge-selection companion values. No companion is created if absent. The generic attribute selection follows the same attribute if it refers to this map; otherwise it stays unchanged. Color focus, other attributes, topology and selection are unchanged. Ordinary typed attribute reads do not invoke Blender's lazy selection/pin getters.
- Blender’s setter derives the exact companion names and can silently apply suffixes without checking the companion domains/types. The command rejects malformed source companion data and occupied destination names. The scratch rename must produce exactly the expected layer names and focus, byte-equal float32 coordinate buffers, and unchanged native Boolean flag values before mutating the source. In 4.3.2, 63-byte UTF-8 map names mean 67-byte companion names; both exact maximums verified. Distinct Mesh IDs sharing attribute storage keep their previous names and data.
- Eligible source: original visible and selectable local single-user Object-Mode mesh with corners and within editor limits, no hidden elements, shape keys, animation, modifiers or any bound material; genuinely empty material slots are allowed. Direct external object or mesh ID references block the write; the command does not scan indirect collection/node dependencies or external files and never updates name references. For example, the native setter leaves named UVMap, NormalMap, Tangent and Attribute shader node strings unchanged. Fallible source operations must be guarded by the worker's save/reload transaction; the module only reverses a known complete native rename, never guesses repair.
- General `uv_rename_block` is suitable for metadata-only UI eligibility; per-target namespace validation and known direct ID references are checked at submit, not per snapshot.

Source pointers fixed to the tested release: [RNA name setter](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_mesh.cc#L135-L143) and [attribute rename and companion propagation](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/attribute.cc#L239-L315).

Run from the workbench:

```sh
for t in semantics collisions dependencies; do
  UV_RENAME_PROBE=$t blender -b --factory-startup --threads 2 --python-exit-code 1 \
    --python test/modules/uv-07/probe_rename.py || exit
done
for t in native invalid scopes archive; do
  UV_RENAME_TEST=$t blender -b --factory-startup --threads 2 --python-exit-code 1 \
    --python test/modules/uv-07/test_uv_rename.py || exit
done
```
