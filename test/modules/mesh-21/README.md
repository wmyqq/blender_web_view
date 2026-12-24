# MESH-21 server contract

Use authenticated POST /api/edit with the ordinary full revision token and
object name, op "knife_segment", and data keys exact:
    
    {"face":0,"points":[{"e":1,"from":0,"t":0.25},{"v":2}]}

IDs are original source mesh indices from the active snapshot. An edge
interior fraction (directed from its original endpoint) is constrained to
[0.015, 0.985]; UI uses a vertex payload when snapped closer. No pixels,
camera transforms, modifier-generated geometry or browser preview IDs are
accepted. The active mesh snapshot exposes knifeBlock: null when its object
scope is eligible, or a localizable reason (individual faces validated
against the request). Browser modal and its view/occlusion checks own the
actual visible two-click operation; API validates source/native scope.

Success returns the regular scene payload with selected:[edge] and
knifeResult:{edge,vertices,faces}. The selected edge and its vertices, and
edge-selection mode, persist in native .blend. One commit advances the
revision and creates one "单面刀切" history entry. Undo restores the initialized
archive bytes; redo restores the result. Before success nothing mutates
history. Topology/scope errors are 422, stale revision is 409. Through cuts,
multiple-face paths, new points inside faces, concave/warped geometry,
active viewport modifiers, linked/shared/shape-key/animated geometry and
negative/singular transforms and authored custom corner normals are not part
of this implementation. The custom-normal fixture proves why a surviving
layer/flag is not enough; mixed smooth-fan geometry can change an old
authored direction, so it is rejected before BMesh conversion. Native
view-layer selection locks disable the tool, including collection-level locks.
A cut cannot modify a neighboring face with hidden vertices/edges. All raw
FACE INT material indices must be representable, including on unrelated
faces: a BMesh round trip would otherwise narrow malformed values.

The native operation is bounded BMesh edge_split + face_split_edgenet for
one chord, not the View3D modal Knife operator. Native neighbor connectivity,
two independent UV maps along a seam, UV roles/pins, material slots/smooth
and FACE integer custom data are covered in fixture/readback. Backend uses
existing staging and reload-on-failure path; POSIX test denies archive
output to force a real write failure after native mutation and checks that
the next request can use the old revision/source mesh.

    BLENDER_BIN=/usr/bin/blender node --test test/modules/mesh-21/knife-http.test.mjs

Actual Chrome browser acceptance (Linux Blender 4.3.2): top orthographic
view, Edit mode, K shortcut, two boundary anchors on one original face.
Green chord preview did not write. Esc restored the unmodified R0.
Enter saved R1 (53 ms in this isolated simple fixture), selected native
cut edge and switched to Edge selection. Native reopen: 6V/7E/2F →
8V/10E/3F; new coordinates approximately (.502,0,0) and (2,1.199,0);
selected edge9 directly shared by two child faces. The original
two material slots and both UV layers remained, with the neighboring
face receiving the shared-boundary vertex. Browser Undo restored R0
archive bytes; Redo restored R1 archive bytes exactly. The 53 ms is not
general viewport performance or full Knife feature parity.

    BLENDER_BIN=/usr/bin/blender node --test --test-concurrency=1 test/modules/mesh-21/*.test.mjs

### Blender 5.3.1 shared UV selection candidate (targeted native validation passed)

This Knife family uses actual BMesh split geometry. The exact 5.3.1 compatibility guard admits a wholly absent or complete typed all-false shared UV selection group on an existing UV mesh; rejects nonempty, partial, wrong-domain/type/length or UV-less groups before mutation. Native output must contain the complete typed all-false group only when UV exists. No source UV selection is cleared or reconstructed; old generic attribute schema/UV roles/material/selection/topology/witness/rollback checks and original Blender 4.3.2 behavior remain. Typed fixture pin access and genuine local Object override (5.3.1 standalone Mesh override cannot be created) replace only unavailable 5.3.1 fixture APIs. Legacy 4.3.2 fixture assertions remain. Source reopen, real native output, explicit malformed/authored rejection with unchanged archive and byte-exact undo/redo passed in the combined Knife-family candidate 8150f42a244f436062b12db17791e9de89596b17 on both actual Linux runtimes: Blender 4.3.2 and official 5.3.1 each 5/5, zero failures/skips. This is targeted native evidence for the exact Knife leaf sources and fixtures, not a verified whole-application compatibility claim.
