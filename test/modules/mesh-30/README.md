# MESH-30 · Native Checker Deselect

In Edit Mode, select a single connected open chain of 2–256 vertices, edges, or faces. The last directly picked element must still be selected; after bulk selection, toggle the desired starting element off and back on with Shift+click. F3 → **间隔取消选择 / Checker Deselect** or the corresponding **Select** menu item.

- **Deselected** (`skip`) and **Selected** (`nth`): integers 1–64, both default to 1.
- **Offset**: integer −128–128, default 0. With 7 vertices and an active endpoint, offset 0 retains indices 1, 3, 5 in the fixture; offset 1 retains 0, 2, 4, 6 and the active element.
- Deliberately excludes closed loops, branched/disconnected selections, non-manifold face edges, ambiguous edge rings, hidden elements and no-active bulk picks. Blender determines the interval on the supported input, not the frontend.
- Uses `bpy.ops.mesh.select_nth` on a temporary scene/object/mesh copy, with explicit active BMesh selection history. It changes only the browser selection. No geometry, original object selection, saved project revision, archive file, or undo journal is written.

## Validation

```sh
npm run build
BLENDER_BIN=/usr/bin/blender node --test test/modules/mesh-30/*.test.mjs
```

The HTTP test builds an authored Blender file and compares 18 point/edge/face requests against an independent direct Blender operator run. It verifies invalid/refused requests, same-origin authorization, unchanged storage bytes/journal, unchanged source file and unchanged state. The Vue tests exercise exact App action, read-only request, interval parameters, invalid replies, ABA stale responses, body changes and original active pick behavior.
