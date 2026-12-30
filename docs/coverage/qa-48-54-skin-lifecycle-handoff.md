# QA-48–QA-54 · Skin CustomData lifecycle coverage handoff

> This is a test-only coverage handoff. It does not add production dispatch or shared CORE wiring. The root [README](../../README.md) stays concise; this file is the detailed record.

## Baseline and common contract

- Baseline after QA-54: `main=1dec58a3a0f6616f076f01089438b6453c5c2cd2`.
- Blender target: 4.3.2 headless/native.
- Every chain starts with MESH-158 `customdata_skin_add` on explicit vertices `[0,1,2]`, producing one Skin CustomData layer with eight rows on the cube fixture.
- Skin rows are compared by vertex-coordinate identity, not mutable vertex index. Each comparison includes radius, `use_root`, and `use_loose`; all rows must remain finite.
- Fixtures carry two named UV layers, two material slots, a seam, visible/unhidden elements, and an unrelated triangle object. Source `.blend` bytes are asserted unchanged for source-only actions. Chain and direct-native oracle outputs are saved and reopened.
- Invalid/duplicate IDs are checked for zero in-memory and source writes. Each card also passed Node 1/1, Python compile, Node syntax check, App.vue NUL/transcript-marker sanity, Vite 1092-module build (existing chunk-size warning only), and `git diff --check`.

## Chain matrix

| Card | Chain and parameters | Native result | Skin identity | Attribute/scene evidence |
|---|---|---|---|---|
| [QA-48](../qa-48-skin-add-delete-edge-face-chain.md) · [tests](../../test/modules/qa-48/) | MESH-158 Add → MESH-150 Delete `EDGE_FACE`, face `[0]` | `8/12/6/24 → 8/8/1/4`; boundary edges/faces removed | rows `8 → 8`; coordinate-key radius/root/loose stable | UV/material/seam/coords/hidden/selection/unrelated stable; source/oracle/reopen/stale pass |
| [QA-49](../qa-49-skin-add-delete-edges-chain.md) · [tests](../../test/modules/qa-49/) | MESH-158 Add → MESH-148 Delete `EDGE`, edge `[0]` | `8/12/6/24 → 8/11/4/16`; faces `[0,4]` and 8 loops removed | rows `8 → 8`; coordinate-key state stable | UV/material/surviving seam/coords/hidden/selection/unrelated stable; source/oracle/reopen/stale pass |
| [QA-50](../qa-50-skin-add-delete-faces-chain.md) · [tests](../../test/modules/qa-50/) | MESH-158 Add → MESH-145 Delete `ONLY_FACE`, face `[0]` | `8/12/6/24 → 8/12/5/20`; 4 loops removed, V/E unchanged | rows `8 → 8`; coordinate-key state stable | UV/material/seam/coords/hidden/selection/unrelated stable; source/oracle/reopen/stale pass |
| [QA-51](../qa-51-skin-add-subdivide-edge-ring-chain.md) · [tests](../../test/modules/qa-51/) | MESH-158 Add → MESH-156 Subdivide Edge Ring, seed edge `[0]`, one PATH/SMOOTH cut | `8/12/6/24 → 12/20/10/40` | rows `8 → 12`; old coordinate-key rows retain values, four new rows finite | UV/material layer identity, hidden/selection/old coordinates/unrelated stable; source/oracle/reopen/stale pass |
| [QA-52](../qa-52-skin-add-flip-quad-chain.md) · [tests](../../test/modules/qa-52/) | MESH-158 Add → MESH-143 Flip Quad, face `[0]` | counts remain `8/12/6/24`; face-0 winding changes | rows `8 → 8`; Skin state stable | UV/material/seam/coords/hidden/selection/unrelated stable by face-corner identity; source/oracle/reopen/stale pass |
| [QA-53](../qa-53-skin-add-sort-elements-chain.md) · [tests](../../test/modules/qa-53/) | MESH-158 Add → MESH-146 Sort Elements, VERT ids `[0,1,2]`, `REVERSE` | counts remain `8/12/6/24`; selected vertex coordinate order reverses | rows `8 → 8`; index order changes, coordinate-key state stable | UV/material/seam/topology/coords/hidden/selection/unrelated stable; source/oracle/reopen/stale pass |
| [QA-54](../qa-54-skin-add-mirror-uv-chain.md) · [tests](../../test/modules/qa-54/) | MESH-158 Add → MESH-155 Faces Mirror UV, faces `[0,2]`, POSITIVE, precision 4 | counts remain `8/12/6/24` | rows `8 → 8`; Skin state stable | Blender 4.3.2 returns a legal native no-op for this isolated cube even with asymmetric selected-face UVs and both directions. UV validity, layer identity, material/seam/coords/hidden/selection/unrelated, oracle parity and no-write are asserted; no UV delta is claimed. |

## What is covered now

- Destructive topology paths that remove faces/edges (`EDGE_FACE`, `EDGE`, `ONLY_FACE`) preserve Skin rows when vertex identity survives.
- Topology creation through edge-ring subdivision creates valid rows for new vertices while retaining old coordinate-key values.
- Loop-order changes (Flip Quad) and index reordering (Sort Elements) do not misassign Skin data.
- UV-facing integration has a recorded native-no-op boundary (Faces Mirror UV) instead of a fabricated visual change.
- Every card keeps the operation leaf-only. No MESH-158/MESH-14x–15x adapter or shared CORE file was changed.

## Explicit gaps and no-op boundaries

These are not missing claims:

- **MESH-158 → MESH-142 Symmetry Snap**: a Blender 4.3.2 cube probe across all six directions with the standard threshold/factor produced a legal native no-op (`already symmetrical`). It should not receive a fake “changed coordinates” QA card without a deliberately asymmetric fixture and a new, non-duplicative contract.
- **MESH-158 → MESH-151 Limited Dissolve**: the standard cube/face-0, angle-180/NORMAL probe completed without a topology delta. Do not report a dissolve change from that fixture; a future card needs a genuinely non-planar or multi-face fixture and a distinct acceptance question.
- Selection-only combinations such as Skin Add → Select Sharp/Select Flat/Hide/Reveal are lower-value unless they test a specific selection-history or hidden-state contract not already covered by existing QA. Avoid producing cards solely to increase the number.
- Export cards IO-01/IO-02 and UI/CORE wiring remain collaborator-owned/open; this handoff does not claim export coverage.
- The existing native coverage handoffs remain authoritative for leaf contracts: [MESH-128–151](mesh-128-151-native-coverage-handoff.md) and [MESH-152–159](mesh-152-159-native-coverage-handoff.md).

## Next-card guidance

Only create another Skin lifecycle card when it answers a new question with a measurable native result: a topology/attribute identity transition, an export/reopen contract, or a fixture that turns a documented no-op into a real operation without duplicating an existing card. Keep the card test-only unless a separate production gap is proven, and attach the full Dot-ID to the Issue, commit, PR and handoff.

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
