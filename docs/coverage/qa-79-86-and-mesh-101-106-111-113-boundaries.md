# DOC-06 · QA-79–QA-87 lifecycle and native-boundary handoff

- **Issue:** [#700](https://github.com/wmyqq/blender_web_view/issues/700)
- **Baseline:** `main=77eb3c9b4a0a896bb115ca089cfb87f1de4db1bf`
- **Type:** documentation-only. This handoff adds no production adapter, CORE wiring, README text, route, menu or worker change.
- **Dot-ID:** `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`

This note extends the detailed lifecycle record in [QA-48–QA-54 coverage](./qa-48-54-skin-lifecycle-handoff.md) and the native leaf records in [MESH-128–151 coverage](./mesh-128-151-native-coverage-handoff.md) and [MESH-152–159 coverage](./mesh-152-159-native-coverage-handoff.md). It records what was actually verified after QA-78, what is blocked by existing safety contracts, and what remains only an isolated Blender probe.

## QA-79–QA-87 lifecycle evidence

All eight cards are test-only. Each used Blender 4.3.2, an adapter chain plus a direct native oracle, `.blend` middle/final save-reopen, source-byte preservation, invalid/duplicate/stale zero-write checks, and no shared CORE edits. The cards are intentionally separate so each native operation has one measurable contract.

| Card | Chain and evidence | Issue / PR / merged main |
| --- | --- | --- |
| [QA-79](../qa-79-skin-edge-ring-clear-chain.md) · [tests](../../test/modules/qa-79/) | Skin Add → MESH-141 Edge Ring (`loop_multi_select(ring=true)`) → Clear on a 4×4 grid; `25/40/16/64`, Skin `25→25→0`; adapter ring `v10/e13/f4`; native edge/face side effects reported independently because headless contexts differ. | [#684](https://github.com/wmyqq/blender_web_view/issues/684) / [#685](https://github.com/wmyqq/blender_web_view/pull/685) / `88975f4cf118fde00247d5048bf0eb71ecddee51` |
| [QA-80](../qa-80-skin-dissolve-faces-clear-chain.md) · [tests](../../test/modules/qa-80/) | Skin Add → MESH-119 Dissolve Faces on two adjacent triangles; `4/5/2/6→4/4/1/4`, Skin `4→4→0`; UV/color rejection is an explicit MESH-119 boundary, not a missing claim. | [#686](https://github.com/wmyqq/blender_web_view/issues/686) / [#687](https://github.com/wmyqq/blender_web_view/pull/687) / `f05e61b6a03c6de18ea2e9e95b99c0a47651e917` |
| [QA-81](../qa-81-skin-dissolve-edges-clear-chain.md) · [tests](../../test/modules/qa-81/) | Skin Add → MESH-118 Dissolve Edges on one interior edge; `4/5/2/6→4/4/1/4`, Skin `4→4→0`; UV/color rejection is documented from the leaf contract. | [#688](https://github.com/wmyqq/blender_web_view/issues/688) / [#689](https://github.com/wmyqq/blender_web_view/pull/689) / `37ae6975bc247944d8d8d05b9e18fd23cc092ffb` |
| [QA-82](../qa-82-skin-make-edge-face-clear-chain.md) · [tests](../../test/modules/qa-82/) | Skin Add → MESH-117 Make Edge/Face from a four-edge loose cycle; `4/4/0/0→4/4/1/4`, Skin `4→4→0`; collaborator production files remain untouched. | [#690](https://github.com/wmyqq/blender_web_view/issues/690) / [#691](https://github.com/wmyqq/blender_web_view/pull/691) / `e19e24c305f66f35ff21bce830ff2b970d81211a` |
| [QA-83](../qa-83-skin-flip-normals-clear-chain.md) · [tests](../../test/modules/qa-83/) | Skin Add → MESH-107 Flip Normals on face 0; counts remain `8/12/6/24`, only the selected directed winding reverses, Skin `8→8→0`. | [#692](https://github.com/wmyqq/blender_web_view/issues/692) / [#693](https://github.com/wmyqq/blender_web_view/pull/693) / `93d36b357e7db744e46be57cbe52742207229655` |
| [QA-84](../qa-84-skin-edge-rotate-clear-chain.md) · [tests](../../test/modules/qa-84/) | Skin Add → MESH-108 Edge Rotate on a non-seam interior edge; counts remain `8/12/6/24`, selected edge changes from seed 0 to native result 11 and local connectivity changes, Skin `8→8→0`. | [#694](https://github.com/wmyqq/blender_web_view/issues/694) / [#695](https://github.com/wmyqq/blender_web_view/pull/695) / `1a9add5a5d93f7452f05af7d110433482a1d45b7` |
| [QA-85](../qa-85-skin-seam-clear-chain.md) · [tests](../../test/modules/qa-85/) | Skin Add → MESH-109 UV Seam mark on edge 0; existing edge 1 seam is preserved, edge 0 is added, counts remain `8/12/6/24`, Skin `8→8→0`. | [#696](https://github.com/wmyqq/blender_web_view/issues/696) / [#697](https://github.com/wmyqq/blender_web_view/pull/697) / `4e61981bf74c23c4cb16df0f1db8adcccffcaca2` |
| [QA-86](../qa-86-skin-sharp-clear-chain.md) · [tests](../../test/modules/qa-86/) | Skin Add → MESH-110 Sharp mark on edge 0; existing edge 1 sharp flag is preserved, edge 0 is added, counts remain `8/12/6/24`, Skin `8→8→0`. | [#698](https://github.com/wmyqq/blender_web_view/issues/698) / [#699](https://github.com/wmyqq/blender_web_view/pull/699) / `bcd29b20ef1f496b9ecbd90c1893191947bd44b7` |
| [QA-87](../qa-87-skin-screw-clear-chain.md) · [tests](../../test/modules/qa-87/) | Skin Add → actual MESH-101 Screw (`steps=3`, `turns=1`, Z axis) on a complete 2V/1E profile; `2/1/0/0→8/10/3/12`, unique coordinates, Skin `2→8→0`. | [#702](https://github.com/wmyqq/blender_web_view/issues/702) / [#705](https://github.com/wmyqq/blender_web_view/pull/705) / `77eb3c9b4a0a896bb115ca089cfb87f1de4db1bf` |

Every row above is a merged leaf/test result, not browser or CORE integration. The detailed acceptance files remain the source of truth for exact fixture setup and output fields.

## Boundary matrix for tempting next cards

### MESH-101 Screw lifecycle (now covered by QA-87)

- Source: [`server/modules/mesh-101/screw.py`](../../server/modules/mesh-101/screw.py).
- The actual MESH-101 leaf is **Screw**, not Average Normals. It requires a complete visible edge selection, no UV/color/shape-key data, finite center/axis, and bounded `steps`/`turns`; it calls native `bpy.ops.mesh.screw`.
- A Blender 4.3.2 probe on a two-vertex/one-edge profile (`steps=3`, `turns=1`, center `[0,0,0]`, Z axis) produced `2V/1E/0F/0L → 8V/10E/3F/12L` with unique coordinates and preserved Skin data. QA-87 records the full Add → Screw → Clear lifecycle, source/reopen and no-write evidence.
- The earlier DOC-06 text incorrectly attributed custom-normal conflicts to MESH-101. Those conflicts belong to MESH-102 below.

### MESH-102 Average Normals versus Skin guards

- Source: [`server/modules/mesh-102/native_average_normals.py`](../../server/modules/mesh-102/native_average_normals.py).
- Its validation rejects an existing custom-normal payload and shape keys; a successful native Average Normals operation creates `mesh.has_custom_normals=True` while keeping topology counts stable.
- MESH-158 Skin Add and MESH-159 Skin Clear both reject `mesh.has_custom_normals` and `mesh.shape_keys`.
- Therefore neither composition is safe: **Skin Add → Average Normals → Skin Clear** fails at Clear after custom normals are created, while **Average Normals → Skin Add** fails at Add. This is a contract conflict, not a reason to bypass the guards.
- A future card would need an explicitly owned custom-normal cleanup/restore contract and an identity oracle before attempting a lifecycle test. Do not fake a successful clear by mutating the guard or deleting normals in the fixture.

### MESH-103 / MESH-105 Shape operations versus Skin guards

- Sources: [`server/modules/mesh-103/blend_shape.py`](../../server/modules/mesh-103/blend_shape.py) and [`server/modules/mesh-105/propagate_shapes.py`](../../server/modules/mesh-105/propagate_shapes.py).
- Both require existing non-Basis shape keys and reject active modifiers/custom normals. MESH-158 and MESH-159 reject `mesh.shape_keys` by contract.
- A Skin Add → shape operation → Skin Clear chain is consequently blocked at Clear, and a shape-key-first chain is blocked at Skin Add. The safe next step is a separately owned shape-key/Skin compatibility contract, not a test that weakens either guard.

### MESH-106 Fill Grid simple-boundary probe

- Source: [`server/modules/mesh-106/native_fill_grid.py`](../../server/modules/mesh-106/native_fill_grid.py).
- The adapter requires a closed selection of visible boundary edges where each selected edge has exactly one linked face, then insists the native result adds controlled topology.
- A Blender 4.3.2 probe on a simple single-quad boundary with spans 1, 2 and 3 returned the adapter's controlled `ValueError` (`原生 Fill Grid 未生成受控拓扑`) without a topology write. The Skin layer could still be cleared afterward, so the observable result is a **fixture-specific no-op boundary**, not proof that Fill Grid can never work.
- A future card must construct a genuinely supported multi-boundary/ring fixture, prove a nonzero native topology delta, and keep the existing no-write path. Do not promote this simple-quad no-op to a feature claim.

### MESH-111–MESH-113 standalone native probes

These are useful Blender evidence but are not currently importable production adapters or browser capabilities:

- [`server/modules/mesh-111/native_extrude_manifold.py`](../../server/modules/mesh-111/native_extrude_manifold.py), [handoff](../mesh-111-core-handoff.md): a factory-startup S0 probe with an internal `main()` that runs `bpy.ops.mesh.extrude_manifold`; no public `apply_*` adapter, HTTP route or UI wiring. Its handoff records geometry/source/empty-selection evidence and explicitly says not to claim production integration.
- [`server/modules/mesh-112/native_extrude_repeat.py`](../../server/modules/mesh-112/native_extrude_repeat.py), [handoff](../mesh-112-core-handoff.md): an isolated S0 `extrude_repeat` probe; empty-selection and cancellation paths are guard-level no-ops, not interactive cancellation support, and no production API/UI is connected.
- [`server/modules/mesh-113/native_extrude_edges.py`](../../server/modules/mesh-113/native_extrude_edges.py), [handoff](../mesh-113-core-handoff.md): an isolated `extrude_edges_move` probe; it proves `8V/12E/6F→10V/15E/7F`, source isolation and empty-selection guard evidence only. It explicitly requires a future selection/direction/cancel/undo contract before CORE接线.

These probes should not receive a Skin lifecycle card that pretends an `apply_*` interface exists. A future implementation card must first define and implement the leaf adapter contract, then add an independent native/browser acceptance card.

## Existing evidence and safe follow-up

- MESH-114's [headless no-op matrix](../mesh-114-core-handoff.md) is the authoritative reminder that `FINISHED` can still mean no geometry/flag write in factory-startup headless context.
- The older lifecycle handoff [QA-48–QA-54](./qa-48-54-skin-lifecycle-handoff.md) records earlier destructive/UV/selection chains and their no-op boundaries.
- [MESH-152–159 coverage](./mesh-152-159-native-coverage-handoff.md) records custom-normal, sculpt/context and collaborator overlap guards.
- Safe future work must remain leaf/test/docs-only until a real gap is proven: rerun a fresh-main Issue/PR/branch scan, attach the full Dot-ID, establish a deterministic Blender 4.3.2 oracle, test `.blend` reopen/source bytes/no-write behavior, and coordinate any shared CORE/UI ownership before touching production files.

## Checks

This file is the only intended change in DOC-06. The branch must pass `git diff --check` and a relative-link/path checker for every repository link above. No performance claim is made.
