# DOC-03: MESH-152–159 Native Coverage Handoff

- Issue: #538
- Owner Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline: `cdecdb511363df78e172a8e5fed61c305ef6b164`
- Type: documentation-only. No production, CORE, App, worker, or menu wiring changes.

This note preserves the leaf boundary after MESH-152–159 and records why
remaining tempting Blender operators are not safe to turn into another card.
It does not claim that any listed leaf is wired into the browser UI.

## Covered leaves

| Card | Native source and contract | Evidence / merged main |
|---|---|---|
| MESH-152 | `mesh.decimate`; finite ratio, visible explicit selection, no modifier/custom-normal/shape-key source; topology identity checks | #522/#523; `b5bb482cc03a54c6af19646b128a943f440fa4d6` |
| MESH-153 | `mesh.uvs_reverse`; active UV + visible faces; UV-only topology/material identity | #524/#525; `95f12503c90cb43fc1b080eca751c29f8b97dafc` |
| MESH-154 | `mesh.uvs_rotate`; active UV + visible faces + `use_ccw`; UV-only identity | #526/#527; `1f2b9a829afd200d39b4774fb00bff5780dc293b` |
| MESH-155 | `mesh.faces_mirror_uv`; active UV + visible face IDs + direction/precision | #528/#529; `9794decaa98855e225c06addf45eee97ffd31984` |
| MESH-156 | `loop_multi_select(ring=True)` then `mesh.subdivide_edgering`; one seed/history, cuts/interpolation/smooth/profile limits | #530/#531; `f79635774f09f895b854253e34e7467d18192a4b` |
| MESH-157 | parameterless `mesh.merge_normals`; non-empty face/vertex IDs; creates custom normals without geometry/UV/material writes | #532/#533; `1c3702c4734f14a64bfb285f752c9e717c3d6767` |
| MESH-158 | parameterless `mesh.customdata_skin_add`; visible vertex IDs, no pre-existing layer; adds exactly one `mesh.skin_vertices` layer | #534/#535; `17a9c08ad9c6205a8449d16bf259c918342991e6` |
| MESH-159 | parameterless `mesh.customdata_skin_clear`; visible vertex IDs + exactly one existing layer; removes exactly that layer | #536/#537; `cdecdb511363df78e172a8e5fed61c305ef6b164` |

Each leaf has its own `server/modules/mesh-<card>` and
`test/modules/mesh-<card>` directory, independent Blender 4.3.2 oracle,
`.blend` save/reopen comparison, and invalid/stale/hidden no-write checks.
These are leaf implementations only; CORE must separately wire routes, menus,
and browser/native acceptance. Earlier MESH-128–151 coverage is recorded in
`docs/coverage/mesh-128-151-native-coverage-handoff.md` (DOC-02).

## De-duplication boundary

At the baseline, active collaborator PRs are #443/#447/#451/#453/#455/#457
(MESH-117–122), UI-26 #381, UI-27 #371, UI-30 #355, and MESH-48 #332.
MESH-120–123 remain collaborator-owned and must not be overwritten. MESH-157
only covers `merge_normals`; it does not claim `smooth_normals`,
`set_normals_from_faces`, or the collaborator's separate material/random work.

## Blender 4.3.2 headless poll matrix

Probe setup: fresh cube, Edit Mode, all elements selected,
`/usr/bin/blender --factory-startup -b`; `FINISHED` is an observation, not a
feature approval.

| Candidate | Observed result | Decision |
|---|---|---|
| `point_normals(mode=COORDINATES)` | `poll=True`, `FINISHED`, custom normals become true; no current module/Issue | **Blocked:** same custom-normal payload family as MESH-157 and active MESH-120–123 normals work; needs a separately owned scope review |
| `faces_shade_smooth` / `faces_shade_flat` | `poll=True`, `FINISHED`, face smooth flags only | **Blocked:** UI-26/UI-27 and CORE-16 (#273)/CORE-21 (#280) shade contracts are active |
| `region_to_loop` / `loop_to_region` | `poll=True`, `FINISHED`, selection-only | **Blocked:** overlaps open MESH-95 (#393) linked/loop region selection semantics |
| `dissolve_mode` | `poll=True`, `FINISHED` in the generic probe | **Blocked:** context-driven mode operation lacks an explicit stable selection contract |
| `duplicate` | `poll=True`, `FINISHED` in the generic probe | **Blocked:** project already exposes selection duplication via CORE/worker `duplicate_elements`; avoid a duplicate native dispatch leaf |
| `customdata_mask_clear` | `poll=False` in headless Edit Mode | **Rejected:** sculpt/context dependent |
| `rip` / `rip_edge` | `poll=False` in headless Edit Mode | **Rejected:** interactive mouse/region context required |
| `colors_reverse` / `colors_rotate` | Blender 4.3.2 headless probe crashed after creating a corner color attribute | **Rejected:** unsafe cloud/headless evidence |
| sculpt mask/face-set extraction | no valid modeling Edit Mode poll | **Rejected:** sculpt-only context |

No candidate above is promoted to a new production leaf. A future card must
repeat a fresh-main module/Issue/PR/branch scan, prove a deterministic native
oracle and no-write contract, and coordinate any CORE/normal/UI ownership
before implementation.

## Remaining blockers and handoff

1. No safe, non-duplicate headless leaf was found after MESH-159. Keep the
   production tree unchanged until a new operator has a real native oracle.
2. MESH-120–123 and UI/Core shade work remain collaborator-owned. Do not edit
   shared `App.vue`, `server/index.mjs`, `server/worker.py`, or menu wiring from
   this leaf lane.
3. MESH-152–159 are not automatically reachable from the browser. CORE must
   add routes/menu entries and perform browser/native acceptance separately.
4. Future cards must rerun native poll/parameter probing, independent `.blend`
   save/reopen, `py_compile`, `node --check`, Vite/App sanity, and diff checks.

## Checks

This docs-only branch passes `git diff --check` and a path/link assertion for
DOC-02. The poll observations above are from Blender 4.3.2 headless; no
performance claim is made.
