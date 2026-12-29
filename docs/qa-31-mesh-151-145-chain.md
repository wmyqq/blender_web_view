# QA-31 · Native Limited Dissolve → Delete Selected Faces

- Issue: #585
- Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
- Main base: 3ee83cb22c82cc71ae643816a60265dbc4cc4a24
- Scope: test-only; no production adapter or shared CORE changes.

## Scope correction

The initially explored Flip Quad → Faces Mirror UV scope was rejected before
implementation: stable face-vertex UV identity showed no net active-map
semantic change after native loop winding rotation. This card therefore uses
the verified unique Limited Dissolve → Delete Faces chain.

## Chain contract

The portable Blender 4.3.2 fixture is a 3×3 grid with two UV layers, two
material slots, an edge seam, and an unrelated triangle object.

1. MESH-151 native Limited Dissolve receives face IDs [0..8], angle 180 degrees,
   boundaries false, and NORMAL delimit. It produces 16/24/9/36 → 4/4/1/4.
2. The remaining face ID [0] is passed to MESH-145 native Delete Faces
   (ONLY_FACE), producing 4/4/1/4 → 4/4/0/0 while retaining all vertices and
   edges.
3. Adapter and independent Blender native oracle outputs are compared by
   coordinate-key topology, UV layers/data, materials, seam, hidden/selection
   state, and unrelated object. Source bytes and save/reopen are checked.

This chain is distinct from QA-23 (Limited Dissolve → Merge Normals), QA-24
(Select Flat → Limited Dissolve), QA-12 (Fill → ONLY_FACE), and QA-29
(Delete Faces → Delete Vertices).

## Negative evidence

Invalid and duplicate Limited Dissolve IDs ([999], [0, 0]) and Delete Faces
IDs ([999], [0, 0]) are rejected before native work with zero-write.

## Acceptance commands

  BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-31/integration.test.mjs
  python3 -m py_compile test/modules/qa-31/native_fixture.py
  node --check test/modules/qa-31/integration.test.mjs
  git diff --check

Only test/modules/qa-31 and this handoff document are added.
