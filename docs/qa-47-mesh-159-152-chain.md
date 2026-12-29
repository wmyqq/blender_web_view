# QA-47 · Native Skin Clear → Decimate chain

- Issue: [#617](https://github.com/wmyqq/blender_web_view/issues/617)
- Scope: test-only; no production/shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `ea92af307a2b0d99ac30dafead9d1434558b8bd6`

Skin Add seeds one layer, Skin Clear removes it, then Decimate face `[0]`, ratio
`.5`, reduces `8/12/6/24→5/8/5/16`. Adapter/native oracle compare cleared
skin state, topology/UV/material/seam identity, source bytes, save/reopen and
invalid/stale zero-write.
