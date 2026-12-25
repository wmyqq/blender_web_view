# MESH-40 · Edit Mode Solidify Faces

Edit mode → Face-select → select visible source faces → F3 **面实体化 / Solidify Faces** (or Face menu). This is native bpy.ops.mesh.solidify and is not a modifier. Supports original subregions in larger meshes, adjacent or disjoint selections, concave and folded/nonplanar polygons, ordinary closed selections, original unrelated wires/points and finite signed local thickness (absolute value above precision floor, ≤10000). The native operation keeps original faces, creates reversed new caps, and adds side walls on region boundaries; selected result is the new cap. Partial selection sharing old edges with untreated faces may intentionally create three-face incidence; this is native geometry, not guaranteed a watertight solid or collision-free surface. Source selected-edge multi-face fans, inconsistent winding or branching boundary are rejected, as are unsafe object/attribute contexts, zero/sub-resolution thickness, out-of-bounds output and global resource-limit overflow. Original scope restrictions on hidden elements, shared mesh, modifiers, parent, animation, custom normals, mesh symmetry, vertex groups and shape keys are retained.

For ordinary region boundary, new counts are V+Vs / E+Es+Bv / F+Fs+Be (selected point/edge/face counts and boundary point/edge counts). Native output, not a guessed offset or single planar normal/volume, is authoritative. Temporary unique integer source tags on all four domains identify exactly preserved original elements and actual native copies. Validate topology, orientation, original coordinates and attributes, nonzero cap displacement, and actual selected cap; a new side wall may copy the exact material/UV/pin/smooth/custom attributes from either original incident face, including an unselected neighbor. The native result may have three-face original edge incidence. No arbitrary collision repair or 5.3.1 parity claim. Sources in receipts are result-index → original-index (edge null = new bridge); originalVertices/capVertices map old point → result, cap null = not duplicated. originalFaces/faces/sideFaces are sorted actual result indices, with faces exactly selected caps. All-zero built-in material_index may canonicalize to implicit zero only. Side wall UVs collapse to source edge (unwrap afterward).

Run:
    npm run build
    BLENDER_BIN=/usr/bin/blender node --test --test-concurrency=1 test/modules/mesh-40/*.test.mjs

Independent native oracles include old full planar discs/triangle/grid/reversed transform, a 12-face larger partial region with distinct corner UVs/pins/material/custom FACE/CORNER/EDGE/POINT attributes, folded negative thickness, concave negative thickness, disjoint selection, partial/whole tetrahedron and unrelated loose point. Native reopen, original cap/data, receipt mapping, byte-exact undo, invalid thickness/selection/mode, hidden/modified geometry and authorization/revision are checked. UI tests exercise actual App dialog stale fences and corrupted receipt rejection; user-facing numeric input accepts signed thickness.

## Blender 5.3.1 shared UV selection boundary

Uses the MESH-27 shared-selection compatibility helper. On exactly 5.3.1,
a mesh with UV may acquire the complete previously wholly absent native
all-false trio of `.uv_select_vert` and `.uv_select_edge` (CORNER BOOLEAN),
and `.uv_select_face` (FACE BOOLEAN). Any partial old group, nonzero new
flag, malformed domain/type, no-UV group or unrelated new attribute is not
accepted by this exception. Existing authored shared selection remains
under the same exact source and copy checks.

Native edit-mode solidify preserves authored true selection on the original
cap but does not copy those flags onto new caps and side walls. The candidate
refuses such input atomically rather than rewrite selection or relax exact
copy checks. Both absent and existing all-false groups are tested, with
authored pin flags, exact canonical geometry/attribute/UV selection/role
reopen comparisons, and native side UV area exactly zero. No-UV triangle
does not synthesize a selection trio. The postcondition verifies exactly
new-cap vertices, edges and faces selected. Original 4.3.2 behavior and
oracle cases remain, now with additional exact attr/selection checks.
Targeted compatibility only; no full 5.3.1 or Windows regression claim.

真实浏览器部分相邻选区实体化、保存重开及撤销见 [browser-generalized-evidence](browser-generalized-evidence/README.md)。
