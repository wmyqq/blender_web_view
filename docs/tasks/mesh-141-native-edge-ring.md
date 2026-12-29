# MESH-141 · Native Edge Ring Select (scope corrected)

- Issue: [#498](https://github.com/wmyqq/blender_web_view/issues/498)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.loop_multi_select(ring=True)`.
- Scope: isolated leaf under `server/modules/mesh-141/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Scope correction evidence

`bpy.ops.mesh.edgering_select` is an event/modal operator: Blender4.3.2
headless `poll` is false and invocation returns `PASS_THROUGH`, including with a
VIEW_3D area override. `select_linked_pick` overlaps MESH-257/UI-17 and the
existing `src/linked-select.mjs`. `loop_multi_select(ring=False)` overlaps the
MESH-95 LOOP contract. Therefore this leaf exposes only the headless-safe native
ring path `loop_multi_select(ring=True)`.

## Contract

```json
{"ids":[6]}
```

`ids` is exactly one visible edge seed. The adapter clears scratch selection,
adds that edge to active BMesh selection history, calls native `ring=True`, and
copies only the resulting vertex/edge/face selection state back. Geometry,
topology, and hidden flags are never copied.

Malformed, duplicate/multi-seed, stale, hidden, modifier, custom-normal,
shape-key, and oversized requests are rejected without source writes.

## Evidence target

Native Blender4.3.2 ring seeds 6/7, deterministic selection readback, invalid/
hidden/modifier guards, source geometry/topology preservation, `.blend`
save/reopen, `py_compile`, `node --check`, and Vite/App sanity.
