# DOC-02 · MESH-128–151 Native Coverage Handoff

- Issue: #520
- Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
- Baseline: origin/main at the start of this handoff (the requested handoff baseline included main 55f9df5)
- Scope: documentation only. This change does not modify production code, shared CORE, src/App.vue, server/index.mjs, server/worker.py, or menu wiring.

## Purpose and acceptance boundary

MESH-128 through MESH-151 are isolated native Blender leaf adapters. This document records their contracts, evidence, and limits so that a later CORE owner can wire routes deliberately. A merged leaf is not a Web/UI integration, a menu integration, or full-chain acceptance.

The cards below were selected only after a fresh-main de-duplication scan. Existing shared dispatch and context-driven/UI-only operations are called out separately instead of being reimplemented.

## Verification baseline

- Blender native evidence uses Blender 4.3.2 and the card-specific .blend save/reopen fixtures where applicable.
- Card checks include the target native oracle, Python compilation, Node syntax checks, and the relevant no-write/undo/reopen assertions.
- The repository Vite build was run in the handoff batch (1092 modules; only the existing chunk-size warning was emitted).
- No performance result is claimed. Blender 5.3.1 pixel parity and production WebSocket/UI wiring remain separate acceptance work.

## Native leaf coverage

### Selection and local topology helpers

- **MESH-128** — Issue #472 / PR #473, bpy.ops.mesh.remove_doubles (Merge by Distance). Vertex IDs are explicit, threshold is finite and bounded, and the native scratch copy preserves the required topology/UV/attribute checks. Invalid, hidden, stale, or unsupported selections are rejected without a write.
- **MESH-129** — Issue #474 / PR #475, bpy.ops.mesh.select_more. Vertex, edge, and face modes are supported with explicit IDs and use_face_step; the operation changes selection only and permits an empty result.
- **MESH-130** — Issue #476 / PR #477, bpy.ops.mesh.select_less. Vertex, edge, and face modes are supported with use_face_step; selection is the only intended mutation and an empty result is valid.
- **MESH-131** — Issue #478 / PR #479, bpy.ops.mesh.select_random. Vertex, edge, and face modes use explicit IDs, finite ratio in [0, 1], a uint32 seed, and SELECT or DESELECT action. Unsupported action values are rejected; deterministic seed behavior is part of the native evidence.
- **MESH-132** — Issue #480 / PR #481, bpy.ops.mesh.select_axis. The headless-safe contract is vertex mode only. Orientation, sign, and X/Y/Z axis are validated; edge and face modes return a no-write rejection. The Blender 4.3.2 matrix recorded e/f as CANCELLED, so this is not advertised as all-mode coverage.
- **MESH-133** — Issue #482 / PR #483, bpy.ops.mesh.select_mirror. Vertex, edge, and face modes accept a non-empty subset of X/Y/Z axes and an extend flag; selection is updated without geometry edits.
- **MESH-134** — Issue #484 / PR #485, bpy.ops.mesh.select_next_item. Vertex, edge, and face modes use explicit selection/history inputs. A valid native no-op is retained as a result rather than being treated as an invented geometry change.
- **MESH-135** — Issue #486 / PR #487, bpy.ops.mesh.select_prev_item. Vertex, edge, and face modes use pair/history state; empty or unavailable history is a legal no-op with no write.
- **MESH-136** — Issue #488 / PR #489, bpy.ops.mesh.select_ungrouped. Vertex mode only, with at least one vertex group required and an explicit extend flag. Edge and face requests are rejected without mutation.
- **MESH-137** — Issue #490 / PR #491, bpy.ops.mesh.select_all. Vertex, edge, and face modes expose the native TOGGLE, SELECT, DESELECT, and INVERT actions.
- **MESH-138** — Issue #492 / PR #493, bpy.ops.mesh.hide. Vertex, edge, and face modes expose the native unselected behavior. Hidden and selection state are checked; geometry is not changed.
- **MESH-139** — Issue #494 / PR #495, bpy.ops.mesh.reveal. The select flag is explicit and a hidden set is required. The operation restores visibility/selection state only.
- **MESH-140** — Issue #496 / PR #497, bpy.ops.mesh.faces_select_linked_flat. Face IDs and finite sharpness are validated; selection changes only and the native sharpness range is preserved.
- **MESH-141** — Issue #498 / PR #499, bpy.ops.mesh.loop_multi_select(ring=True). The supported contract is one visible edge seed plus active BMesh history, with the ring flag fixed to true. It is intentionally narrower than the Blender operator name.
- **MESH-142** — Issue #500 / PR #501, bpy.ops.mesh.symmetry_snap. Vertex IDs, one of six directions, finite threshold and factor, and use_center are validated. Coordinates and selection may change; topology does not.
- **MESH-143** — Issue #502 / PR #503, bpy.ops.mesh.flip_quad_tessellation. Only selected quad faces are accepted. Native winding changes are checked while counts and coordinates remain stable; UV/material behavior follows the native loop-order result and is verified rather than rewritten.
- **MESH-144** — Issue #504 / PR #505, bpy.ops.mesh.fill. Exactly one connected closed edge cycle with no existing face is required. Native faces/loops are added; multi-loop, hidden, existing-face, and invalid boundaries are no-write cases.
- **MESH-145** — Issue #506 / PR #507, bpy.ops.mesh.delete(type='ONLY_FACE'). Face IDs are explicit. Selected faces and their loops are deleted while vertices and edges are retained when Blender permits; hidden, modifier, custom-normal, and shape-key cases are guarded.
- **MESH-146** — Issue #508 / PR #509, bpy.ops.mesh.sort_elements. Exactly one domain (VERT, EDGE, or FACE) and one supported native type (REVERSE, RANDOMIZE, SELECTED, or MATERIAL) are accepted. View-dependent sorting is not part of this leaf. Coordinate/topology counts remain stable while index ordering changes as expected.
- **MESH-147** — Issue #510 / PR #511, bpy.ops.mesh.edges_select_sharp. Edge IDs and finite sharpness are required. Native selection propagation is checked; geometry is not edited.
- **MESH-148** — Issue #512 / PR #513, bpy.ops.mesh.delete(type='EDGE'). Edge IDs are explicit. Selected edges and incident faces/loops may be removed while vertices and unrelated edges remain. Identity-stable UV/material checks protect surviving elements.
- **MESH-149** — Issue #514 / PR #515, bpy.ops.mesh.delete(type='VERT'). Vertex IDs are explicit. Blender removes incident edges/faces/loops and compacts indices; remaining coordinates, UVs, and materials are checked by identity keys rather than raw indices.
- **MESH-150** — Issue #516 / PR #517, bpy.ops.mesh.delete(type='EDGE_FACE'). Input is face IDs only; selected faces cause their boundary edges and incident faces to be removed according to the native operator. The cube oracle is 8V/12E/6F/24L to 8V/8E/1F/4L. This is explicitly not ONLY_FACE and not EDGE.
- **MESH-151** — Issue #518 / PR #519, bpy.ops.mesh.dissolve_limited. Face IDs, angle in [0, 180] degrees, boundary flag, and NORMAL/MATERIAL/SEAM/SHARP/UV delimit values are validated. It is a direct native leaf and is intentionally distinct from the older BMesh limited-dissolve implementation. UV/material/hidden and no-write guards are part of the acceptance.

## MESH-141 refusal and de-duplication paths

The original edgering_select proposal was not accepted as a headless contract: Blender 4.3.2 returned PASS_THROUGH or failed polling, including a VIEW_3D override attempt, so no false success is claimed.

Two alternatives were also rejected during the scope correction:

1. select_linked_pick overlaps the existing MESH-257/UI-17 selection path.
2. loop_multi_select(ring=False) overlaps the existing MESH-95 loop-selection path.

MESH-141 therefore uses only the reproducible native loop_multi_select(ring=True) edge-ring path and records the narrower contract above.

## Existing shared dispatch overlap

The shared server/modules/mesh-select-nonmanifold/native_nonmanifold.py already owns native selectors such as loose vertices/edges/faces, interior selection, faces-by-sides, and similar-region selection (including the existing selector families around non-manifold and similar selection). These are not duplicated by DOC-02.

Other existing coverage includes the shortest-path and nth-selection cards, linked/loop region selection, face make-planar, degenerate dissolve, and the native dissolve-edge/face cards. A future card must grep both module paths and tests before proposing another native wrapper.

## Context-driven and UI-only blockers

- select_by_attribute has no useful RNA parameter contract for a standalone headless leaf; it depends on the active attribute/context. It remains a context-driven candidate for a coordinated route, not a new isolated native card.
- Poly Build and other modal construction operators are UI/tool-state driven. Without a real interactive context and a stable receipt, a headless adapter cannot honestly claim parity. They remain UI-only blockers.
- These blockers are documented instead of being bypassed with custom geometry code or by pretending a cancelled/passthrough poll is success.

## CORE handoff checklist

Before wiring any of these leaves into shared dispatch or menus, the CORE owner should:

1. Map the leaf endpoint and its exact parameter/default/error contract; do not infer it from the operator name.
2. Add feature flags and stale/revision fences consistent with the existing route conventions.
3. Define selection/history copy semantics and the no-write behavior for stale, hidden, unsupported, and empty selections.
4. Add undo/redo and .blend save/reopen evidence for the route, including native failure cleanup.
5. Add menu labels, command routing, and browser tests only in the coordinated CORE change.
6. Run the native Blender oracle, route tests, Vite build, and real wide/compact browser checks; distinguish leaf evidence from full-chain acceptance.
7. Preserve the collaborator-owned MESH-117–122/CORE work and resolve conflicts through the shared handoff, not by overwriting src/App.vue, server/index.mjs, server/worker.py, or menu wiring.

## Evidence, ownership, and limitations

Each card keeps its detailed task documentation and fixtures under its own docs/tasks and test/modules paths. DOC-02 is a handoff index, not a replacement for those fixtures. The card merges do not assert Blender 5.3.1 pixel parity, production WebSocket availability, or a performance budget. No performance testing was added because the current project priority is functional/visual integration.

- Full Dot-ID on this document: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
- No production or shared CORE files changed by DOC-02.
