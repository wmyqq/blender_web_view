# MESH23 原生比例移动

Linux Blender 4.3.2 candidate; no Windows/5.x claim.

- `POST /api/proportional-preview` authorized same-origin JSON body exactly
  `{object,revision,ids,radius,connected}`. Native read-only reply echoes
  the original scope (including ID order) plus `vertexCount,weights`,
  dense original vertex-index order. No source or history write. Client
  discards delayed replies by local generation and exact scope.
- `POST /api/edit` operation `proportional_move`, exact data
  `{ids,radius,connected,delta:[worldX,worldY,worldZ]}` with normal
  object/revision guard. Native operator runs independently on the actual
  requested delta; client never sends influence weights. Returns usual
  snapshot plus `proportionalMove:{movedCount}` and `selected:ids`.
  Native original object selection and mesh selection data remain intact;
  browser selected IDs are a separate response field.
- Both calls use real Blender EDIT-mode GLOBAL 3D Smooth translation in a
  disposable scene; source native Mesh never enters Edit Mode. The scratch
  reproduces original coords, original native edge order/direction, face
  cycles and loop edge IDs, and uses POINT provenance IDs through operation.
  Only native readback coordinates are written to the original on commit.
- Conservative scope: original local editable exclusive Object and Mesh,
  truly selectable; no linked/override/evaluated/runtime/missing IDs,
  shape keys, animation, constraint/parent, modifier (including disabled),
  edit symmetry, authored custom corner normals, hidden or malformed
  hide attributes, native auto merge / face-data correction / snap or
  alignment, independent-origins pivot. Only 1–10,000 original vertices
  and existing 30k edge/face / 120k loop bound. Positive, finite orthogonal
  matrix (scale 0.1–10); source local ±100, world ±10000. Native result
  coordinates must remain in existing ±10000 local/world worker envelope.
  Further proportional moves are disabled if a move exceeds the stricter
  original-source local ±100 envelope.
- Native preview derives scalar influence from a bounded world-axis
  sample of amplitude 16 (choosing the axis with strongest local inverse
  signal), then independently checks range, axis residual and selected
  point factor. Unselected near-zero positive factors are not rounded
  away. Selected IDs are canonical exact 1 only after verifying native
  weight near 1. This preview is approximately Float32-identical on tested
  ordinary models, not a guarantee; exact commit always recomputes Blender.
- Original snapshot `mesh.proportionalMoveBlock` is null/specific reason.
  Frame preview always blocked. Scope and input validation repeated at
  request time, including exact original topology. Scratch validate is
  non-source; no repair of original data.

## Portable tests from a built checkout

```bash
BLENDER_BIN=blender node --test test/modules/mesh-23/proportional-http.test.mjs
blender -b --factory-startup -Y -t 2 --python-exit-code 13 \
  --python test/modules/mesh-23/proportional-native.py
```

HTTP test uses localhost ephemeral server/temp project/synthetic .blend
fixtures, independent direct native EXEC_DEFAULT oracle (no product
compute for expected coordinates), and verifies original UVs, material
index/table, seam/sharp, generic EDGE BOOL active identity/value, native
color data, original vertex/edge/face selections, explicit all-false
hidden attribute, object selection, archive history + undo/redo exact
bytes. More than one source object is originally selected; only addressed
mesh coordinates change. True local Object carrying native library
override Mesh and separately linked Mesh obey explicit ID guard (not
merely users/local editable checks); source external library and original
file byte-identical. Downloaded fixture is reopened in native checkpoint
directory to resolve the existing relative external library reference,
not a claim that relocation of a linked .blend becomes self-contained.
On non-root Linux, true output denial after native position write is
followed by same-revision successful commit independently matching oracle.

Latest direct native timing (3 measurements, not hard test threshold):
1,024V snapshot guard median .791ms / preview 20.937ms plain, 23.197ms
Connected. 10,000V guard 6.007ms / preview 209.279ms plain,
220.998ms Connected. Includes full native scratch, index checks, weight
extraction and cleanup, excludes browser, HTTP and file I/O. Preview
should be requested once per exact radius/selection/scope and throttled
when those change; never called per pointermove.
