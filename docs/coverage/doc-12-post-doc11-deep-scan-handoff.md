# DOC-12 · Post-DOC-11 deep scan and no-safe-leaf handoff

- **Issue:** #713
- **Baseline:** `main=de8bfca22269cbc8b1d5dae44f3dd46450b454f8` (DOC-11 merge)
- **Latest main observation:** `2026-12-30T04:05:27Z` from the main commit feed
- **Type:** documentation-only; this handoff does not modify production adapters, shared CORE, `src/App.vue`, `server/index.mjs`, `server/worker.py`, or menu wiring.
- **Dot-ID:** `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`

## Deep scan evidence

This review used cloud Git views and the browser/API surfaces rather than a local Windows checkout. The previous handoff is [DOC-11](doc-11-post-doc10-scan-handoff.md); the detailed index is [docs/module-index.md](../module-index.md).

| Surface | Observation | Decision |
| --- | --- | --- |
| Main | `de8bfca` remains the latest merge after DOC-11 | Use this SHA as the only baseline |
| Open PRs | 0 after PR #712 | No unmerged change to overwrite |
| Open Issues | Existing UI/CORE backlog #271–#288; no DOC-12 or MESH-160+ card before #713 | Keep the new card isolated |
| Remote branches | Historical MESH-120–123, IO/MAT/CORE/UI, and prior QA/DOC branches remain | Preserve collaborator-owned and shared-CORE scope |
| `server/modules` + `test/modules` | MESH-128–159 and prior leaf families remain indexed | No missing deterministic MESH-160+ headless adapter surfaced |
| `docs/module-index.md` + coverage | DOC-10/DOC-11 plus QA-09–48 remain current | Add only this handoff and retain history |

## Why no new production leaf was claimed

- MESH-128–159 already cover the current native leaf lane with explicit selection, topology, identity, save/reopen, and no-write contracts.
- Remaining tempting operators are covered, controlled no-ops, context/UI-only, or blocked by Blender 4.3.2 headless polling.
- MESH-120–123, IO/MAT, UI, CORE, and menu wiring remain collaborator-owned; manufacturing a leaf there would violate the one-card rule.
- A future MESH-160+ card must first prove a nonzero Blender 4.3.2 native delta on a visible valid fixture, source-byte/save-reopen evidence, and stale/invalid zero-write behavior.

**Decision:** no safe unique production leaf was found in this deep scan. DOC-12 is a docs-only handoff, not a fabricated adapter.

## DOC-12 change scope

1. Add this scan under `docs/coverage/`.
2. Refresh `docs/module-index.md` to `main=de8bfca` and this latest handoff while retaining DOC-11.
3. Keep the root README, production adapters, shared CORE, and menu wiring unchanged.
4. Verify relative links, `git diff --check`, QA-08 targeted discovery, and Vite when the cloud workspace permits.
5. Make no performance claim.
