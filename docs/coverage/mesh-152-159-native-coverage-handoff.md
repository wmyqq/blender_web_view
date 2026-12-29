# DOC-03: MESH-152–159 Native Coverage Handoff

- Issue: #538
- Owner Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Baseline reviewed: `cdecdb511363df78e172a8e5fed61c305ef6b164`
- Type: documentation-only; no production, CORE, App, worker, or menu wiring changes.

This handoff preserves the leaf boundary after MESH-152–159 and records why
several tempting Blender operators are not safe to turn into another card yet.
It is a coverage record, not a claim that any leaf is wired into the web UI.

## MESH-152–159 coverage

| Card | Native source of truth | Contract boundary | Evidence / merge |
|---|---|---|---|
| MESH-152 | `bpy.ops.mesh.decimate` | finite ratio, visible explicit selection, no modifiers/custom normals/shape keys; identity-stable topology attributes | #522/#523, main `b5bb482cc03a54c6af19646b128a943f440fa4d6` |
| MESH-153 | `bpy.ops.mesh.uvs_reverse` | active UV layer + visible face IDs; UV-only operation and topology/material identity | #524/#525, main `95f12503c90cb43fc1b080eca751c29f8b97dafc` |
| MESH-154 | `bpy.ops.mesh.uvs_rotate` | active UV layer + visible faces + `use_ccw`; UV-only identity guards | #526/#527, main `1f2b9a829afd200d39b4774fb00bff5780dc293b` |
| MESH-155 | `bpy.ops.mesh.faces_mirror_uv` | active UV layer + visible face IDs + direction/precision; topology/material/layer identity | #528/#529, main `9794decaa98855e225c06addf45eee97ffd31984` |
| MESH-156 | `loop_multi_select(ring=True)` then `bpy.ops.mesh.subdivide_edgering` | one edge seed/history; cuts/interpolation/smooth/profile limits; original vertices, UV, material, hidden identity | #530/#531, main `f79635774f09f895b854253e34e7467d18192a4b` |
| MESH-157 | `bpy.ops.mesh.merge_normals` | parameterless native call; explicit non-empty face/vertex IDs; creates custom normals without geometry/UV/material writes | #532/#533, main `1c3702c4734f14a64bfb285f752c9e717c3d6767` |
| MESH-158 | `bpy.ops.mesh.customdata_skin_add` | explicit visible vertex IDs; no existing skin layer; adds exactly one `mesh.skin_vertices` layer | #534/#535, main `17a9c08ad9c6205a8449d16bf259c918342991e6` |
| MESH-159 | `bpy.ops.mesh.customdata_skin_clear` | explicit visible vertex IDs + exactly one existing skin layer; removes exactly that layer | #536/#537, main `cdecdb511363df78e172a8e5fed61c305ef6b164` |

Each leaf has an independent Blender 4.3.2 oracle, save/reopen comparison,
invalid/stale/hidden no-write checks, and isolated files under its own
`server/modules/mesh-<card>` and `test/modules/mesh-<card>` directory. These
merges are leaf implementations only. Shared dispatch/UI acceptance remains a
separate CORE responsibility.

## De-duplication and collaborator boundary

At the baseline, active collaborator PRs are #443/#447/#451/#453/#455/#457
(MESH-117–122) plus UI-26 #381, UI-27 #371, UI-30 #355, and MESH-48 #332.
MESH-120–123 must not be overwritten or duplicated. The normal-related
MESH-157 leaf is deliberately limited to `merge_normals`; it does not claim
`smooth_normals`, `set_normals_from_faces`, or the collaborator's separate
material/random operations.

The earlier MESH-128–151 native coverage is documented in
`docs/coverage/mesh-128-151-native-coverage-handoff.md` (DOC-02). No card in
this document reopens or replaces those operations.

## Blender 4.3.2 headless poll matrix

The probe used a fresh cube, Edit Mode, all elements selected, and Blender
4.3.2 `/usr/bin/blender --factory-startup -b`. `FINISHED` here is only an
operator observation; it is not an approval to expose an operation without a
contract and owner.

| Candidate | Observation | Decision |
|---|---|---|
| `point_normals(mode=COORDINATES)` | `poll=True`, `FINISHED`, creates custom normals; no production module/Issue at baseline | **Blocked:** same custom-normal payload family as MESH-157 and active MESH-120–123 normal work; needs explicit owner/scope review before a new card |
| `faces_shade_smooth` / `faces_shade_flat` | `poll=True`, `FINISHED`, changes face smooth flags | **Blocked:** active UI-26/UI-27 and CORE-16 (#273)/CORE-21 (#280) shade-menu contracts; do not create a duplicate leaf |
| `region_to_loop` / `loop_to_region` | `poll=True`, `FINISHED`, selection-only | **Blocked:** selection-region semantics overlap open MESH-95 (#393); requires existing selection/UI contract rather than an isolated duplicate |
| `dissolve_mode` | `poll=True`, `FINISHED` in the generic probe | **Blocked:** context-driven mode operation with no explicit stable selection contract; not a distinct write-safe leaf |
| `duplicate` | `poll=True`, `FINISHED` in the generic probe | **Blocked:** project already exposes selection duplication through CORE/worker `duplicate_elements`; a second native leaf would duplicate dispatch semantics |
| `customdata_mask_clear` | `poll=False` in headless Edit Mode | **Rejected:** sculpt/context dependent |
| `rip` / `rip_edge` | `poll=False` in headless Edit Mode | **Rejected:** interactive mouse/region context required |
| `colors_reverse` / `colors_rotate` | Blender 4.3.2 headless probe crashed after creating a corner color attribute | **Rejected:** unsafe cloud/headless evidence; do not claim support |
| sculpt mask/face-set extraction candidates | no valid modeling Edit Mode poll | **Rejected:** sculpt-only context, outside this leaf batch |

The probe intentionally does not turn a `FINISHED` no-op or a context-only
operator into a production feature. A future card must first show a fresh
main scan, no active owner conflict, a deterministic headless/native oracle,
and an identity/no-write contract appropriate to that operator.

## Remaining blockers and handoff

1. No safe, non-duplicate headless leaf was found after MESH-159. Keep the
   production tree unchanged until a new operator has a real native oracle.
2. MESH-120–123 and the UI/Core shade work remain collaborator-owned. Coordinate
   through their Issues/PRs; do not edit shared `App.vue`, `server/index.mjs`,
   `server/worker.py`, or menu wiring from this leaf lane.
3. MESH-152–159 are not automatically reachable from the browser. CORE must
   separately add routes/menu entries and perform browser/native acceptance.
4. For any future card, repeat the baseline sync, module/Issue/PR/branch grep,
   Blender poll/parameter probe, independent `.blend` save/reopen test, and
   `py_compile`/`node --check`/Vite/App sanity before opening a PR.

## Reproducible checks for this handoff

- `git diff --check` passes on this docs-only branch.
- Markdown path/link scan confirms every referenced local handoff path exists.
- The poll observations above are recorded from the fresh Blender 4.3.2
  headless matrix; no performance claim is made.
