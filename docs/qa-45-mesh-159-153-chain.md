# QA-45 · Native Skin Clear → UV Reverse chain

- Issue: [#613](https://github.com/wmyqq/blender_web_view/issues/613)
- Scope: test-only; no production/shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `05e8fe6ff4d41319c053c148f2061e610ea6f02e`

Fixture seeds Skin, clears it, then reverses active UV on grid faces `[0,2]`.
Counts stay `16/24/9/36`; skin rows `1→0→0`; active UV changes only at
Reverse; secondary UV/material/seam/geometry remain stable. Adapter and native
Blender4.3.2 oracle compare coordinate-key topology/UV/material/skin, source
bytes, save/reopen and invalid/stale zero-write.
