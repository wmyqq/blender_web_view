# MESH-37 · Split Non-Planar Faces

F3 / Face / context menu: 拆分非平面 (Split Non-Planar Faces).
Original small, exclusive open mesh (8–128 vertices, 8–256 edges,
2–128 faces), select 1–16 mutually isolated strictly convex quads
with twist <= 60 degrees, no unsupported attributes, modifiers, or
overlapping component AABBs. Angle .1–60 degrees; both possible
triangular dihedral angles must clearly lie on one side of the
threshold (margin .002 degrees); ambiguous choices fail closed.
No-op is disabled in the dialog and independently rejected server-side.
No preview mesh and no authored JS geometry.

Native `bpy.ops.mesh.vert_connect_nonplanar` selects the actual diagonal
per Blender's algorithm; the result is verified by original coordinate
mapping, preserved old edges and incidence, oriented source/triangle
cycles, exact selection, material/UV and original/copy attributes.
Unselected and below-threshold faces must be unchanged. Real edit
transaction/undo/redo.

Direct independent Blender fixture compares archived V/E/F, UV, material,
selection and native BD diagonal on three quads (selected bent + planar,
unselected bent). 20 degrees is no-op; 5 degrees yields 12/12/3 -> 12/13/4.

`npm run build && BLENDER_BIN=/usr/bin/blender node --test test/modules/mesh-37/split-nonplanar-http.test.mjs`

Fast browser-contract tests can run without starting any Blender process:
`node --test --test-concurrency=1 --test-name-pattern 'MESH37 fast UI' test/modules/mesh-37/split-nonplanar-http.test.mjs`.
These use an explicitly synthetic topology receipt to exercise the actual App
state machine, modal dependencies and stale/blur/tamper guards; the native
HTTP/Blender oracle remains a separate, unchanged independent acceptance test
and must pass in the full regression.
