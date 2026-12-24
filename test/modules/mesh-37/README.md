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

## Targeted Blender 5.3.1 compatibility evidence

This module uses the shared MESH27 attribute proof. It requires that card's exact-version native shared UV selector compatibility guard; there is no second production exception or broad allowlist here. On Blender 5.3.1 native splitting with an existing UV map and absent selectors can create the three typed all-false shared selection attributes. The shared guard accepts only those exact native fields when empty; the original mapped-value and copy checks remain unchanged. No pre-existing authored field is deleted, cleared or overwritten to get past the check.

New independent native archive witnesses cover authored pin data, original UV coordinates, each original seam and sharp marker, material indices/smooth flags, exact point/corner attributes, active roles and native schema. Two additional wholly unaffected source face selections (the selected planar face and unselected disconnected bent face) retain their authored shared flags through the native split. Selecting UVs on the split source face is different: 5.3.1 does not duplicate all its selection values into both output triangles, and a source partial selector group can lose existing true bits. Both requests are rejected atomically by existing strict attribute correspondence; archive bytes/revision stay unchanged. Tests select the version-specific witnesses from actual native source and reopen downloaded files independently. The 4.3.2 path remains entirely under its previous guard. This is targeted Linux 5.3.1 verification, not whole-application or Windows/Chrome compatibility.
