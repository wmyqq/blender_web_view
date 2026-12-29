# QA-14 · Native UV Reverse → UV Rotate chain

- Issue: #551
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Main base: `accce3de85eaeaa02c03b1db9bc1339f8ae66b69`
- Scope: test-only; no production adapter or shared CORE changes.

## Fixture and chain

The Blender 4.3.2 fixture is a quad grid with two UV layers, a seam, two material slots, selected faces `[0,2]`, and an unrelated triangle. MESH-153 reverses the active UV layer on those faces; MESH-154 rotates the same active UV faces counter-clockwise. The secondary UV layer, geometry/topology, seam, material slots/assignments, and unrelated object are expected to remain stable.

The test compares face-corner UV semantics after each native step, verifies active-layer identity, and saves/reopens the chain output.

## Stale seed and evidence

Face seed `999` is rejected by MESH-154 with zero-write and source byte stability.

Acceptance command:

```bash
BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-14/integration.test.mjs
python3 -m py_compile test/modules/qa-14/native_fixture.py
node --check test/modules/qa-14/integration.test.mjs
git diff --check
```

## Observed Blender 4.3.2 evidence

- `QA14_CHAIN_PASS`: grid counts remained `[16,24,9,36]`; selected faces `[0,2]`; active UV layer stayed index 0.
- Active UV changed sequentially through Reverse then Rotate; secondary `QA14_UV_Alt` remained unchanged. Both UV layers, material slots, seam, geometry, and unrelated object remained stable.
- `QA14_STALE_SEED_PASS`: face seed `999` rejected with zero-write and unchanged source bytes.
- Output save/reopen passed (`QA14_REOPEN_PASS`).

Checks passed: Blender native Node 1/1, `py_compile`, `node --check`, `git diff --check`, and Vite build (existing >500 kB chunk warning only).
