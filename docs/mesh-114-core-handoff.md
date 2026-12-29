# MESH-114 Core Handoff

## Scope

S0 isolates Blender 4.3.2 native mesh decimation. This branch does not change production UI, API, worker state, or existing mesh/mod adapters.

- Main base: f9a5e095732bafd1f613195e79f2fea20b432676
- Branch: work/mesh-114-native-decimate
- Leaf: server/modules/mesh-114/native_decimate.py
- Runner: test/modules/mesh-114/native-decimate.test.mjs

## Native contract proven

The probe creates a disposable independent Mesh copy of an ico sphere, selects the complete visible Face domain, and calls only bpy.ops.mesh.decimate with ratio 0.5, use_vertex_group false, invert_vertex_group false, and use_symmetry false.

The source is never passed to the mutating operator. The digest reads vertex coordinates, edge and face topology, UV data, material indices, mesh attributes, selection, hidden state, and finite coordinates.

## Verified result

Blender 4.3.2 factory startup probe:

- valid: 42 vertices / 120 edges / 80 faces -> 22 / 60 / 40
- operator poll: true
- operator result: FINISHED
- operator invoked: true
- source digest unchanged: true
- budget: within limit
- empty selection: leaf-guarded, operator invoked false, zeroWrite true
- partial selection: leaf-guarded, operator invoked false, zeroWrite true

## Reproduction

BLENDER_BIN=blender node --test test/modules/mesh-114/native-decimate.test.mjs
python3 -m py_compile server/modules/mesh-114/native_decimate.py
node --check test/modules/mesh-114/native-decimate.test.mjs
git diff --check

The runner asserts the native result, topology counts, guard behavior, source isolation, and budget.

## S0 limitations

This is an isolated feasibility probe, not production integration. The fixture does not exercise every future rejection class (for example non-manifold input, custom corner normals, shape keys, modifiers, animation, mirrors, linked/override data, stale IDs, cancellation, or undo/redo). Those cases remain required before any CORE/UI/API integration is proposed.
