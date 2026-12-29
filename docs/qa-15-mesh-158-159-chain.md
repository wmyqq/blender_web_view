# QA-15 · Native Skin CustomData Add → Clear chain

- Issue: #553
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Main base: `8f1b27273ed8db30792fafcff12a1da8b1f88644`
- Scope: test-only; no production adapter or shared CORE changes.

## Fixture and chain

The Blender 4.3.2 fixture is a grid with two UV layers, material slots, seam, and unrelated triangle. MESH-158 adds Skin CustomData for vertices `[0,1,2]`; MESH-159 clears it.

The chain verifies exact Skin layer cardinality `0 → 1 → 0`, stable topology/coordinates/UV/material/seam/hidden state; native vertex selection state is recorded, unrelated object identity, source bytes, and save/reopen.

## Stale seeds and evidence

Invalid Add vertex seed `999` and Clear on a mesh with no skin layer both reject with zero-write and source byte stability.

Acceptance command:

```bash
BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-15/integration.test.mjs
python3 -m py_compile test/modules/qa-15/native_fixture.py
node --check test/modules/qa-15/integration.test.mjs
git diff --check
```

## Observed Blender 4.3.2 evidence

- `QA15_CHAIN_PASS`: grid counts remained `[16,24,9,36]`; Skin layers transitioned exactly `0 → 1 → 0`.
- UV layers (`QA15_UV_Main`, `QA15_UV_Alt`), material slots, seam, topology, coordinates, and hidden state remained stable; unrelated object unchanged. Native vertex-selection state is reported by the leaf calls rather than forced to the pre-call mesh selection.
- `QA15_STALE_SEED_PASS`: invalid Add seed `999` and Clear without a Skin layer both rejected with zero-write and unchanged source bytes.
- Output save/reopen passed (`QA15_REOPEN_PASS`).

Checks passed: Blender native Node 1/1, `py_compile`, `node --check`, `git diff --check`, and Vite build (existing >500 kB chunk warning only).
