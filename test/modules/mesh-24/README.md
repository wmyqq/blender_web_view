# MESH-24 limited folded Knife server contract

Use authenticated POST /api/edit with exact project revision and source mesh:

    {"op":"knife_folded_path","revision":7,"object":"Mesh","data":{
      "faces":[F0,F1],
      "points":[{"v":13},{"e":16,"from":17,"t":0.4},{"e":21,"from":22,"t":0.6}]}}

2–8 distinct raw original faces in path order, 3–32 strictly convex planar
sides per face, exactly N+1 endpoint tokens. First/last use MESH21's
original outer-boundary vertex or directed edge. Every interior token is
exactly a fraction on the one original edge shared by adjacent requested
faces, [0.015,0.985]. No original-vertex crossings. Reject fully coplanar
paths (use existing MESH22 instead), warped faces, unknown adjacency,
hidden or nonmanifold topology, excessive folds (>60 degrees) and
nonpositive local 3D progress/adjacent turn. Validate all child region
areas and identity before native edge_split and per-face edgenet.

The shared knife_block remains authoritative for original owner/read-only,
linked/library override/evaluated/runtime/custom corner normals, raw
material indices and other source restrictions. Scope metadata
knifeFoldedPathBlock is independent capability (null usable, string denied;
absent means older server), reuses existing once-computed knifeBlock.
Neither knife_segment nor knife_path changes behavior. Exact topology
receipt: normal committed scene + selected path edges in order and

    knifeFoldedPathResult: {
      "edges":[...N], "vertices":[...N+1],
      "faces":[[childA,childB], ...N], "delta":[dV,dE,dF]
    }

A separate genuine native crossing vertex is generated exactly once at
each intermediate edge and shared by adjacent cut segments. Native edge
selection, metadata focus/UV/color/material roles and real BMesh archive
transaction retained. One write, stale 409 or invalid scope/topology 422
with standard no-publication/rollback. Exact byte undo/redo.

Backend does NOT receive/prove Camera or pixels. It validates bounded
physical per-face topology. The screen-straight authored chord, correct
perspective-derived local fractions, and *piecewise* full occlusion
proof are the browser's responsibility. Unlike coplanar Knife, don't
automatically exclude other visited folded faces as occluders.

Native fixture generates perspective fractions using Blender solely to
test valid inputs. Actual HTTP sends only raw original IDs + fractions,
and archived native readback verifies two/three folded paths, original
material/UV/color/selection, outside neighbors, legacy coplanar behavior,
linked/Override protection, physical save failure and same-revision
rollback. No native modal Knife claim or browser validation in these tests.

    BLENDER_BIN=/usr/bin/blender node --test test/modules/mesh-24/folded-http.test.mjs

### Blender 5.3.1 shared UV selection candidate (targeted native validation passed)

This Knife family uses actual BMesh split geometry. The exact 5.3.1 compatibility guard admits a wholly absent or complete typed all-false shared UV selection group on an existing UV mesh; rejects nonempty, partial, wrong-domain/type/length or UV-less groups before mutation. Native output must contain the complete typed all-false group only when UV exists. No source UV selection is cleared or reconstructed; old generic attribute schema/UV roles/material/selection/topology/witness/rollback checks and original Blender 4.3.2 behavior remain. Typed fixture pin access and genuine local Object override (5.3.1 standalone Mesh override cannot be created) replace only unavailable 5.3.1 fixture APIs. Legacy 4.3.2 fixture assertions remain. Source reopen, real native output, explicit malformed/authored rejection with unchanged archive and byte-exact undo/redo passed in the combined Knife-family candidate 8150f42a244f436062b12db17791e9de89596b17 on both actual Linux runtimes: Blender 4.3.2 and official 5.3.1 each 5/5, zero failures/skips. This is targeted native evidence for the exact Knife leaf sources and fixtures, not a verified whole-application compatibility claim.
