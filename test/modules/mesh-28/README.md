# MESH-28 · Inset Individual Faces

Additive edit-mode route: `POST /api/edit` with `op: "inset_individual_faces"`,
object, revision and `data: { mode: "f", ids, thickness, even, interpolate }`.
This does not change ordinary I / region inset. Thickness is object-local;
depth, relative offset, edge rail and outset are disabled. The two toggles
map directly to Blender's native even offset and attribute interpolation.

This card deliberately handles 2–16 isolated convex planar open quads only.
Reject touching/shared/ambiguous geometry and unsupported mesh ownership or
attribute state. Thickness is positive and does not exceed one-fourth of the
selected shortest edge or 1,000 Blender units; more restrictive geometric
checks still apply. The worker calls Blender's edit-mode operator once, checks
the topology, offset, preserved attributes and original-area partition, and
commits only if every selected face passes. On success the receipt
`individualInset` includes original sorted `sourceFaces`, the three parameters,
and actual native `faces` (inner), `vertices`, `edges` and `sideFaces` (rim).
Only the inner faces and their edges/vertices remain selected.

The portable native HTTP oracle uses fresh independent Blender native runs
on exact input scenes, reopens the downloaded .blend in Blender, compares
position/topology/UV roles and loop flags/material/sharp/seam/color and other
attributes, and checks rejected edits leave history and bytes unchanged.

```sh
npm run build
BLENDER_BIN=/usr/bin/blender node --test test/modules/mesh-28/individual-inset-http.test.mjs
```
