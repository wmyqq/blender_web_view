# QA-15 · MESH-158 → MESH-159 chain

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`

Test-only integration probe:

1. Build a grid with UV layers/materials/seam and unrelated object.
2. Run MESH-158 Skin CustomData Add on explicit vertices `[0,1,2]`.
3. Run MESH-159 Skin CustomData Clear on the same vertices.
4. Verify skin layer cardinality `0→1→0`, all non-skin state, unrelated object, source no-write, reopen, and invalid add/clear rejection.

No production adapter or shared CORE wiring is modified.
