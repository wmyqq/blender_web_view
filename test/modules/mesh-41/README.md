# MESH-41 Native Spin

Native Blender 4.3.2 `bpy.ops.mesh.spin` in isolated edit mode, with
`dupli=False`, `use_auto_merge=False`, `use_normal_flip` as explicitly
requested. One complete directional open wire (2–16 vertices) only;
all vertices or all edges selected. Requires a single radial halfplane,
nonzero radius and strictly monotonic axial position or radial distance.
Local XYZ axis and local center are transformed to world using the object's
positive uniform scale and rotation. Signed degrees in [-315,315], 1–16
steps and 1–90 degrees per step; positive clockwise viewed from positive axis.
No existing UV, modifiers, shape keys, custom normals, hidden elements,
mirror editing or shared/library mesh. New surface needs separate UV unwrap.

POST /api/edit op `spin_wire` object/revision data
`{mode:'v'|'e',ids,axis:'X'|'Y'|'Z',center:[x,y,z],angle,steps,flipNormals}`.
Receipt `spinWire` echos all parameters and actual `ringVertices`
(original vertex ID ordering per ring), sorted `ringEdges` per ring,
`faces` and `selected` (only final ring in current domain).
Original coordinates, attributes, native directional ring topology and
winding, metadata, role and single-object scope are checked before save.

Independent Native Blender CLI macro oracle compares reopened archive exact
positions, attributes, topology, selection and roles. Only derived native
vertex normal vectors are compared using Euclidean tolerance ≤2e-6, not
a rounding bucket. Three successful cases incl transformed local X and
16×16 maximum, malformed input and conservative geometry refusals, and
byte-exact three-step undo. UI checks actual native receipts and tampering.

```sh
npm run build
BLENDER_BIN=/usr/bin/blender node --test --test-concurrency=1 test/modules/mesh-41/*.test.mjs
```
