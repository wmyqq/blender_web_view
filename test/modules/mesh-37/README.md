# MESH-37 · Split Non-Planar Faces

F3 / Face / context menu: 拆分非平面 (Split Non-Planar Faces).
Native `bpy.ops.mesh.vert_connect_nonplanar` determines the actual partition
for selected adjacent or independent faces, including concave non-planar
N-gons; no fixed four-vertex shape or isolated-component/AABB restriction.
One face is enough. Angle 0–180 degrees (native RNA range), bounded by the
ordinary edit and supported attribute budgets. No JS-generated cuts or
preview. A valid selection plus angle is eligible; the native result may be
a no-op, in which case the worker rejects without changing history or bytes.
Unsupported shared/linked/hidden/custom-normal/animated or modified meshes,
invalid or inconsistent/non-manifold topology, and unsupported attributes
remain blocked. No arbitrary geometry or attribute-preservation claim.

Transient native integer source markers witness a vertex bijection and
source-face product groups independent of rounded or coincident positions.
Each original edge's endpoint/mark/oriented source-face adjacency is preserved.
Each source's children have its exact directed boundary and a connected pairwise
internal-edge partition; unselected source faces must remain unchanged.
Original face material/smooth flags and each source face/corner's UV/custom
attributes follow the mapped children exactly. Source markers are stripped,
native attributes/roles checked/restored, and unchanged topology cannot save.
The browser validates native `vertexSources`, `edgeSources`, `sourceProducts`
and selected/new-edge receipt against the old and new topology, without guessing
the angle decision or a diagonal.

`npm run build && BLENDER_BIN=/usr/bin/blender node --test test/modules/mesh-37/*.test.mjs`

Targeted tests exercise the original independent quads (warped+planar+unselected),
a shared-edge neighbor that must remain unchanged, a single concave pentagon,
and native no-op (179°); HTTP results are compared to independent native Blender
oracle archives after reopening and checked for byte-identical undo.
Fast tests validate adjacent multi-selected topology, native lineage/receipt
tamper and the real extracted App state machine/modal and stale/blur guards.

## Targeted Blender 5.3.1 compatibility evidence

This module uses the shared MESH27 attribute proof. It requires that card's exact-version native shared UV selector compatibility guard; there is no second production exception or broad allowlist here. On Blender 5.3.1 native splitting with an existing UV map and absent selectors can create the three typed all-false shared selection attributes. The shared guard accepts only those exact native fields when empty; the original mapped-value and copy checks remain unchanged. No pre-existing authored field is deleted, cleared or overwritten to get past the check.

New independent native archive witnesses cover authored pin data, original UV coordinates, each original seam and sharp marker, material indices/smooth flags, exact point/corner attributes, active roles and native schema. Two additional wholly unaffected source face selections (the selected planar face and unselected disconnected bent face) retain their authored shared flags through the native split. Selecting UVs on the split source face is different: 5.3.1 does not duplicate all its selection values into both output triangles, and a source partial selector group can lose existing true bits. Both requests are rejected atomically by existing strict attribute correspondence; archive bytes/revision stay unchanged. Tests select the version-specific witnesses from actual native source and reopen downloaded files independently. The 4.3.2 path remains entirely under its previous guard. This is targeted Linux 5.3.1 verification, not whole-application or Windows/Chrome compatibility.

The generalized source-marker/partition implementation was locally verified on Blender 4.3.2; the earlier exact 5.3.1-specific guard is retained, not newly runtime-tested by this expansion.

### Explicit zero material-index layer

The new single concave-pentagon fixture exposed Blender 4.3.2 Edit Mode
conversion removing the optional FACE/INT material_index layer when the
source explicitly stored only zeros. The native polygons still use material
index zero. Only this observed all-default case is restored by name and exact
type/size before the unchanged full mapped-attribute comparison. Nonzero
loss, another missing attribute, or differing native material values fail
closed; no existing layer or value is overwritten. The independent oracle
checks actual zero native material semantics and then preserves the source
schema for archive comparison.

真实 Chrome 四面拆分、属性保持、下载重开和撤销见 [browser-generalized-evidence](browser-generalized-evidence/README.md)。
