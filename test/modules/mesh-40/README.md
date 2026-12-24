# MESH-40 · Edit Mode Solidify Faces
Edit mode → Face-select → select the entire small planar open disc → F3 **面实体化 / Solidify Faces**. This is native `bpy.ops.mesh.solidify` and is not a modifier. Supported source: 1–8 connected strictly convex coplanar 3–8-gons, complete mesh, globally convex boundary (including collinear boundary vertices), no hidden elements, no non-manifold edges, shared mesh, modifiers, parent, animation, custom normals, mesh symmetry, vertex groups or shape keys. A positive local thickness > numerical precision limit and <= min original edge length / 4 moves the new reversed cap along the negative normal. Original cap and material/UV/seam/sharp data are retained; selected result is the new cap.

For a disc with V vertices, E edges, F faces and B boundary edges, target is 2V / (2E+B) / (2F+B), signed volume area*thickness. Source geometry, boundary connectivity, overlap/convexity, all mapped original and native copied attributes, UV roles, topology/face winding, closed manifold and actual selected new cap are certified. All-zero built-in material_index may be canonicalized to implicit zero by Blender; no actual material index change or custom attribute loss is allowed. Native side-wall UV collapses onto the source edge (zero UV area); unwrap side walls afterward.

```sh
npm run build
BLENDER_BIN=/usr/bin/blender node --test --test-concurrency=1 test/modules/mesh-40/*.test.mjs
```
Independent native operator oracles cover adjacent quads, one triangle with no UV, a convex 2×2 grid with interior vertex, reversed winding and transformed object; actual server output is checked by native .blend reopen, real UI receipt validation, custom point and face attributes, materials, UV, seam/sharp, object state and undo bytes. Explicit rejection includes partial selection, negative/oversize thickness, disconnected/folded/loose/nonconvex/closed/hidden/modifier input and authorization/revision.
