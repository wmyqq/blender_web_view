# QA-13 · Native Select Sharp → Delete Edges chain

- Issue: #549
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Main base: `34a5297d4c2c1e704f013c93b672242149e04ede`
- Scope: test-only; no production adapter or shared CORE changes.

## Fixture and chain

The Blender 4.3.2 fixture contains a folded two-face component sharing a sharp diagonal, a flat quad component, two UV layers, two material slots, a seam, and an unrelated triangle. MESH-147 runs at sharpness `0.5`; its returned edge IDs are passed to MESH-148.

The test verifies the sharp selection is non-empty, selected edge deletion removes only the two incident folded faces, retains coordinates and surviving flat face/topology, preserves UV/material state and layers, and leaves the unrelated object unchanged.

## Stale seed and evidence

Edge seed `999` is rejected with `ValueError`, zero-write, and source `.blend` byte stability. The chain output is saved and reopened.

Acceptance command:

```bash
BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-13/integration.test.mjs
python3 -m py_compile test/modules/qa-13/native_fixture.py
node --check test/modules/qa-13/integration.test.mjs
git diff --check
```

## Observed Blender 4.3.2 evidence

- `QA13_CHAIN_PASS`: Select Sharp returned edge `[0]`; Delete Edges removed incident faces `[0,1]` and changed counts `[8,9,3,10] → [8,8,1,4]`.
- Remaining face `[4,5,6,7]`, coordinates, UV layers (`QA13_UV_Main`, `QA13_UV_Alt`), material slots (`QA13 Material A`, `QA13 Material B`), and unrelated object remained stable.
- `QA13_STALE_SEED_PASS`: edge seed `999` rejected with zero-write and unchanged source bytes.
- Output save/reopen passed (`QA13_REOPEN_PASS`).

Checks passed: Blender native Node 1/1, `py_compile`, `node --check`, `git diff --check`, and Vite build (existing >500 kB chunk warning only).
