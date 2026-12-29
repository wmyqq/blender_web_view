# QA-10 · Native Hide Selected → Reveal Hidden chain

- Issue: #543
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Main base: `e4d301acd37c1064df4566d898e1d34f4d483ba5`
- Scope: test-only; no production adapter or shared CORE changes.

## Fixture and chain

The Blender 4.3.2 fixture is a cube with two UV layers, an explicit UV seam with a discontinuous corner offset, two material slots, and an unrelated triangle object. The test runs MESH-138 `apply_hide` on vertex seed `0` (`mode=v`, `unselected=false`) and then MESH-139 `apply_reveal` for both `select=false` and `select=true`.

The chain checks that Hide propagates native hidden flags without changing the cube's `[8,12,6,24]` topology, and that Reveal clears all hidden flags. With `select=false`, the visible mesh remains unselected; with `select=true`, only the original vertex seed is selected. UV layer data, seam, material slots/face assignments, geometry, and the unrelated object are compared structurally. The source `.blend` is byte-stable and each output is reopened.

## Repeat/stale guards

After a successful Reveal, a second Reveal on the now-visible mesh must reject with `ValueError` and zero in-memory mutation. A separate plain source with no hidden elements exercises the same stale/no-hidden rejection and source-byte no-write.

## Acceptance command

```bash
BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-10/integration.test.mjs
python3 -m py_compile test/modules/qa-10/native_fixture.py
node --check test/modules/qa-10/integration.test.mjs
git diff --check
```

## Observed Blender 4.3.2 evidence

- `QA10_CHAIN_PASS` (`select=false`): cube remained `[8,12,6,24]`; Hide produced hidden vertex `[0]`, edges `[0,1,10]`, faces `[0,3,4]`; Reveal cleared all hidden flags and left all domains unselected.
- `QA10_CHAIN_PASS` (`select=true`): the same hidden propagation and unchanged topology/structural data; Reveal restored only vertex `0` selection.
- Both UV layers (`QA10_UV_Seam`, `QA10_UV_Alt`), both material slots, seam, geometry, and the unrelated object stayed unchanged.
- `QA10_REPEAT_REVEAL_PASS`: repeat Reveal after visibility was restored rejected with `ValueError` and zero-write.
- `QA10_STALE_PLAIN_PASS`: Reveal on a plain source with no hidden elements rejected with zero-write; source `.blend` bytes stayed unchanged.
- Both saved outputs reopened successfully (`QA10_REOPEN_PASS`).

Checks passed: Blender native Node 1/1, `py_compile`, `node --check`, `git diff --check`, and Vite build (`VITE_STATUS=0`; existing >500 kB chunk warning only).
