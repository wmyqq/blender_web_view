# DOC-10 · Post-DOC-09 repository scan and no-safe-leaf handoff

- **Issue:** [#709](https://github.com/wmyqq/blender_web_view/issues/709)
- **Baseline:** `main=fff2da30233cbe3db1f7aa55c24fe1602342665b` (DOC-09)
- **Scan time:** 2026-12-30T03:34:53Z
- **Type:** documentation-only. This handoff does not modify production adapters, shared CORE, `src/App.vue`, `server/index.mjs`, `server/worker.py`, or menu wiring.
- **Dot-ID:** `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`

## Fresh repository scan

The scan used a fresh cloud clone of `origin/main`, a full remote-branch listing, and the GitHub Issues/Pull Requests views. It intentionally did not rely on a local Windows checkout.

| Surface | Result | Decision |
| --- | --- | --- |
| Main | `fff2da3` after DOC-09 | Use as the only baseline for this handoff. |
| Open PRs | 0 | No unmerged production or documentation PR to overwrite. |
| Open Issues | 16, all existing UI/CORE backlog #271–#288 | No DOC-10, MESH-160+, or isolated leaf card existed before #709. |
| Remote branches | Historical UI/CORE, MAT, IO and MESH work branches remain, including MESH-120–123 ranges | Preserve these branches and do not edit collaborator/shared-CORE scope. |
| `server/modules` + `test/modules` | MESH-128–159 and prior leaf families present | No missing MESH-160+ module with a known deterministic headless contract. |
| `docs/tasks` + coverage handoffs | Existing leaf contracts and negative evidence are documented | Do not create a duplicate native wrapper or lifecycle chain. |

## Why no new leaf was claimed

The remaining tempting candidates are not safe, unique headless work under the current ownership rules:

- MESH-106 Fill Grid simple-boundary probe is a controlled no-op. A future card must construct a genuinely supported multi-boundary fixture and prove a nonzero topology delta before claiming it.
- MESH-111–113 are standalone native probes without public `apply_*` adapters, HTTP routes, or browser contracts. A lifecycle test would falsely imply production integration.
- `point_normals`, face shading, region/loop conversion, and similar normals/selection operators overlap MESH-157, MESH-120–123, UI-26/UI-27, or MESH-95 contracts. Context-driven `dissolve_mode` and `duplicate` lack a stable isolated contract; sculpt/interactive operators do not poll in headless Edit Mode.
- IO-01/IO-02 export and shared CORE/App/menu wiring remain collaborator-owned. This leaf lane must not modify them to manufacture a card.

**Decision:** no safe new production leaf is claimed. The next implementation card must repeat the full scan and first establish a deterministic Blender 4.3.2 native oracle, visible/valid selection contract, source-byte and save/reopen evidence, and stale/invalid zero-write behavior.

## DOC-10 change scope

- Add this scan handoff under `docs/coverage/`.
- Refresh `docs/module-index.md` to point at `main=fff2da3` and this latest handoff.
- Keep the root README unchanged; it already provides the concise entrypoint required by DOC-09.
- Verify relative links, `git diff --check`, QA-08 isolated test discovery and a Vite build when the cloud workspace permits them. Full `npm test` is not a gate if the managed `/tmp` filesystem returns EROFS or environment-sensitive long tests recur.

No performance claim is made.
