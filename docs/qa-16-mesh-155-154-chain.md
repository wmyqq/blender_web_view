# QA-16 · Native Faces Mirror UV → UV Rotate chain

- Issue: #555
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Main base: `db911c2c7a9fc4ae52002a5f6318145e7817df1e`
- Scope: test-only; no production adapter or shared CORE changes.

The Blender 4.3.2 fixture is a quad grid with two UV layers, seam, materials, and unrelated triangle. MESH-155 mirrors active UVs on faces `[0,2]`, then MESH-154 rotates those UVs. The test checks semantic active-UV changes, secondary UV/layer identity, active layer, topology, materials, seam, unrelated object, source bytes, and reopen.

Invalid face seed `999` rejects with zero-write.

```bash
BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-16/integration.test.mjs
python3 -m py_compile test/modules/qa-16/native_fixture.py
node --check test/modules/qa-16/integration.test.mjs
git diff --check
```

## Observed Blender 4.3.2 evidence

- `QA16_CHAIN_PASS`: grid counts remained `[16,24,9,36]`; faces `[0,2]`; active UV index 0.
- Faces Mirror UV followed by UV Rotate changed intended active UVs; secondary UV, UV layer identity, materials, seam, geometry, and unrelated object stayed stable.
- `QA16_STALE_SEED_PASS`: face seed `999` rejected with zero-write and source byte stability.
- Output save/reopen passed (`QA16_REOPEN_PASS`).

Checks passed: Blender native Node 1/1, `py_compile`, `node --check`, `git diff --check`, and Vite build (existing >500 kB chunk warning only).
