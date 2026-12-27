# MESH-95 CORE handoff

- Adapter: `server/modules/mesh-95/select_linked_loop.py`
- Entry point: `apply_select_linked_loop(ob, data, editable=..., selectable=..., limit=...)`
- Payload: `{mode: 'v'|'e'|'f', operation: 'LINKED'|'LOOP', ids: number[]}`.
- `LINKED` uses Blender `bpy.ops.mesh.select_linked(delimit=set())`, so material/UV seam/sharp delimiters are not silently mixed in.
- `LOOP` is limited to one edge seed, all-quad meshes, and a native BMesh opposite-edge walk suitable for headless execution.
- The adapter mutates only selection flags after the native result is read back. It does not change geometry, attributes, modifiers, or public API/menu wiring.
- Unsupported hidden seeds, stale/duplicate/out-of-range IDs, shape keys, custom normals, active modifiers, non-quad/ambiguous loops and over-budget meshes fail before source mutation.
