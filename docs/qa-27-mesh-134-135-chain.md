# QA-27 · MESH-134 Select Next (headless no-op) → MESH-135 Select Previous

- Issue: [#577](https://github.com/wmyqq/blender_web_view/issues/577)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: test-only capability evidence; no production adapter or shared CORE changes.

## Headless boundary

The portable Blender 4.3.2 fixture contains a 3×3 grid with two UV layers,
material slots, a seam, and an unrelated triangle object.

1. MESH-134 receives explicit vertex IDs `[0,1,4]`. In headless Blender there is
   no preceding pair history, so native Select Next legally reports a pair-history
   no-op and returns `[0,1,4]` with all topology/attributes unchanged. This card
   **does not claim complete Select Next support**.
2. MESH-135 receives the same IDs and returns `[0,1]` under its deterministic
   active-seed contract.

An independent native oracle confirms the no-op prerequisite and the Previous
handoff after save/reopen. Source `.blend` bytes, UV/material/seam/hidden state,
geometry, and unrelated object remain unchanged. Invalid and duplicate Next or
Previous IDs are rejected before writing with frozen-state assertions.

## Evidence

- Counts remain `16/24/9/36`; selection handoff `[0,1,4]` (legal Next no-op)
  → `[0,1]` (Previous).
- The no-op boundary is explicitly documented; no full Next support is implied.
