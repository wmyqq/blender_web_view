# MESH25 Grid Fill — bounded native candidate

Linux Blender4.3.2. Real native bpy.ops.mesh.fill_grid EXEC_DEFAULT, rather
than creating quad coordinates or adjacency manually. Geometry code only
admits geometry and validates native readback. No Windows/5.x claim.

Request: existing /api/edit, op grid_fill, exact data
{mode:'e',ids,anchorVertex,span,offset,simple}; anchorVertex exact original
rim vertex, 4–128 even original edge IDs making one pure wire/boundary
loop; integer span 1..N/2−1, integer offset -1000..1000 normalized modulo
N, bool simple. Object/revision and outer exact command guards. Snapshot
mesh.gridFillBlock is null or a specific object-level exclusion. Selection
details and open-region proof are independently computed on actual write.
Receipt gridFill:{faces,vertices,edges,span,offset,anchorVertex,simple}, all
new IDs continuous and ascending; offset canonical, selected exact face
IDs, native select mode face. No readonly topology preview endpoint.

## Scope and validation

- Local native editable exclusive Object + Mesh (no linked, override,
  evaluated, runtime, missing, hidden, locked, weak external mesh owner,
  shape key, animation, modifiers including disabled, parent/constraint,
  edit symmetry, custom corner normals, vertex groups or skin). Requires
  positive finite invertible object transform, bounded local coordinates,
  original topology and edit limits, 1e6 attribute scalar-cell budget,
  known generic scalar/vector/color/UV types. Unknown attrs rejected.
- Valid original DATA-only material slots, active slot (including empty)
  or no slots; signed raw FACE material index verified before native
  Edit conversion. Existing source Material IDs unchanged and all native
  users equal; rejects Object latent material direct references, existing
  native overrides. Global project materials check capped 4096.
- One complete rim graph; all edges wire or all boundary, no other
  traversable branches/chords, source nonmanifold or conflicting winding
  refused. Planarity (max(1e-7,diameter*1e-6)), convex rim with collinear
  subdivisions but no backtracking/repeated vertices/self-intersection.
  Tests actual source loop triangles, finite plane intersection points and
  segments, coplanar convex polygon clipping, non-rim source vertex/edge
  boundary contact and interior cover; a convex closed ring alone is not
  assumed to be an empty hole. Near-plane ambiguities rejected or evaluated
  with conservative numerical tolerances.
- Native object mode temporarily selects **only addressed original
  Object**, explicitly enters Blender Edit Mode and supplies exact native
  edge IDs and selected active original vertex to genuine Grid Fill.
  Restores original active object/selection; face selection mode intentional.
  Worker existing transaction restores prior authoritative archive on any
  failed check, including post-native failure. Does *not* replace Mesh ID.
- Checks exact original V/E/F prefixes, original edge directions, loop edge
  IDs, position, winding, material/sharp/seam/hidden flags, old attribute
  values and schema, original UV/color/active roles (logical names restored,
  no array-index guesses), native material registry and users. Selection
  flags intentionally updated to exact new faces and incident edges/verts.
  Only justified native internal corner topology or known material/sharp
  attrs may appear. No original layer color/UV/metadata loss accepted.
- ΔV/E/F exact formula, no 0-change native FINISHED, only strict convex
  positive area quads, all orientation consistent, finite coplanar
  vertices, distinct points, all interior vertices inside convex rim,
  exact old rim incidence + new internal adjacency + connected disk,
  projected total area and actual pair convex clipping/edge intersection.
  Sorted x-AABB broadphase only skips geometrically disjoint candidates;
  no approximate geometry substituted for exact checks.

## Portable tests

From a built current checkout:

```bash
BLENDER_BIN=blender node --test test/modules/mesh-25/grid-fill-http.test.mjs
blender -b --factory-startup -Y -t 2 --python-exit-code 13 \
  --python test/modules/mesh-25/grid-fill-native.py
```

HTTP 1/1 (8.90s), real localhost ephemeral project and independent Blender
native direct oracle. Successful rich annulus, wire, 10-point circle active
empty DATA, genuine open cylinder cap. Compares complete new native
geometry, old and new UV/color/generic values, exact source IDs/material
users and previously active/selected objects, full native new selection,
all source/external-library bytes, 4-step undo/redo byte equality.
Rejects occupied N-gon outer boundary, existing inner triangle/point,
triangle/edge crossing the plane, overlapping boundary wire, unsupported
native span/offset/anchor, odd/concave/warped/branch/chord/nonmanifold,
authored normals, hidden/invalid raw material, modifier/shape/mirror,
collection lock, actual weak/shared/linked/Object and Mesh override and
latent Material pointer. Native postmutation rejects collinear new quads
and loss of authored explicit-false hide layer with same revision and
archive bytes; actual POSIX save denial also restored and same-revision
valid native retries independently match oracle.

Direct native test passed; bounded rectangular grid one-time operation
with full admission, native topology, all postchecks, before save/HTTP:
32 rim/64 new quad 24.10ms, 64 rim/256quad 84.86ms, 128 rim/1024quad
525.31ms (single measured Linux samples; older unswept pre/post 1368ms at
1024quad). Not viewport FPS or guaranteed production latency. Independent
native evaluated-ID, unknown STRING attr and true weak Mesh-driver owner
refusal tested, with source untouched. No full repository regression run.

### Blender 5.3.1 targeted native compatibility

The exact-runtime source compatibility guard checks the three native shared UV selection fields: absent or complete correctly typed all-false group on a UV mesh; nonempty, partial, malformed, or UV-less groups fail before native mutation. Only the documented native complete all-false group may materialize on a previously absent UV mesh; original per-domain values, topology, material, pin, visibility, role, selection, and all other unknown/missing attributes remain strictly checked. Native Grid Fill stays the actual operator. The old 4.3.2 per-map selection fixture and all original assertions remain; the 5.3.1 branch uses typed per-map pins and a genuine shared selection fixture. Additional absent/empty/no-UV positive and authored nonempty/malformed no-write cases compare independent native archive witnesses. The focused Linux 4.3.2 and official 5.3.1 native HTTP primary tests and seven extra Grid Fill cases passed. The extra 4.3.2 test ran on the prior source with identical native production code and extra test/fixture bytes; the revised primary fixtures were retested. The native 5.3.1 fixture uses a real local Object library override (standalone Mesh.override_create returns None) and retains linked-ID refusal; the original 4.3.2 Mesh override witness is unchanged. Targeted acceptance only, not a full-application 5.3.1 or Windows claim.
