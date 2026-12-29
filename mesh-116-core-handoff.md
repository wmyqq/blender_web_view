# MESH-116 CORE handoff: native Connect Concave S0

- **Issue:** #437
- **Leaf:** `server/modules/mesh-116/native_connect_concave.py`
- **Test:** `test/modules/mesh-116/native-connect-concave.test.mjs`
- **Operator:** Blender 4.3.2 `bpy.ops.mesh.vert_connect_concave()` only
- **Scope:** disposable native evidence; no HTTP/API/UI/worker changes

## Verified contract

The probe creates one unique, selectable local Mesh scratch copy containing a
single fully selected concave pentagon in Face mode.  The valid native call
returns `FINISHED` and changes exactly `5V/5E/1F/5L` to `5V/7E/3F/9L`.
The source mesh remains byte-for-byte digest-identical.  The full digest records
coordinates, edge/face topology and authored flags, selection, loops, UV data,
material slots and color, custom attributes, counts, SHA-256, finiteness and
element budget.

The preflight refuses convex polygons, triangles, quads, empty/partial
selection, hidden geometry, duplicate vertices, zero-area/degenerate geometry,
non-finite payloads, linked/shared data, modifiers, shape keys, animation,
custom normals, and over-budget meshes.  Refused cases never invoke Blender's
operator and are verified zero-write with unchanged source digest.

## Reproduction

```sh
node --test test/modules/mesh-116/native-connect-concave.test.mjs
```

The test launches Blender in factory-startup background mode and checks the
native report at `native-connect-concave.json`.

## Integration boundary

A future CORE adapter may consume this leaf only after it preserves the guards,
keeps the source untouched, validates the post-operation counts/digest and
returns an explicit cancellation/error for every rejected preflight.  Do not
infer a UI route or expose an endpoint from this S0 leaf.
