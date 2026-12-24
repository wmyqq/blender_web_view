# MESH-22 restricted native straight Knife path

POST /api/edit (existing token, Origin and revision contract):

    {"op":"knife_path","revision":7,"object":"Mesh","data":{
      "faces":[2,3,4],"points":[{"e":2,"from":0,"t":0.30},{"v":9}]}}

A candidate face list is ordered and distinct (2–8 original IDs). Exactly
two endpoint tokens (MESH21 original vertex or directed original edge
fraction, [0.015,0.985]). Native planner derives the intersection with
each common edge; no client internal crossings, pixels/camera or
coordinates accepted. Both outer endpoints cannot be interior to the
visited chain. Strict convex planar co-oriented face chain only. Vertex
crossings, nonmanifold affected edges, overlap or ambiguity on the chord,
repeated or nonconsecutive crossings and hidden affected topology are
rejected. This does not certify the entire source mesh as self-intersection
free: overlaps away from the chord are not validated. The browser rejects
foreground or indistinguishable occlusions along the full candidate chord. Original modifiers/authored custom
corner normals and other object guard conditions remain restricted
using MESH21's shared scope.

Snapshot knifePathBlock is null or a denial string, computed with the same
single MESH21 scope check once per active object. Undefined means an older
server which does not implement multi-face Knife. Individual topology and
request eligibility are checked on submit. Frontend modal owns continuous
visibility certification; the server checks geometry, not screen pixels.

Success is standard committed scene response + selected=[edgeId,...] in
path order and knifePathResult:

    {"edges":[11,13,10],
     "vertices":[6,9,10,7],
     "faces":[[2,6],[3,8],[4,5]],
     "delta":[4,7,3]}

Each real cut edge joins adjacent path vertices. Its two original-derived
child face indices are returned. Delta is [vertices,edges,faces] relative
to the input mesh; actual counts and raw source/domain identities are
checked by the worker before writing. Native preserved UV/color slots,
generic active attribute and data schema, EDGE selection and final cut
edges/vertices. The operation is a bounded native BMesh edgenet, not the
native View3D modal Knife. Uses the existing one-step output/journal
transaction, restore worker and discard unpublished output. No preview or
cancel writes; stale is 409 and scope/param/topology failure is 422.

Tests: real HTTP and native reopened archive, forward 2+3-face and reverse
8-face path, two source vertex endpoints and a no-slot original, two
independent UV maps, pin flags, face attributes/colors/selection,
external neighbors, hidden/raw-material/custom-normal denial, physical
native output failure and same-revision recovery, duplicate write race
and exact undo/redo bytes. Ordinary MESH21 still independently supported.

    BLENDER_BIN=/usr/bin/blender node --test test/modules/mesh-22/path-http.test.mjs

Actual Chrome isolated verification, Linux Blender 4.3.2: K in top
orthographic view, two outer edge anchors and displayed shared crossing.
Enter saved R1 (62 ms for this simple sample), switching to edge selection
with two selected segments. Native reopened download: 6V/7E/2F → 9V/12E/4F,
selected edge10 (6,7), edge11 (7,8), each has exactly two incident faces;
shared vertex7 at (2,0.7988401,0), outer vertices approx (0,0.3986604,0)
and (4,1.1990199,0). All four faces quads (two of each original material),
two UV layers remain with 16 native loops. This is not full Blender Knife
feature parity; no claim of Windows compatibility or viewport FPS.

    BLENDER_BIN=/usr/bin/blender node --test --test-concurrency=1 test/modules/mesh-21/*.test.mjs test/modules/mesh-22/*.test.mjs

### Blender 5.3.1 shared UV selection candidate (targeted native validation passed)

This Knife family uses actual BMesh split geometry. The exact 5.3.1 compatibility guard admits a wholly absent or complete typed all-false shared UV selection group on an existing UV mesh; rejects nonempty, partial, wrong-domain/type/length or UV-less groups before mutation. Native output must contain the complete typed all-false group only when UV exists. No source UV selection is cleared or reconstructed; old generic attribute schema/UV roles/material/selection/topology/witness/rollback checks and original Blender 4.3.2 behavior remain. Typed fixture pin access and genuine local Object override (5.3.1 standalone Mesh override cannot be created) replace only unavailable 5.3.1 fixture APIs. Legacy 4.3.2 fixture assertions remain. Source reopen, real native output, explicit malformed/authored rejection with unchanged archive and byte-exact undo/redo passed in the combined Knife-family candidate 8150f42a244f436062b12db17791e9de89596b17 on both actual Linux runtimes: Blender 4.3.2 and official 5.3.1 each 5/5, zero failures/skips. This is targeted native evidence for the exact Knife leaf sources and fixtures, not a verified whole-application compatibility claim.
