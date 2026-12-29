# QA-29 · Native Delete Faces → Delete Vertices cascade

- Issue: #581
- Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
- Main base: 71e333d1709b0e9f746c9235b1c2e9176c34a139
- Scope: test-only; no production adapter or shared CORE changes.

## Chain contract

The portable Blender 4.3.2 fixture contains a cube target with two UV
layers, two material slots, an edge seam, and an unrelated triangle object.

1. MESH-145 native Delete Faces (ONLY_FACE) receives face ID [0]. It removes
   one face and its loops while retaining all 8 vertices and 12 edges,
   producing 8/12/5/20.
2. The post-face-delete mesh is passed to MESH-149 native Delete Vertices with
   vertex ID [0]. It removes that vertex and all incident edges, faces, and
   loops, producing 7/9/3/12.
3. Every handoff and surviving attribute is compared by coordinate identity:
   topology, UV layers/data, materials, seam, selection, hidden state, and the
   unrelated object. An independent Blender native oracle performs the same
   sequence and the saved outputs are compared.
4. The source .blend remains byte-identical; the chain output is saved and
   reopened successfully.

## Negative evidence

Invalid and duplicate face IDs ([999], [0, 0]) and vertex IDs ([999],
[0, 0]) are rejected before native work with zero-write.

This chain is distinct from QA-17 (Sort Elements → Delete Vertices), QA-18
(Delete EDGE_FACE → Flip Quad), and QA-28 (Select Sharp → Delete Faces): it
verifies a Delete Faces → Delete Vertices topology cascade.

## Acceptance commands

  BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-29/integration.test.mjs
  python3 -m py_compile test/modules/qa-29/native_fixture.py
  node --check test/modules/qa-29/integration.test.mjs
  git diff --check

Only test/modules/qa-29 and this handoff document are added.
