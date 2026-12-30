# DOC-13 · Post-DOC-12 deep scan and no-safe-leaf handoff

- **Issue:** #715
- **Baseline:** `main=2cce2066d1f8e1183e2bd6a11378e1c7608353c6` (DOC-12 merge)
- **Latest main observation:** `2026-12-30T05:05:07Z` from the main commit feed
- **Type:** documentation-only; this handoff does not modify production adapters, shared CORE, `src/App.vue`, `server/index.mjs`, `server/worker.py`, or menu wiring.
- **Dot-ID:** `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`

## Deep scan evidence

This review used the cloud Git API and repository tree from the current main, not a local Windows checkout. The previous handoff is [DOC-12](doc-12-post-doc11-deep-scan-handoff.md); the maintained index is [docs/module-index.md](../module-index.md).

| Surface | Observation | Decision |
| --- | --- | --- |
| Main | `2cce206` is the current tip after DOC-12; no later production change was observed | Use this SHA as the scan baseline |
| Open PRs | API returned zero open pull requests | No unmerged change needs coordination |
| Open Issues | Existing CORE/UI backlog #271–#288; no MESH-160+ card or competing DOC-13 claim | Keep this card isolated and do not take CORE/UI work |
| Remote branches | Historical MESH-120–123, IO/MAT/CORE/UI, and prior QA/DOC branches remain; no new MESH-160+ leaf branch | Preserve collaborator-owned and shared-CORE scope |
| `server/modules` + `test/modules` | MESH-128–159 and their QA chain remain present; earlier leaf families, export/material/UI suites, and guards are indexed | No missing deterministic headless leaf surfaced |
| Coverage docs | DOC-10, DOC-11, DOC-12 and QA coverage remain linked from the module index | Add only this latest handoff while retaining history |

## Why no new production leaf was claimed

- MESH-128–159 already cover the current native leaf lane with explicit selection, topology/identity, UV/material, save/reopen, and stale/invalid no-write contracts.
- Remaining tempting Blender operators are already implemented elsewhere, controlled no-ops, context/UI-only, or blocked by Blender 4.3.2 headless polling. A new adapter would either duplicate an existing module or misrepresent unsupported behavior.
- MESH-120–123 and the IO/MAT/UI/CORE backlog remain collaborator-owned or shared wiring. The scan found no safe isolated path that would avoid those scopes.
- A future MESH-160+ card must first demonstrate a nonzero native delta on a visible valid Blender 4.3.2 fixture, source-byte preservation, `.blend` save/reopen evidence, and stale/invalid zero-write behavior.

**Decision:** no safe unique production leaf was found in this scan. DOC-13 is a docs-only handoff, not a fabricated adapter or a claim of unsupported Blender coverage.

## DOC-13 change scope

1. Add this scan under `docs/coverage/`.
2. Refresh `docs/module-index.md` to baseline `2cce206`, link DOC-13 as the latest scan, and retain DOC-12 and earlier history.
3. Keep the root README, production adapters, shared CORE, and menu wiring unchanged.
4. Verify relative links, `git diff --check`, QA-08 targeted discovery, Node syntax, and Vite when the cloud workspace permits.
5. Make no performance claim; this handoff only records coverage and ownership boundaries.
