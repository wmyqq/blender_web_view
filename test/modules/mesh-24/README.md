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
