# DOC-15 · Fresh-main no-safe-leaf handoff

- Issue: #721
- Baseline: main=e432cac94544126c6f6c870454c5be2b5fe9a52e (live GitHub observation at 2026-12-30T12:11Z)
- Type: documentation-only; this handoff does not modify production adapters, shared CORE, src/App.vue, server/index.mjs, server/worker.py, or menu wiring.
- Dot-ID: 083958448a01130d6f38c4b018114dbb5d120984fb34468e1857d4979d98f01a~6b23c40e976483eab32e36b35350e2f0

## Fresh-main audit evidence

| Surface | Observation | Decision |
| --- | --- | --- |
| Main | e432cac94544126c6f6c870454c5be2b5fe9a52e observed at the scan time above | Use this SHA only as the scan baseline; recheck before any future claim |
| MESH-120…123 / existing PRs | PRs #451/#453/#455/#457 remain collaborator/current-owner work; root follow-up PR #720 is on protected main and awaits explicit user merge approval | Preserve all five; no merge, force-push, or duplicate implementation from DOC-15 |
| Open issues | GitHub Issues currently shows the UI/CORE backlog #271…#288; no safe unclaimed MESH-160+ leaf was identified | Do not manufacture a new production card from this scan |
| UI/CORE de-dup | test/modules/ui-28/README.md states Object > Snap’s eight rows already exist on main; CORE-16/21 shade work and UI-26/27/28 remain shared CORE/UI/menu scope | Keep UI/CORE work out of this docs-only lane |
| Shared-file boundary | docs/module-index.md forbids direct edits to src/App.vue, server/index.mjs, server/worker.py, or menu wiring without coordination | No shared wiring changes |
| Native leaf coverage | DOC-02 covers MESH-128…151; DOC-03 covers MESH-152…159 and says no safe non-duplicate headless leaf remains after MESH-159; it also protects MESH-120…123 | Treat MESH-128…159 as covered and MESH-120…123 as owned work |

## Why no new production leaf was claimed

- Existing MESH-120…123 work and PRs are owned/under review; DOC-15 must not duplicate or overwrite them.
- MESH-128…159 already cover the current deterministic native leaf lane with explicit selection/identity, save/reopen, and invalid/stale no-write evidence.
- UI-28 is already implemented on main per its test README; CORE/UI cards require coordinated shared wiring, not an isolated docs branch.
- Remaining tempting operators are already implemented, context/UI-only, blocked by Blender 4.3.2 headless polling, or owned by the shared CORE/UI lanes.

Decision: no safe unique production leaf was found in this fresh-main scan. DOC-15 is a docs-only handoff, not a fabricated adapter or a claim of unsupported Blender coverage.

## Stop conditions for a future card

1. Re-run the live main/issue/PR/branch scan immediately before claiming; do not rely on this snapshot.
2. Require a nonzero, deterministic Blender 4.3.2 native oracle on a visible valid fixture, source-byte/attribute preservation, .blend save/reopen evidence, and stale/invalid/hidden zero-write behavior.
3. Reject any card that duplicates MESH-120…123 or MESH-128…159, or that requires uncoordinated edits to shared CORE/UI/menu files.
4. Do not merge PR #720 (or any protected-main PR) without the user’s explicit approval.
5. Stop and hand off when only shared CORE/UI integration or unverified Blender assets remain.

## DOC-15 change scope and checks

1. Add this document under docs/coverage/ and refresh docs/module-index.md to point to DOC-15 while retaining DOC-02/03 and prior DOC history.
2. Keep production adapters, shared CORE, UI/menu wiring, and the root README unchanged.
3. Verify relative links/path existence, git diff --check, and the docs-only discovery check available in the cloud workspace.
4. Make no performance or full-chain browser-parity claim.
