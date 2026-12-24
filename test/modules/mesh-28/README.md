# MESH-28 · Inset Individual Faces

Additive edit-mode route: `POST /api/edit` with `op: "inset_individual_faces"`,
object, revision and `data: { mode: "f", ids, thickness, even, interpolate }`.
This does not change ordinary I / region inset. Thickness is object-local;
depth, relative offset, edge rail and outset are disabled. The two toggles
map directly to Blender's native even offset and attribute interpolation.

MESH-28 deliberately handles 2–16 isolated convex planar open quads.
MESH-34 additionally supports a pair of adjacent, same-oriented convex planar quads
in a complete, simple strip of 2 or 3 quads (including the unselected neighbor).
Other touching/shared/ambiguous geometry, folded strips, non-adjacent selection,
loose elements, unsupported mesh ownership or attribute state fail closed.
The shared original edge keeps both incidences; per-source inner corners are
identified by the source half-spaces, not guessed indices or unique old endpoints. Thickness is positive and does not exceed one-fourth of the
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
On a 3-quad strip with the left two selected, thickness .25 produces
8/10/3 → 16/26/11, 2.25 area for each inner quad, 4 for the untouched quad,
and the shared original edge. The independent native oracle covers both offset
modes, a 2-quad strip, and exact undo/redo archives. Each response is also
validated by the actual production browser receipt logic.

```sh
npm run build
BLENDER_BIN=/usr/bin/blender node --test test/modules/mesh-28/individual-inset-http.test.mjs
```
