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

## Blender 5.3.1 compatibility boundary

Requires the MESH-27 shared-selection compatibility helper. Blender 5.3.1
stores UV selection across all maps in three native mesh attributes:
`.uv_select_vert` and `.uv_select_edge` are CORNER BOOLEAN,
`.uv_select_face` is FACE BOOLEAN. Entering native mesh Edit Mode may create
them on a previously absent UV mesh. Only the **complete, previously wholly
absent, all-false trio** is accepted on exactly 5.3.1 and only with a UV layer.
The guard refuses partial groups, changed or nonzero newly synthesized
flags, wrong domains, wrong types, no-UV groups, and unrelated attributes.

Preexisting shared UV selection remains exact on untouched faces, original
outer corners, replicated rim faces, and inner corners including when
attribute interpolation is enabled. Native interpolation of other attributes
and the original 4.3.2 per-map flags is unchanged. Native operations
that would clear authored shared selection on selected source faces are
refused without a write. Targeted independent 5.3.1 fixture includes exact
native UV/pins/shared flags and a genuine local Object override, separate
absent-trio and selected-source loss cases, and 13 real-Mesh guard injections.
The adjacent-strip fixture retains authored UV selection on the untouched
neighbor (either end of a three-face strip), explicitly uses an all-false
existing group for a two-face pair, independently checks native creation of
a complete absent group on a three-face strip, and refuses native loss
of selected source UV flags on adjacent faces.
No full 5.3.1 regression or Windows validation claim.
