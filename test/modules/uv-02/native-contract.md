# UV-02 native regression probe

From the repository root with Blender 4.3.2:

```sh
for case in native invalid islands flags selection archive; do
  UV_UNWRAP_TEST="$case" blender --factory-startup -b -t 1 --python-exit-code 1 --python test/modules/uv-02/test_uv_unwrap.py
done
```

UV-02 uses the chosen Angle Based or Conformal method with fixed settings: `correct_aspect=False`, `use_subsurf_data=False`, `use_weights=False`, `fill_holes=True`, `margin_method="SCALED"`, and `margin=.001`. These settings apply to this command, not to Blender's defaults. Native Unwrap arranges the selected islands; it does not globally pack the UV map or prevent overlap with unselected islands.


Do not iterate `MeshUVLoopLayer.pin`, `.vertex_selection`, or `.edge_selection` on the source: Blender 4.3.2 can create absent attributes on these access paths. Source flags are read only from exact existing `.pn.<map>`, `.vs.<map>`, and `.es.<map>` BOOLEAN/CORNER attributes. Missing flags mean false without creating them. The flag-schema probe covers success, rejection, exact 63 UTF-8 byte map names, name/domain conflicts, and different Mesh IDs with initially shared data.


The [native RNA implementation](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_mesh.cc#L958-L1005) explains the lazy writes. The [derived-name implementation](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/attribute.cc#L1032-L1054) and [native name capacities](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesdna/DNA_customdata_types.h#L47-L48) explain why a 63-byte UTF-8 map name plus its four-byte prefix fits. The regression probe verifies two different maximum-length UTF-8 names that share a leading prefix.


The selection case uses Blender's native view-layer selectable objects: a directly or ancestrally restricted collection may contain a visible object whose own hide-select flag is false. Such a target is rejected without writing. The same hierarchy is accepted for a mesh with an independent unrestricted collection path.


## Blender 5.3.1 targeted witness (test-only adaptation)

The independent fixture/oracle witness now branches on the actual exact 5.3.1 runtime using generic typed pin and shared UV selection attributes instead of its unavailable/changed legacy MeshUVLoopLayer accessors. Existing 4.3.2 witness behavior, explicit selected-corner scope, pin/seam/nonactive map checks, authored shared flags, refusal and byte-exact archive undo/redo assertions remain. No production UV unwrap solver, write path or Web UI changed in this adaptation.

Targeted real HTTP/native test on exact witness tree `222e6ebb`: Linux Blender 4.3.2 1/1 (32.74 s total), official Linux Blender 5.3.1 1/1 (17.20 s total); zero failures, cancellations, skips or todos. Bare source / successful archive / no-op native reopen preserved attribute counts 16/16/16 (4.3.2) and 14/14/14 (5.3.1), active UV flag attributes absent in all three snapshots. The HTTP case compares both native Angle Based and Conformal outcomes with independent native archives. The six separate native Python witness cases above (`native`, `invalid`, `islands`, `flags`, `selection`, `archive`) also passed on each real runtime, 12/12 total with version/case PASS markers, on the same exact witness source. These direct Python invocations are separate from default-discovered Node test leaves. No full-application 5.3.1 or Windows compatibility claim. Timings are fixture runs, not performance guarantees.
