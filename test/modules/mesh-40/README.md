# MESH-40 · Edit Mode Solidify Faces
Edit mode → Face-select → select the entire small planar open disc → F3 **面实体化 / Solidify Faces**. This is native `bpy.ops.mesh.solidify` and is not a modifier. Supported source: 1–8 connected strictly convex coplanar 3–8-gons, complete mesh, globally convex boundary (including collinear boundary vertices), no hidden elements, no non-manifold edges, shared mesh, modifiers, parent, animation, custom normals, mesh symmetry, vertex groups or shape keys. A positive local thickness > numerical precision limit and <= min original edge length / 4 moves the new reversed cap along the negative normal. Original cap and material/UV/seam/sharp data are retained; selected result is the new cap.

For a disc with V vertices, E edges, F faces and B boundary edges, target is 2V / (2E+B) / (2F+B), signed volume area*thickness. Source geometry, boundary connectivity, overlap/convexity, all mapped original and native copied attributes, UV roles, topology/face winding, closed manifold and actual selected new cap are certified. All-zero built-in material_index may be canonicalized to implicit zero by Blender; no actual material index change or custom attribute loss is allowed. Native side-wall UV collapses onto the source edge (zero UV area); unwrap side walls afterward.

```sh
npm run build
BLENDER_BIN=/usr/bin/blender node --test --test-concurrency=1 test/modules/mesh-40/*.test.mjs
```
Independent native operator oracles cover adjacent quads, one triangle with no UV, a convex 2×2 grid with interior vertex, reversed winding and transformed object; actual server output is checked by native .blend reopen, real UI receipt validation, custom point and face attributes, materials, UV, seam/sharp, object state and undo bytes. Explicit rejection includes partial selection, negative/oversize thickness, disconnected/folded/loose/nonconvex/closed/hidden/modifier input and authorization/revision.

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
