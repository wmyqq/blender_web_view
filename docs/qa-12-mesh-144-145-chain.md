# QA-12 · Native Fill → Delete Selected Face chain

- Issue: #547
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Main base: `91185dbe0b65ac40ef523c64abb4473ab99cb27e`
- Scope: test-only; no production adapter or shared CORE changes.

## Fixture and chain

The Blender 4.3.2 fixture is a single closed four-edge boundary with two UV layers, two material slots, a seam, and an unrelated triangle object. The test executes MESH-144 native Fill, creating two faces, then MESH-145 ONLY_FACE deletion on face 0.

It checks Fill counts `[4,4,0,0] → [4,5,2,6]`, then Delete counts `[4,5,2,6] → [4,5,1,3]`. Original vertices/edges/coordinates/seam/layers/material slots remain stable; the remaining face, UV corner state, and material assignment equal the post-Fill state minus face 0. The unrelated object and source `.blend` remain unchanged.

## Stale seed and evidence

A face seed `0` against the original no-face source is rejected with `ValueError`, no in-memory mutation, and no source byte change. The chain output is saved and reopened.

Acceptance command:

```bash
BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-12/integration.test.mjs
python3 -m py_compile test/modules/qa-12/native_fixture.py
node --check test/modules/qa-12/integration.test.mjs
git diff --check
```

## Observed Blender 4.3.2 evidence

- `QA12_CHAIN_PASS`: Fill `[4,4,0,0] → [4,5,2,6]`; Delete face `[1,2,3]` then `[4,5,1,3]` with remaining face `[1,3,0]`.
- Original vertices/edges/coordinates/seam remained stable; UV layers stayed `QA12_UV_Main`, `QA12_UV_Alt`; material slots stayed `QA12 Material A`, `QA12 Material B`; surviving UV corners/material state matched the post-Fill state minus the deleted face.
- Unrelated object stayed unchanged; output reopened successfully (`QA12_REOPEN_PASS`).
- `QA12_STALE_SEED_PASS`: face seed `0` on the original no-face source rejected with zero-write and unchanged source bytes.

Checks passed: Blender native Node 1/1, `py_compile`, `node --check`, `git diff --check`, and Vite build (existing >500 kB chunk warning only).
