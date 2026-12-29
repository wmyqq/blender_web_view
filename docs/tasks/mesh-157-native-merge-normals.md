# MESH-157 Native Merge Normals

- Issue: #532
- Owner Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: isolated Blender 4.3.2 `bpy.ops.mesh.merge_normals` leaf adapter.

## Native contract

Blender 4.3.2 RNA exposes no user parameters for this operator (`merge_normals` has only `rna_type`). The adapter accepts exactly `mode` (`v` or `f`) and a non-empty list of explicit vertex or face IDs, establishes that selection in Edit Mode, then invokes only the native operator. Empty, stale, hidden, non-finite, shared, modified, shape-key, or already-custom-normal sources fail before writing. A vertex selection must touch a face.

The postcondition requires custom normals to exist while topology, coordinates, UV layer names/active layer/values, material slots/indices, and hidden states remain identity-stable. No replacement geometry is built.

## De-duplication

Fresh main `f79635774f09f895b854253e34e7467d18192a4b` had no `merge_normals` module, Issue, open PR, or branch. MESH-102 is the different parameterized `average_normals` operator. Collaborator MESH-120–123 cover separate material, vertex random, smooth normals, and set normals from faces; this leaf does not modify those cards or shared CORE/App/server dispatch.

## Evidence

`test/modules/mesh-157/native_fixture.py` creates a cube with two UV layers and two materials, runs face and vertex adapter paths against independent native oracles, saves/reopens both outputs, and verifies invalid/hidden inputs are no-write. The Node test is one test with two native cases; repository checks also run `py_compile`, `node --check`, Vite build, App source sanity, and `git diff --check`.
