# QA-28 · Native Select Sharp Edges → Delete Selected Faces

- Issue: #579
- Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
- Main base: c46e59365c75db5a0afcd69a33491cb7b4fd15ee
- Scope: test-only; no production adapter or shared CORE changes.

## Chain contract

The portable Blender 4.3.2 fixture contains a folded two-face component
sharing a sharp diagonal, a surviving flat quad, two UV layers, two material
slots, a seam, and an unrelated triangle object.

1. MESH-147 runs native bpy.ops.mesh.edges_select_sharp(sharpness=0.5) in
   edge mode. Its output is intentionally edge-domain selection only: the
   deterministic result is edge ID [0]; vertices are flushed but no face IDs
   are returned.
2. The selected edge is translated to incident visible face IDs by a
   coordinate-stable edge/face identity helper. The resulting face IDs [0, 1]
   are passed explicitly to MESH-145 native
   bpy.ops.mesh.delete(type='ONLY_FACE').
3. MESH-145 removes the two selected polygon faces and their loops while
   retaining all 8 vertices and 9 edges. The surviving flat quad's geometry,
   UVs, material, seam, sharp flags, hidden state, and the unrelated object
   are preserved.

This chain is distinct from QA-13 (Select Sharp → Delete Edges): it validates
the edge-domain-to-face-domain handoff and ONLY_FACE behavior.

## Negative and persistence evidence

- Invalid sharpness values (99.0, NaN) are rejected before native work with
  zero-write.
- A stale edge seed ([999]) is rejected by the stable incident-face mapping
  without a write.
- Invalid and duplicate MESH-145 face IDs ([999], [0, 0]) are rejected with
  zero-write.
- The source .blend remains byte-identical; the chain output is saved and
  reopened successfully.

## Acceptance commands

  BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-28/integration.test.mjs
  python3 -m py_compile test/modules/qa-28/native_fixture.py
  node --check test/modules/qa-28/integration.test.mjs
  git diff --check

The chain test deliberately does not modify server/modules/mesh-147 or
server/modules/mesh-145, nor any App/server/menu/shared CORE file.
