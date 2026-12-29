# MESH-117 Core Handoff: Split Faces by Edges

## Scope

This leaf card probes only Blender's native `bpy.ops.mesh.face_split_by_edges()` in
Blender 4.3.2. It does not add UI, worker, HTTP, App, index, or fallback
routing. The adapter is intentionally disposable until an integration card
claims it.

## Valid S0 contract

- One visible, local mesh object (`mesh.users == 1`) in Edit + Face mode.
- Exactly one selected face and one selected loose/internal diagonal edge whose
  endpoints belong to that face. Face-mode boundary edges are ignored when
  selecting the candidate.
- No hidden/duplicate/degenerate/non-finite geometry, linked mesh, modifier,
  shape key, animation, custom normals, or budget overflow.
- Native call only: `bpy.ops.mesh.face_split_by_edges()`.
- A full before/after digest records vertex coordinates and selection/visibility,
  edges, polygons, loops, UV layers, materials, and attributes. Source mesh
  remains unchanged. Rejected preflights are zero-write (selection flags that
  Blender flushes while changing mode are excluded from the `changedGeometry`
  content digest).

## Probe evidence

`test/modules/mesh-117/native-connect-concave.test.mjs` launches the probe in a
factory-startup Blender process and checks:

- Convex quad: `4V/5E/1F/4L -> 4V/5E/2F/6L`, `FINISHED`.
- Concave 5-gon: `5V/6E/1F/5L -> 5V/6E/2F/7L`, `FINISHED`.
- Empty selection, hidden face, duplicate vertex, missing/nonintersecting edge,
  and linked mesh all reject before operator invocation and remain zero-write.
- UV/material/point attribute fixtures are finite and preserved; source digest
  is unchanged for every case.

## Acceptance

```sh
BLENDER_BIN=blender node --test test/modules/mesh-117/native-connect-concave.test.mjs
python3 -m py_compile server/modules/mesh-117/native_face_split_by_edges.py
node --check test/modules/mesh-117/native-connect-concave.test.mjs
git diff --check
```

Observed locally: all commands pass; Blender reports
`MESH117_NATIVE_FACE_SPLIT_BY_EDGES_PASS`.
