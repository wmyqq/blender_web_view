# MESH-106 · Native Fill Grid adapter

- Owner: Dot `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- This is **Blender's native `bpy.ops.mesh.fill_grid`**, not the existing BMesh `grid_fill` operation (MESH-25).
- Leaf scope only. Do not modify `src/App.vue`, shared menu wiring, or another Dot's branch.

## Contract

1. Accept one visible, editable mesh and exactly one native Fill Grid boundary selection.
2. Run the native operator on a disposable copy first; never approximate with a custom quad generator.
3. Reject stale/hidden/shared/linked/modifier/shape-key/custom-normal inputs, non-boundary selections, non-finite geometry, and over-budget output with zero writes.
4. Read back the native result and require bounded triangles/quads, unchanged source vertices and attributes outside the generated region, and a valid selection receipt.
5. Expose preview and explicit commit helpers in a card-scoped leaf module; public menu/App.vue wiring is a separate CORE handoff.

## Acceptance evidence

- Blender 4.3.2 native positive, malformed, stale, and zero-write tests.
- HTTP preview/commit parity, exact undo/redo, and portable `.blend` save/reopen.
- `py_compile`, Node tests, and a clear distinction from MESH-25 Grid Fill.

## Coordination

Before implementation, re-fetch main and check for a new MESH-106 branch, PR, or card. If one appears, stop this card and coordinate instead of overwriting it.
