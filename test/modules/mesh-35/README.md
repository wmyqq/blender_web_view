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
