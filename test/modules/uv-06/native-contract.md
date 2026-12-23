# UV-06 native Average Islands Scale

From the workspace root with Blender 4.3.2:

```sh
for case in semantics aspect budget; do
  UV_AVERAGE_PROBE="$case" blender --factory-startup -b -t 1 --python-exit-code 1 --python test/modules/uv-06/probe_average.py
done
for case in native invalid limits archive; do
  UV_AVERAGE_TEST="$case" timeout -k 1s 14s blender --factory-startup -b -t 1 --python-exit-code 1 --python test/modules/uv-06/test_uv_average.py
done
```

## Contract

`uv_average_block(obj,limit,*,uv_metadata)` checks eligibility without reading UV coordinates. `average_uv_islands(obj,{uvMap:exactActiveName},limit,*,uv_metadata)` returns `{uvMap,changedLoops,faces,loops}`. Only the existing original active UV layer is eligible; the operation is whole-layer, not based on web or old native 3D face selection. Native scratch Edit Mode selects all original faces under FACE/UV_SYNC and calls `bpy.ops.uv.average_islands_scale(scale_uv=False,shear=False)`: uniform island-scale normalization, no independent U/V scaling, no shear correction. This is **not** auto unwrap or Pack Islands; the resulting coordinates may overlap other islands or leave the 0–1 tile. No clipping or repacking is done.

The source must be a visible/selectable local single-user original object-mode mesh with no hidden elements, modifiers, animation, shape keys, or active UV pins. No more than 2,000 faces / 12,000 corners, with existing whole-mesh limits also respected. A true pin on a non-active map is allowed and is not changed. Flag state comes only from exact existing typed Boolean corner attributes; no specialized getters materialize absent flags. Input and output active UVs must be finite and within ±1,000,000, and all source 3D faces and input/output UV faces must have usable area. If every output axis differs by at most 1e-6, return a no-change rejection without writing.

The calculation runs in a disposable mesh and scene with effective material slots retained; the base source mesh, source UV roles, original flag schema, current Blender selection and other scene state are preserved. Copyback uses only generic writable CORNER/FLOAT2 attributes for the active map's changed corner coordinates. Scratch and source are protected from implicit CustomData sharing across distinct Mesh IDs.

## Blender 4.3.2 evidence

- Identical local 3D areas and UV areas .015 and .135 became .075 and .075; UV widths .10 and .30 both became about .2236068. The result can extend into negative UV. On local geometry area ratio 1:4 with equal .04 input UV areas, output areas became .016 and .064. Coordinates above 1 likewise remain untouched by tile constraints.
- On the representative already-normalized layout, a second native call returned FINISHED with zero float32-coordinate changes. Native FINISHED is also possible for collapsed UVs or degenerate 3D geometry and is not sufficient for success. Native Average Islands Scale moved a true pin in the probe; the product intentionally refuses pinned active maps.
- An orthogonal-island fixture with object scale (2, .35, 3.9) gave the same result with and without the transform; this operation is scoped to the original base mesh. A square vs. rectangular generated active-image fixture also gave equal results in this background context, not a general texture aspect guarantee.
- Native operator-only elapsed time on this host for 2,000 islands / 12,000 corners was 7.7–9.9 ms across three independent runs of the same fixture. This does not include mesh setup, archive IO, or all possible artwork.
- The regression test compares the actual raw native UV output, validates no changes on rejection (including independently owned Mesh IDs with shared starting storage), and reopens the temporary pre/post Blender files. HTTP and UI acceptance tests are colocated with the native witnesses.
