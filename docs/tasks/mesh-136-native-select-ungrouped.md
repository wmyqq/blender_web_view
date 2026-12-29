# MESH-136 · Native Select Ungrouped

- Issue: [#488](https://github.com/wmyqq/blender_web_view/issues/488)
- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Native source: Blender 4.3.2 `bpy.ops.mesh.select_ungrouped`.
- Scope: isolated leaf under `server/modules/mesh-136/`; no shared worker, HTTP route, menu, or `App.vue` wiring.

## Contract

The adapter accepts one visible/selectable local mesh object and exactly:

```json
{"mode":"v","ids":[],"extend":false}
```

Blender4.3.2's native poll requires vertex selection mode and at least one
vertex group, so `mode` is deliberately restricted to `v`; edge/face requests
and objects with no groups are rejected before any write. `ids` is a unique
visible vertex selection and may be empty; `extend` is a strict boolean and
retains Blender's native extend semantics. The scratch object copies group
memberships and weights so native ungrouped detection is not emulated.

Malformed, duplicate, stale, hidden, wrong-domain, no-group, or invalid-weight
requests are rejected without source writes. Active modifiers, custom normals,
shape keys, and oversized meshes are also rejected. Native output is checked
for topology and hidden-element invariants before only vertex selection is
copied back.

## Evidence target

Native Blender4.3.2 grouped/ungrouped vertex selection with extend false/true,
empty and seeded selections, deterministic repeat, hidden/wrong-mode/no-group/
modifier guards, source-byte preservation, `.blend` save/reopen,
`py_compile`, `node --check`, and Vite/App sanity.
