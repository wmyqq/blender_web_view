# MESH-35 Along Normals (bounded first version)

Supports exactly two adjacent quads on one visible local editable closed
outward-winding rectangular cuboid (8V/12E/6F). Positive local distance must
exceed source precision threshold and be at most min(1000,min edge/4).
No modifier, sharing, custom normals or hidden elements. Native region
extrusion creates cap, sides and connectivity. The headless Blender 4.3.2
region/shrink-fatten macro was observed creating coincident wrong cap
vertices; therefore this implementation deliberately uses the actual native
region extrusion followed by native BMesh translations of only its new cap
points, in original selected-face averaged unit-normal directions. This is
not a claim of full headless macro parity. Native side walls inherit the
remaining neighboring face material/loop attributes; original and cap
attributes are independently checked. Reopens a genuine .blend after
operation, verifies closed manifold and volume; negative/unconnected/too-large
input rejects without archival change; undo returns original bytes.

Route: POST /api/edit op extrude_along_normals with object/revision and
data {mode:'f',ids:[two face IDs],distance:number}. Receipt extrudeNormals
contains sourceFaces, distance, faces (2), vertices (6), edges (7),
sideFaces (6), all native final indices. The UI uses F3, Face menus and
pointer-position Alt+E, positive numeric confirmation without fake preview.
Run:
  npm run build
  BLENDER_BIN=/usr/bin/blender node --test --test-concurrency=1 test/modules/mesh-35/*.test.mjs

## Blender 5.3.1 shared UV selection compatibility

Requires the MESH-27 shared-selection helper. The native region extrusion
may synthesize the complete previously wholly absent shared UV selection
trio (`.uv_select_vert`, `.uv_select_edge`: CORNER BOOLEAN;
`.uv_select_face`: FACE BOOLEAN). Only exact 5.3.1, a real UV layer and all
new flags false are accepted. Partial older groups, nonempty newly-created
groups, wrong shapes and unrelated new attributes are rejected.

An independent native cuboid oracle compares exact canonical geometry,
topology, point/edge/corner/face attributes, material, UV pins, shared flags,
attribute roles and selection after save/reopen. In 5.3.1 the native
selected-source flags clear (8/8/2 to 0/0/0); such edits refuse atomically.
A selected untreated neighbor keeps its original flags (4/4/1), but newly
generated side loops do not preserve the previous strict attribute-copy
contract. This candidate also conservatively refuses that operation rather
than weaken the copy guard. Existing all-false groups and truly absent
groups pass with complete native output; original 4.3.2 behavior remains.
No blanket allowance or rewrite of authored selection values; no full
5.3.1 or Windows regression claim.
