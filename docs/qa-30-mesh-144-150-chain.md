# QA-30 · Native Fill → EDGE_FACE deletion contrast

- Issue: #583
- Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
- Main base: 8b1e3502bb9a6944ed7970475f0b94a9d0811d57
- Scope: test-only; no production adapter or shared CORE changes.

## Chain contract

The portable Blender 4.3.2 fixture contains one closed four-edge boundary
ring, two UV layers, two material slots, a seam, and an unrelated triangle
object.

1. MESH-144 native Fill receives edge IDs [0,1,2,3]. Blender creates the
   native triangulated fill, producing 4/5/2/6.
2. Face ID [0] from the fill result is passed to MESH-150 native Delete
   EDGE_FACE. The native boundary-edge contract removes the selected face,
   its incident face, and exactly the boundary edges, producing 4/2/0/0.
3. Coordinate-key topology, UV layers/data, materials, seam, hidden/selection
   state, unrelated object, source bytes, save/reopen, and an independent
   native oracle are compared.

This is deliberately distinct from QA-12 Fill → ONLY_FACE, which retains all
five edges and one face. QA-30 records the native EDGE_FACE contrast.

## Negative evidence

Invalid and duplicate edge IDs ([999], [0, 0]) and face IDs ([999], [0, 0])
are rejected before native work with zero-write.

## Acceptance commands

  BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-30/integration.test.mjs
  python3 -m py_compile test/modules/qa-30/native_fixture.py
  node --check test/modules/qa-30/integration.test.mjs
  git diff --check

Only test/modules/qa-30 and this handoff document are added.
