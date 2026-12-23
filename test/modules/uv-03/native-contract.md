# UV-03 native creation

Run from the workspace root with Blender 4.3.2:

```sh
blender --factory-startup -b -t 1 --python-exit-code 1 --python test/modules/uv-03/test_uv_create.py
```

The witness loads the existing UV-01 read helper without changing it.

- `uv_create_block(obj,limit,*,uv_metadata)` describes native eligibility; a face mesh with no UV maps is eligible. The explicit form is `create_uv_layer(obj,{name,method,sourceMap},limit,*,uv_metadata)`, returning `{uvMap,method,sourceMap}`. `sourceMap` is null for EMPTY and exactly the current original active map name for COPY_ACTIVE. Older names with boundary whitespace are not normalized.
- Requests are limited to 8 native maps, finite COPY coordinates, and exact creation names ≤63 UTF-8 bytes. JavaScript-compatible boundary whitespace (including BOM), C0/C1, unpaired Unicode surrogates and reserved flag prefixes are rejected. All three prospective derived flag names and the primary name must be unoccupied, including collisions with non-UV mesh attributes.
- Native allocation is checked first on a disposable Mesh ID copy, then on the original. EMPTY uses `do_init=False`; COPY_ACTIVE uses `do_init=True` only with a verified original active source, so it never falls back to Blender's automatic first-map projection. Only the new map is explicitly made active, no existing render/clone markers, UV coordinate values, selection flags or pins are changed. The new map must have absent native private flags.
- Native removal can delete preexisting companions for the name being removed. If source allocation unexpectedly fails a postcondition, existing companion attributes are temporarily protected from removal and restored by name, then old active/render/clone markers and the exact attribute schema are checked. The witness injects both a scratch allocator failure and a real-source wrong-name allocation, sets unexpected flags, and confirms no original/alias changes. The worker must not save and should reload the previous archive if an exceptional transaction fails.


The generic active mesh attribute (Blender's Attributes list) is separate from the active UV map. In Blender 4.3.2 a newly allocated FLOAT2 attribute can shift the old active attribute's list index. Creation and rollback preserve the previous generic attribute by its exact name (or no selection when it was None), rather than by index. The native regression verifies existing CORNER Boolean focus, active/default/render color state, independence from UV active selection, and the same behavior on a separate Mesh ID sharing UV storage.


Collection restrictions use Blender's native view-layer selectability, not just the object's direct hide-select flag. The test rejects direct and nested restrictions without changing the source schema, coordinates, or role markers, and accepts an object with a separate unrestricted collection path.
