# QA-44 · Native Skin Clear → UV Rotate chain

- Issue: [#611](https://github.com/wmyqq/blender_web_view/issues/611)
- Scope: test-only; no production/shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `3854ce952cf8508ade314bc46343fac4db6609c3`

Fixture seeds one Skin layer, clears it with MESH-159, then rotates UV with
MESH-154. Counts stay `8/12/6/24`; skin rows `1→0→0`; active UV changes only at
Rotate; all geometry/material/seam/secondary UV state remains stable. Adapter
and independent Blender4.3.2 oracle compare coordinate-key topology, UV,
material, skin, hidden/selection and unrelated-object state, plus source bytes,
save/reopen and invalid zero-write.
