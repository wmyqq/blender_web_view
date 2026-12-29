# QA-46 · Native Skin Add → Decimate chain

- Issue: [#615](https://github.com/wmyqq/blender_web_view/issues/615)
- Scope: test-only; no production/shared CORE changes.
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `84b2461f1f5b27da788288dab40f5ad00324f3c1`

Skin Add seeds one layer, then Decimate face `[0]`, ratio `.5`, reduces
`8/12/6/24 → 5/8/5/16` while preserving five coordinate-keyed Skin rows.
Adapter and Blender4.3.2 native oracle compare topology/UV/material/skin/seam
state, source bytes, save/reopen and invalid/stale zero-write.
