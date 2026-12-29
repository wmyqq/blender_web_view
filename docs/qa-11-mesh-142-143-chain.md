# QA-11 · Native Symmetry Snap → Flip Quad chain

- Issue: #545
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Main base: `c026f766b3aa491e37ea5376a2c19e2db0715cba`
- Scope: test-only; no production adapter or shared CORE changes.

## Fixture and chain

The Blender 4.3.2 fixture is an asymmetric cube with vertex 0 shifted to x=`-0.8`, two UV layers, a marked seam, two material slots, and an unrelated triangle object. The test runs MESH-142 `apply_symmetry_snap` on vertex seed 0 (`NEGATIVE_X`, threshold 10, factor .5, `use_center=true`) followed by MESH-143 `apply_flip_quad` on face 0.

The test verifies that Symmetry Snap changes the expected pair of x coordinates (`-0.8/1.0 → -0.9/0.9`) without changing topology/faces/UV/material/seam, then Flip Quad changes only face 0 winding while keeping `[8,12,6,24]` counts, coordinates, semantic UV corners, material assignments, seam flags, and unrelated object identity stable.

## Stale seed and evidence

An invalid symmetry vertex seed `999` is rejected with `ValueError`, no in-memory mutation, and no source `.blend` byte change. The chain output is saved and reopened.

Acceptance command:

```bash
BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-11/integration.test.mjs
python3 -m py_compile test/modules/qa-11/native_fixture.py
node --check test/modules/qa-11/integration.test.mjs
git diff --check
```

## Observed Blender 4.3.2 evidence

- `QA11_CHAIN_PASS`: topology stayed `[8,12,6,24]`; Symmetry Snap changed x coordinates `-0.80000001/1.0 → -0.89999998/0.89999998`.
- Flip Quad changed only face 0 winding `[0,1,3,2] → [1,3,2,0]`; other faces, coordinates, semantic UV corners, material assignments, seam flags, and unrelated object remained unchanged.
- `QA11_STALE_SEED_PASS`: invalid vertex seed `999` rejected with zero-write and unchanged source `.blend` bytes.
- Output saved and reopened successfully (`QA11_REOPEN_PASS`).

Checks passed: Blender native Node 1/1, `py_compile`, `node --check`, `git diff --check`, and Vite build (existing >500 kB chunk warning only).
