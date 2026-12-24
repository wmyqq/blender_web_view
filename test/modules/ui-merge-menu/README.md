# UI workflow: native M Merge menu
Reference: the installed Blender 4.3.2 and 5.3.1 Python UI/keymap files:
- `scripts/startup/bl_ui/space_view3d.py`: `VIEW3D_MT_edit_mesh_merge` draws `mesh.merge` enum, separator, then `mesh.remove_doubles` (By Distance).
- `scripts/presets/keyconfig/keymap_data/blender_default.py`: Mesh keymap binds plain M PRESS to that menu.
This card adapts the browser UI, not the native geometry algorithms. Supported vertex-only actions use existing preview and archive write operations:
| UI | Confirmed operation |
|---|---|
| At First / At Last | `merge_target` with exact existing click order |
| At Center / At Cursor | `merge_target` |
| By Distance | `weld_distance`, local units and existing bound |
| Collapse | visible disabled; not equivalent to At Center |
No added support for edge/face modes or Blender asset menus. The pointer menu itself writes nothing; choosing a supported row starts existing read-only preview; the existing Apply button alone writes. Escape, outside click/focus, blur, resize, stale source context and competing modal cancel. F3 and sidebar direct By Distance retain existing preview/confirm flow. No native implementation changes.
Tests run actual App setup declarations via CORE12, real latestQueue, fake transport to examine exact payload and compiled Vue component with a custom renderer; they are UI tests, not native Blender execution.
