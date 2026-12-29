# QA-09 · Native Edge Ring → Subdivide Edge Ring chain

- Issue: #541
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Main base: `a540d8492e3d317441f7e06beb65e4124c1b9b4f`
- Scope: test-only; no production adapter or shared CORE changes.

## Fixture and chain

The isolated Blender 4.3.2 fixture contains a 5×3 open quad strip, two UV layers, an explicit UV seam with a discontinuous corner offset, two material slots with alternating faces, and an unrelated triangle object. The test runs the merged leaf adapters in this order:

1. MESH-141 `apply_edge_ring` with edge seed `5`.
2. MESH-156 `apply_subdivide_edgering` with the explicit seed returned by step 1, `number_cuts=2`, `interpolation=PATH`, `smoothness=1`, and `profile_shape=SMOOTH`.

The chain is expected to grow the fixture from `[24, 38, 15, 60]` to `[36, 60, 25, 100]` (vertices, edges, faces, loops) on Blender 4.3.2. The test checks that the seed and generated edges remain selected, every original face-corner UV/material tuple remains present by coordinate/corner identity, UV layer names and active layer remain stable, material slot identity remains stable, seam endpoints propagate, and the unrelated object is byte/semantic-identical.

## Active-edge history prerequisite

Both leaf adapters intentionally finish in Object mode. Therefore Blender does not expose a persistent BMesh active-edge history after MESH-141 for MESH-156 to consume. The chain passes the explicit `edge_ids` seed returned from MESH-141 and records:

`QA09_ACTIVE_HISTORY_PREREQUISITE`: persistent active-edge history was not transferred; no production change was made.

A future CORE/UI integration may need an explicit selection-history/revision contract if it requires active-edge semantics beyond the explicit seed.

## Stale seed and evidence

The test uses an out-of-range edge ID equal to the pre-operation edge count as a reproducible stale seed. MESH-156 rejects it with `ValueError`, the in-memory signature remains unchanged, and the source `.blend` bytes remain unchanged. The chain output is saved and reopened to verify portability.

Acceptance command:

```bash
BLENDER_BIN=/usr/bin/blender node --test test/modules/qa-09/integration.test.mjs
python3 -m py_compile test/modules/qa-09/native_fixture.py
node --check test/modules/qa-09/integration.test.mjs
git diff --check
```

## Observed Blender 4.3.2 evidence

- `QA09_CHAIN_PASS`: `[24, 38, 15, 60] → [36, 60, 25, 100]`; MESH-141 selected 16 edges, MESH-156 left 18 selected edges including the seed and generated edges.
- UV layers remained `QA09_UV_Seam`, `QA09_UV_Alt`; material slots remained `QA09 Material A`, `QA09 Material B`.
- The marked seam remained present and its endpoint coordinates were retained; unrelated object identity remained unchanged.
- `QA09_ACTIVE_HISTORY_PREREQUISITE`: both calls observed `OBJECT` mode, so persistent active-edge history was not transferred.
- `QA09_STALE_SEED_PASS`: out-of-range seed `38` was rejected with no in-memory mutation and no source `.blend` byte change.
- Source `.blend` remained unchanged; the chain output reopened successfully (`QA09_REOPEN_PASS`).

Checks passed: native Node test 1/1, `py_compile`, `node --check`, `git diff --check`, and Vite build (existing >500 kB chunk warning only).
