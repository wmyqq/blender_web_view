# Blender Link 模块与文档索引

> 该索引集中列出代码叶模块、测试目录、覆盖交接和任务文档。根目录 README 只放大模块入口；叶模块的行为细节以代码、测试和专项文档为准。

## 当前基线

- 主线基线：`49cd8a`（DOC-13 已合并；DOC-14 重复审计与停止条件见下）。
- 最新 QA：[QA-87 Skin Add → Screw → Clear](qa-87-skin-screw-clear-chain.md)。
- 最新交接：[QA-79–86 与 MESH-101–113 边界](coverage/qa-79-86-and-mesh-101-106-111-113-boundaries.md)。
- 历史扫描：[DOC-10 post-DOC-09 无安全叶卡交接](coverage/doc-10-post-doc09-scan-handoff.md)。
- 历史扫描：[DOC-11 post-DOC-10 无安全叶卡交接](coverage/doc-11-post-doc10-scan-handoff.md)。
- 历史扫描：[DOC-12 post-DOC-11 深扫无安全叶卡交接](coverage/doc-12-post-doc11-deep-scan-handoff.md)。
- 上一份扫描：[DOC-13 post-DOC-12 深扫无安全叶卡交接](coverage/doc-13-post-doc12-deep-scan-handoff.md)。
- 最新扫描：[DOC-14 重复审计与停止条件](coverage/doc-14-post-doc13-repeated-audit-stop-condition.md)。
- 生产接线边界：不要直接修改 `src/App.vue`、`server/index.mjs`、`server/worker.py` 或菜单接线；先按 [Dot 开发与推送规则](dot-development-push-rules.md) 协调。

## 覆盖、交接与任务文档

- [mesh-128-151-native-coverage-handoff.md](coverage/mesh-128-151-native-coverage-handoff.md)
- [mesh-152-159-native-coverage-handoff.md](coverage/mesh-152-159-native-coverage-handoff.md)

### 原生叶任务（MESH-128–159）

- [mesh-106-fill-grid.md](tasks/mesh-106-fill-grid.md)
- [mesh-107-native-flip-normals.md](tasks/mesh-107-native-flip-normals.md)
- [mesh-108-native-edge-rotate.md](tasks/mesh-108-native-edge-rotate.md)
- [mesh-109-native-seam.md](tasks/mesh-109-native-seam.md)
- [mesh-110-native-sharp.md](tasks/mesh-110-native-sharp.md)
- [mesh-128-native-merge-by-distance.md](tasks/mesh-128-native-merge-by-distance.md)
- [mesh-129-native-select-more.md](tasks/mesh-129-native-select-more.md)
- [mesh-130-native-select-less.md](tasks/mesh-130-native-select-less.md)
- [mesh-131-native-select-random.md](tasks/mesh-131-native-select-random.md)
- [mesh-132-native-select-axis.md](tasks/mesh-132-native-select-axis.md)
- [mesh-133-native-select-mirror.md](tasks/mesh-133-native-select-mirror.md)
- [mesh-134-native-select-next.md](tasks/mesh-134-native-select-next.md)
- [mesh-135-native-select-previous.md](tasks/mesh-135-native-select-previous.md)
- [mesh-136-native-select-ungrouped.md](tasks/mesh-136-native-select-ungrouped.md)
- [mesh-137-native-select-all.md](tasks/mesh-137-native-select-all.md)
- [mesh-138-native-hide.md](tasks/mesh-138-native-hide.md)
- [mesh-139-native-reveal.md](tasks/mesh-139-native-reveal.md)
- [mesh-140-native-select-flat.md](tasks/mesh-140-native-select-flat.md)
- [mesh-141-native-edge-ring.md](tasks/mesh-141-native-edge-ring.md)
- [mesh-142-native-symmetry-snap.md](tasks/mesh-142-native-symmetry-snap.md)
- [mesh-143-native-flip-quad.md](tasks/mesh-143-native-flip-quad.md)
- [mesh-144-native-fill.md](tasks/mesh-144-native-fill.md)
- [mesh-145-native-delete-faces.md](tasks/mesh-145-native-delete-faces.md)
- [mesh-146-native-sort-elements.md](tasks/mesh-146-native-sort-elements.md)
- [mesh-147-native-select-sharp.md](tasks/mesh-147-native-select-sharp.md)
- [mesh-148-native-delete-edges.md](tasks/mesh-148-native-delete-edges.md)
- [mesh-149-native-delete-vertices.md](tasks/mesh-149-native-delete-vertices.md)
- [mesh-150-native-delete-edge-face.md](tasks/mesh-150-native-delete-edge-face.md)
- [mesh-151-native-limited-dissolve.md](tasks/mesh-151-native-limited-dissolve.md)
- [mesh-152-native-decimate.md](tasks/mesh-152-native-decimate.md)
- [mesh-153-native-uvs-reverse.md](tasks/mesh-153-native-uvs-reverse.md)
- [mesh-154-native-uvs-rotate.md](tasks/mesh-154-native-uvs-rotate.md)
- [mesh-155-native-faces-mirror-uv.md](tasks/mesh-155-native-faces-mirror-uv.md)
- [mesh-156-native-subdivide-edgering.md](tasks/mesh-156-native-subdivide-edgering.md)
- [mesh-157-native-merge-normals.md](tasks/mesh-157-native-merge-normals.md)
- [mesh-158-native-skin-customdata.md](tasks/mesh-158-native-skin-customdata.md)
- [mesh-159-native-skin-customdata-clear.md](tasks/mesh-159-native-skin-customdata-clear.md)
- [qa-05-edge-menu-fixtures.md](tasks/qa-05-edge-menu-fixtures.md)

### QA 链与专项验收

- [qa-09-mesh-141-156-chain.md](qa-09-mesh-141-156-chain.md)
- [qa-10-mesh-138-139-chain.md](qa-10-mesh-138-139-chain.md)
- [qa-11-mesh-142-143-chain.md](qa-11-mesh-142-143-chain.md)
- [qa-12-mesh-144-145-chain.md](qa-12-mesh-144-145-chain.md)
- [qa-13-mesh-147-148-chain.md](qa-13-mesh-147-148-chain.md)
- [qa-14-mesh-153-154-chain.md](qa-14-mesh-153-154-chain.md)
- [qa-15-mesh-158-159-chain.md](qa-15-mesh-158-159-chain.md)
- [qa-16-mesh-155-154-chain.md](qa-16-mesh-155-154-chain.md)
- [qa-17-mesh-146-149-chain.md](qa-17-mesh-146-149-chain.md)
- [qa-18-mesh-150-143-chain.md](qa-18-mesh-150-143-chain.md)
- [qa-19-mesh-152-153-chain.md](qa-19-mesh-152-153-chain.md)
- [qa-20-mesh-137-138-chain.md](qa-20-mesh-137-138-chain.md)
- [qa-21-mesh-131-132-chain.md](qa-21-mesh-131-132-chain.md)
- [qa-22-mesh-129-130-chain.md](qa-22-mesh-129-130-chain.md)
- [qa-23-mesh-151-157-chain.md](qa-23-mesh-151-157-chain.md)
- [qa-24-mesh-140-151-chain.md](qa-24-mesh-140-151-chain.md)
- [qa-25-mesh-128-129-chain.md](qa-25-mesh-128-129-chain.md)
- [qa-26-mesh-133-136-chain.md](qa-26-mesh-133-136-chain.md)
- [qa-27-mesh-134-135-chain.md](qa-27-mesh-134-135-chain.md)
- [qa-28-mesh-147-145-chain.md](qa-28-mesh-147-145-chain.md)
- [qa-29-mesh-145-149-chain.md](qa-29-mesh-145-149-chain.md)
- [qa-30-mesh-144-150-chain.md](qa-30-mesh-144-150-chain.md)
- [qa-31-mesh-151-145-chain.md](qa-31-mesh-151-145-chain.md)
- [qa-32-mesh-149-157-chain.md](qa-32-mesh-149-157-chain.md)
- [qa-33-mesh-158-157-chain.md](qa-33-mesh-158-157-chain.md)
- [qa-34-mesh-158-149-chain.md](qa-34-mesh-158-149-chain.md)
- [qa-35-mesh-152-154-chain.md](qa-35-mesh-152-154-chain.md)
- [qa-36-mesh-154-157-chain.md](qa-36-mesh-154-157-chain.md)
- [qa-37-mesh-152-157-chain.md](qa-37-mesh-152-157-chain.md)
- [qa-38-mesh-152-158-chain.md](qa-38-mesh-152-158-chain.md)
- [qa-39-mesh-158-154-chain.md](qa-39-mesh-158-154-chain.md)
- [qa-40-mesh-153-157-chain.md](qa-40-mesh-153-157-chain.md)
- [qa-41-mesh-153-158-chain.md](qa-41-mesh-153-158-chain.md)
- [qa-42-mesh-154-158-chain.md](qa-42-mesh-154-158-chain.md)
- [qa-43-mesh-159-157-chain.md](qa-43-mesh-159-157-chain.md)
- [qa-44-mesh-159-154-chain.md](qa-44-mesh-159-154-chain.md)
- [qa-45-mesh-159-153-chain.md](qa-45-mesh-159-153-chain.md)
- [qa-46-mesh-158-152-chain.md](qa-46-mesh-158-152-chain.md)
- [qa-47-mesh-159-152-chain.md](qa-47-mesh-159-152-chain.md)
- [qa-48-skin-add-delete-edge-face-chain.md](qa-48-skin-add-delete-edge-face-chain.md)

## 服务器模块

### Mesh / 几何叶模块

- **mesh-07**：[limited_dissolve.py](../server/modules/mesh-07/limited_dissolve.py)
- **mesh-08**：[dissolve_vertices.py](../server/modules/mesh-08/dissolve_vertices.py)
- **mesh-09**：[connect_vertex_path.py](../server/modules/mesh-09/connect_vertex_path.py)
- **mesh-10**：[limited_dissolve_preview.py](../server/modules/mesh-10/limited_dissolve_preview.py)
- **mesh-101**：[README.md](../server/modules/mesh-101/README.md), [screw.py](../server/modules/mesh-101/screw.py)
- **mesh-102**：[native_average_normals.py](../server/modules/mesh-102/native_average_normals.py)
- **mesh-103**：[blend_shape.py](../server/modules/mesh-103/blend_shape.py)
- **mesh-105**：[propagate_shapes.py](../server/modules/mesh-105/propagate_shapes.py)
- **mesh-106**：[README.md](../server/modules/mesh-106/README.md), [native_fill_grid.py](../server/modules/mesh-106/native_fill_grid.py)
- **mesh-107**：[native_flip_normals.py](../server/modules/mesh-107/native_flip_normals.py)
- **mesh-108**：[native_edge_rotate.py](../server/modules/mesh-108/native_edge_rotate.py)
- **mesh-109**：[native_seam.py](../server/modules/mesh-109/native_seam.py)
- **mesh-11**：[symmetrize.py](../server/modules/mesh-11/symmetrize.py)
- **mesh-110**：[native_sharp.py](../server/modules/mesh-110/native_sharp.py)
- **mesh-111**：[native_extrude_manifold.py](../server/modules/mesh-111/native_extrude_manifold.py)
- **mesh-112**：[native_extrude_repeat.py](../server/modules/mesh-112/native_extrude_repeat.py)
- **mesh-113**：[native_extrude_edges.py](../server/modules/mesh-113/native_extrude_edges.py)
- **mesh-114**：[headless_native_noop.py](../server/modules/mesh-114/headless_native_noop.py)
- **mesh-115**：[native_split.py](../server/modules/mesh-115/native_split.py)
- **mesh-117**：[native_edge_face.py](../server/modules/mesh-117/native_edge_face.py)
- **mesh-118**：[native_dissolve_edges.py](../server/modules/mesh-118/native_dissolve_edges.py)
- **mesh-119**：[native_dissolve_faces.py](../server/modules/mesh-119/native_dissolve_faces.py)
- **mesh-12**：[rotate_edge.py](../server/modules/mesh-12/rotate_edge.py)
- **mesh-128**：[native_merge_by_distance.py](../server/modules/mesh-128/native_merge_by_distance.py)
- **mesh-129**：[native_select_more.py](../server/modules/mesh-129/native_select_more.py)
- **mesh-13**：[poke_faces.py](../server/modules/mesh-13/poke_faces.py)
- **mesh-130**：[native_select_less.py](../server/modules/mesh-130/native_select_less.py)
- **mesh-131**：[native_select_random.py](../server/modules/mesh-131/native_select_random.py)
- **mesh-132**：[native_select_axis.py](../server/modules/mesh-132/native_select_axis.py)
- **mesh-133**：[native_select_mirror.py](../server/modules/mesh-133/native_select_mirror.py)
- **mesh-134**：[native_select_next.py](../server/modules/mesh-134/native_select_next.py)
- **mesh-135**：[native_select_previous.py](../server/modules/mesh-135/native_select_previous.py)
- **mesh-136**：[native_select_ungrouped.py](../server/modules/mesh-136/native_select_ungrouped.py)
- **mesh-137**：[native_select_all.py](../server/modules/mesh-137/native_select_all.py)
- **mesh-138**：[native_hide.py](../server/modules/mesh-138/native_hide.py)
- **mesh-139**：[native_reveal.py](../server/modules/mesh-139/native_reveal.py)
- **mesh-14**：[smooth_vertices.py](../server/modules/mesh-14/smooth_vertices.py)
- **mesh-140**：[native_select_flat.py](../server/modules/mesh-140/native_select_flat.py)
- **mesh-141**：[native_edge_ring.py](../server/modules/mesh-141/native_edge_ring.py)
- **mesh-142**：[native_symmetry_snap.py](../server/modules/mesh-142/native_symmetry_snap.py)
- **mesh-143**：[native_flip_quad.py](../server/modules/mesh-143/native_flip_quad.py)
- **mesh-144**：[native_fill.py](../server/modules/mesh-144/native_fill.py)
- **mesh-145**：[native_delete_faces.py](../server/modules/mesh-145/native_delete_faces.py)
- **mesh-146**：[native_sort_elements.py](../server/modules/mesh-146/native_sort_elements.py)
- **mesh-147**：[native_select_sharp.py](../server/modules/mesh-147/native_select_sharp.py)
- **mesh-148**：[native_delete_edges.py](../server/modules/mesh-148/native_delete_edges.py)
- **mesh-149**：[native_delete_vertices.py](../server/modules/mesh-149/native_delete_vertices.py)
- **mesh-15**：[edge_crease.py](../server/modules/mesh-15/edge_crease.py)
- **mesh-150**：[native_delete_edge_face.py](../server/modules/mesh-150/native_delete_edge_face.py)
- **mesh-151**：[native_limited_dissolve.py](../server/modules/mesh-151/native_limited_dissolve.py)
- **mesh-152**：[native_decimate.py](../server/modules/mesh-152/native_decimate.py)
- **mesh-153**：[native_uvs_reverse.py](../server/modules/mesh-153/native_uvs_reverse.py)
- **mesh-154**：[native_uvs_rotate.py](../server/modules/mesh-154/native_uvs_rotate.py)
- **mesh-155**：[native_faces_mirror_uv.py](../server/modules/mesh-155/native_faces_mirror_uv.py)
- **mesh-156**：[native_subdivide_edgering.py](../server/modules/mesh-156/native_subdivide_edgering.py)
- **mesh-157**：[native_merge_normals.py](../server/modules/mesh-157/native_merge_normals.py)
- **mesh-158**：[native_skin_customdata.py](../server/modules/mesh-158/native_skin_customdata.py)
- **mesh-159**：[native_skin_customdata_clear.py](../server/modules/mesh-159/native_skin_customdata_clear.py)
- **mesh-16**：[face_shading.py](../server/modules/mesh-16/face_shading.py)
- **mesh-17**：[edge_sharp.py](../server/modules/mesh-17/edge_sharp.py)
- **mesh-18**：[edge_seam.py](../server/modules/mesh-18/edge_seam.py)
- **mesh-19**：[bevel_weight.py](../server/modules/mesh-19/bevel_weight.py)
- **mesh-20**：[vertex_groups.py](../server/modules/mesh-20/vertex_groups.py)
- **mesh-21**：[knife_segment.py](../server/modules/mesh-21/knife_segment.py)
- **mesh-22**：[knife_path.py](../server/modules/mesh-22/knife_path.py)
- **mesh-23**：[proportional_move.py](../server/modules/mesh-23/proportional_move.py)
- **mesh-24**：[folded_knife_path.py](../server/modules/mesh-24/folded_knife_path.py)
- **mesh-25**：[grid_fill.py](../server/modules/mesh-25/grid_fill.py), [grid_fill_geometry.py](../server/modules/mesh-25/grid_fill_geometry.py)
- **mesh-26**：[vertex_bevel.py](../server/modules/mesh-26/vertex_bevel.py)
- **mesh-27**：[individual_extrude.py](../server/modules/mesh-27/individual_extrude.py)
- **mesh-28**：[individual_inset.py](../server/modules/mesh-28/individual_inset.py)
- **mesh-29**：[shortest_path.py](../server/modules/mesh-29/shortest_path.py)
- **mesh-30**：[checker_deselect.py](../server/modules/mesh-30/checker_deselect.py)
- **mesh-31**：[shrink_fatten.py](../server/modules/mesh-31/shrink_fatten.py)
- **mesh-32**：[native_bisect.py](../server/modules/mesh-32/native_bisect.py)
- **mesh-33**：[to_sphere.py](../server/modules/mesh-33/to_sphere.py)
- **mesh-35**：[extrude_normals.py](../server/modules/mesh-35/extrude_normals.py)
- **mesh-36**：[planarize_faces.py](../server/modules/mesh-36/planarize_faces.py)
- **mesh-37**：[split_nonplanar.py](../server/modules/mesh-37/split_nonplanar.py)
- **mesh-38**：[delete_loose.py](../server/modules/mesh-38/delete_loose.py)
- **mesh-39**：[degenerate_dissolve.py](../server/modules/mesh-39/degenerate_dissolve.py)
- **mesh-40**：[solidify_faces.py](../server/modules/mesh-40/solidify_faces.py)
- **mesh-41**：[spin_wire.py](../server/modules/mesh-41/spin_wire.py)
- **mesh-42**：[native_outset.py](../server/modules/mesh-42/native_outset.py)
- **mesh-43**：[native_collapse.py](../server/modules/mesh-43/native_collapse.py), [preview-proof.mjs](../server/modules/mesh-43/preview-proof.mjs)
- **mesh-44**：[native_delete_loop.py](../server/modules/mesh-44/native_delete_loop.py), [preview-proof.mjs](../server/modules/mesh-44/preview-proof.mjs)
- **mesh-45**：[native_subdivide_wire.py](../server/modules/mesh-45/native_subdivide_wire.py), [preview-proof.mjs](../server/modules/mesh-45/preview-proof.mjs)
- **mesh-46**：[native_extrude_vertex.py](../server/modules/mesh-46/native_extrude_vertex.py), [preview-proof.mjs](../server/modules/mesh-46/preview-proof.mjs)
- **mesh-47**：[native_subdivide_mesh.py](../server/modules/mesh-47/native_subdivide_mesh.py), [preview-proof.mjs](../server/modules/mesh-47/preview-proof.mjs)
- **mesh-48**：[native_tris_to_quads.py](../server/modules/mesh-48/native_tris_to_quads.py), [preview-proof.mjs](../server/modules/mesh-48/preview-proof.mjs)
- **mesh-49**：[native_bridge_edge_loops.py](../server/modules/mesh-49/native_bridge_edge_loops.py), [preview-proof.mjs](../server/modules/mesh-49/preview-proof.mjs), [semantic_bridge.py](../server/modules/mesh-49/semantic_bridge.py)
- **mesh-53**：[README.md](../server/modules/mesh-53/README.md), [normals_inside.py](../server/modules/mesh-53/normals_inside.py)
- **mesh-82**：[vertex_crease.py](../server/modules/mesh-82/vertex_crease.py)
- **mesh-83**：[connect_vertex_pairs.py](../server/modules/mesh-83/connect_vertex_pairs.py)
- **mesh-84**：[beautify_faces.py](../server/modules/mesh-84/beautify_faces.py)
- **mesh-85**：[README.md](../server/modules/mesh-85/README.md), [native_edge_slide.py](../server/modules/mesh-85/native_edge_slide.py)
- **mesh-86**：[unsubdivide.py](../server/modules/mesh-86/unsubdivide.py)
- **mesh-87**：[sharpness_by_angle.py](../server/modules/mesh-87/sharpness_by_angle.py)
- **mesh-88**：[README.md](../server/modules/mesh-88/README.md), [native_offset_edge_loops.py](../server/modules/mesh-88/native_offset_edge_loops.py)
- **mesh-89**：[fill_holes.py](../server/modules/mesh-89/fill_holes.py)
- **mesh-90**：[README.md](../server/modules/mesh-90/README.md), [native_fill_holes.py](../server/modules/mesh-90/native_fill_holes.py)
- **mesh-91**：[intersect_faces.py](../server/modules/mesh-91/intersect_faces.py)
- **mesh-92**：[README.md](../server/modules/mesh-92/README.md), [native_convex_hull.py](../server/modules/mesh-92/native_convex_hull.py)
- **mesh-93**：[smooth_laplacian.py](../server/modules/mesh-93/smooth_laplacian.py)
- **mesh-94**：[native_freestyle_edge.py](../server/modules/mesh-94/native_freestyle_edge.py)
- **mesh-95**：[intersect_boolean.py](../server/modules/mesh-95/intersect_boolean.py), [select_linked_loop.py](../server/modules/mesh-95/select_linked_loop.py)
- **mesh-96**：[README.md](../server/modules/mesh-96/README.md), [native_edge_collapse.py](../server/modules/mesh-96/native_edge_collapse.py)
- **mesh-97**：[wireframe.py](../server/modules/mesh-97/wireframe.py)
- **mesh-98**：[README.md](../server/modules/mesh-98/README.md), [native_freestyle_face.py](../server/modules/mesh-98/native_freestyle_face.py)
- **mesh-99**：[edge_split.py](../server/modules/mesh-99/edge_split.py)
- **mesh-select-nonmanifold**：[native_nonmanifold.py](../server/modules/mesh-select-nonmanifold/native_nonmanifold.py)
- **mesh-snap-cursor**：[edit_cursor_snap.py](../server/modules/mesh-snap-cursor/edit_cursor_snap.py)

### UV

- **uv-01**：[uv_read.py](../server/modules/uv-01/uv_read.py)
- **uv-02**：[uv_unwrap.py](../server/modules/uv-02/uv_unwrap.py)
- **uv-03**：[uv_create.py](../server/modules/uv-03/uv_create.py)
- **uv-04**：[uv_activate.py](../server/modules/uv-04/uv_activate.py)
- **uv-05**：[uv_pack.py](../server/modules/uv-05/uv_pack.py)
- **uv-06**：[uv_average.py](../server/modules/uv-06/uv_average.py)
- **uv-07**：[uv_rename.py](../server/modules/uv-07/uv_rename.py)
- **uv-08**：[uv_pin.py](../server/modules/uv-08/uv_pin.py)
- **uv-09**：[uv_reset.py](../server/modules/uv-09/uv_reset.py)
- **uv-11**：[smart_project.py](../server/modules/uv-11/smart_project.py)
- **uv-12**：[native_projections.py](../server/modules/uv-12/native_projections.py)
- **uv-13**：[lightmap_pack.py](../server/modules/uv-13/lightmap_pack.py)
- **uv-14**：[follow_active_quads.py](../server/modules/uv-14/follow_active_quads.py)
- **uv-15**：[project_from_view.py](../server/modules/uv-15/project_from_view.py)
- **uv-16**：[uv_transform.py](../server/modules/uv-16/uv_transform.py)

### 材质

- **mat-01**：[material_slots.py](../server/modules/mat-01/material_slots.py)
- **mat-02**：[material_slot_activate.py](../server/modules/mat-02/material_slot_activate.py)
- **mat-03**：[material_slot_assign.py](../server/modules/mat-03/material_slot_assign.py)
- **mat-05**：[material_display.py](../server/modules/mat-05/material_display.py)
- **mat-06**：[material_slot_create.py](../server/modules/mat-06/material_slot_create.py)
- **mat-07**：[material_slot_color.py](../server/modules/mat-07/material_slot_color.py)
- **mat-08**：[material_slot_faces.py](../server/modules/mat-08/material_slot_faces.py)
- **mat-09**：[material_slot_attach.py](../server/modules/mat-09/material_slot_attach.py)
- **mat-10**：[material_slot_remove.py](../server/modules/mat-10/material_slot_remove.py)
- **mat-11**：[material_slot_rename.py](../server/modules/mat-11/material_slot_rename.py)
- **mat-12**：[context_color_budget.py](../server/modules/mat-12/context_color_budget.py)
- **mat-13**：[evaluated_material_display.py](../server/modules/mat-13/evaluated_material_display.py)
- **mat-14**：[material_slot_move.py](../server/modules/mat-14/material_slot_move.py)
- **mat-15**：[material_slot_link_mode.py](../server/modules/mat-15/material_slot_link_mode.py)
- **mat-16**：[material_slot_empty_add.py](../server/modules/mat-16/material_slot_empty_add.py)
- **mat-17**：[material_slot_bind.py](../server/modules/mat-17/material_slot_bind.py)
- **mat-18**：[material_slot_create_bind.py](../server/modules/mat-18/material_slot_create_bind.py)
- **mat-20**：[material_textures.py](../server/modules/mat-20/material_textures.py)
- **mat-21**：[base_color_texture.py](../server/modules/mat-21/base_color_texture.py)
- **mat-21-core**：[texture-staging.mjs](../server/modules/mat-21-core/texture-staging.mjs)

### 修改器

- **mod-01**：[mirror_clipping.py](../server/modules/mod-01/mirror_clipping.py)
- **mod-02**：[boolean_operands.py](../server/modules/mod-02/boolean_operands.py)
- **mod-04**：[solidify.py](../server/modules/mod-04/solidify.py)
- **mod-05**：[bevel.py](../server/modules/mod-05/bevel.py)
- **mod-06**：[array_modifier.py](../server/modules/mod-06/array_modifier.py)
- **mod-07**：[subdivision.py](../server/modules/mod-07/subdivision.py)
- **mod-08**：[triangulate.py](../server/modules/mod-08/triangulate.py)
- **mod-09**：[ordered_preview.py](../server/modules/mod-09/ordered_preview.py)
- **mod-10**：[weld_modifier.py](../server/modules/mod-10/weld_modifier.py)
- **mod-11**：[edge_split.py](../server/modules/mod-11/edge_split.py)
- **mod-12**：[planar_decimate.py](../server/modules/mod-12/planar_decimate.py)
- **mod-13**：[bevel_limit.py](../server/modules/mod-13/bevel_limit.py)
- **mod-14**：[bevel_scope.py](../server/modules/mod-14/bevel_scope.py)
- **mod-15**：[bevel_profile.py](../server/modules/mod-15/bevel_profile.py)
- **mod-16**：[reorder_stack.py](../server/modules/mod-16/reorder_stack.py)
- **mod-17**：[bevel_vgroup.py](../server/modules/mod-17/bevel_vgroup.py)
- **mod_03**：[mirror_stack.py](../server/modules/mod_03/mirror_stack.py)

### 物理

- **phy-01**：[rigid_bodies.py](../server/modules/phy-01/rigid_bodies.py)
- **phy-02**：[rigid_body_constraints.py](../server/modules/phy-02/rigid_body_constraints.py)
- **phy-03**：[blender_evaluator.py](../server/modules/phy-03/blender_evaluator.py), [frame_batch.py](../server/modules/phy-03/frame_batch.py)

### 参考图

- **ref-01**：[native_reference_image.py](../server/modules/ref-01/native_reference_image.py)
- **ref-02**：[native_reference_viewport.py](../server/modules/ref-02/native_reference_viewport.py)
- **ref-03**：[native_reference_management.py](../server/modules/ref-03/native_reference_management.py)

### 导入导出

- **io-01**：[native-gltf-export.mjs](../server/modules/io-01/native-gltf-export.mjs), [native_gltf_export.py](../server/modules/io-01/native_gltf_export.py)
- **io-02**：[native-mesh-format-export.mjs](../server/modules/io-02/native-mesh-format-export.mjs), [native_mesh_format_export.py](../server/modules/io-02/native_mesh_format_export.py)

### 形态键

- **key-01**：[shape_keys.py](../server/modules/key-01/shape_keys.py)
- **key-02**：[shape_parameters.py](../server/modules/key-02/shape_parameters.py)
- **key-03**：[shape_vertices.py](../server/modules/key-03/shape_vertices.py)

### 同步

- **sync-01**：[command-state.mjs](../server/modules/sync-01/command-state.mjs)
- **sync-02**：[checkpoint-store.mjs](../server/modules/sync-02/checkpoint-store.mjs)

### 核心辅助

- **core-07**：[import_diagnostics.py](../server/modules/core-07/import_diagnostics.py)
- **core-09**：[rpc-frame.mjs](../server/modules/core-09/rpc-frame.mjs), [worker_reply.py](../server/modules/core-09/worker_reply.py)
- **core-11**：[mesh_write_diagnostic.py](../server/modules/core-11/mesh_write_diagnostic.py)
- **core-object-delete**：[material-preserve-proof.mjs](../server/modules/core-object-delete/material-preserve-proof.mjs), [material_preserve.py](../server/modules/core-object-delete/material_preserve.py), [object_delete.py](../server/modules/core-object-delete/object_delete.py)

### 界面测量

- **ui-31**：[edge-bevel-weight-redo.mjs](../server/modules/ui-31/edge-bevel-weight-redo.mjs), [edge-crease-redo.mjs](../server/modules/ui-31/edge-crease-redo.mjs), [last-operation.mjs](../server/modules/ui-31/last-operation.mjs)
- **ui-edge-measure**：[native_edge_angle.py](../server/modules/ui-edge-measure/native_edge_angle.py), [native_edge_measure.py](../server/modules/ui-edge-measure/native_edge_measure.py), [native_element_indices.py](../server/modules/ui-edge-measure/native_element_indices.py), [native_face_angle.py](../server/modules/ui-edge-measure/native_face_angle.py), [native_face_area.py](../server/modules/ui-edge-measure/native_face_area.py)

## 测试模块

测试入口由 `npm test` / `scripts/run-node-tests.mjs` 发现；QA 目录的原生 fixture 需要 Blender 4.3.2。

### Mesh / 几何叶模块

- **mesh-01**：[目录](../test/modules/mesh-01)（[native-parity.test.mjs](../test/modules/mesh-01/native-parity.test.mjs), [native_primitives.py](../test/modules/mesh-01/native_primitives.py), [verify_saved.py](../test/modules/mesh-01/verify_saved.py)）
- **mesh-02**：[目录](../test/modules/mesh-02)（[native-mode-switch.py](../test/modules/mesh-02/native-mode-switch.py), [selection-domains.test.mjs](../test/modules/mesh-02/selection-domains.test.mjs)）
- **mesh-03**：[目录](../test/modules/mesh-03)（[axis-cycle.test.mjs](../test/modules/mesh-03/axis-cycle.test.mjs), [native-transform.py](../test/modules/mesh-03/native-transform.py), [native-transform.test.mjs](../test/modules/mesh-03/native-transform.test.mjs)）
- **mesh-05**：[目录](../test/modules/mesh-05)（[region-boundary.test.mjs](../test/modules/mesh-05/region-boundary.test.mjs)）
- **mesh-06**：[目录](../test/modules/mesh-06)（[loop-region.test.mjs](../test/modules/mesh-06/loop-region.test.mjs), [native-432-ties.json](../test/modules/mesh-06/native-432-ties.json), [native-432.json](../test/modules/mesh-06/native-432.json), [native-probe.py](../test/modules/mesh-06/native-probe.py), [native-tie-probe.py](../test/modules/mesh-06/native-tie-probe.py)）
- **mesh-07**：[目录](../test/modules/mesh-07)（[native-limited.py](../test/modules/mesh-07/native-limited.py)）
- **mesh-08**：[目录](../test/modules/mesh-08)（[native-dissolve-vertices.py](../test/modules/mesh-08/native-dissolve-vertices.py)）
- **mesh-09**：[目录](../test/modules/mesh-09)（[native-connect-vertex-path.py](../test/modules/mesh-09/native-connect-vertex-path.py), [path-fixture.py](../test/modules/mesh-09/path-fixture.py)）
- **mesh-101**：[目录](../test/modules/mesh-101)（[native_fixture.py](../test/modules/mesh-101/native_fixture.py), [screw.test.mjs](../test/modules/mesh-101/screw.test.mjs)）
- **mesh-102**：[目录](../test/modules/mesh-102)（[average-normals.test.mjs](../test/modules/mesh-102/average-normals.test.mjs), [native_fixture.py](../test/modules/mesh-102/native_fixture.py)）
- **mesh-103**：[目录](../test/modules/mesh-103)（[blend-shape.test.mjs](../test/modules/mesh-103/blend-shape.test.mjs), [native_fixture.py](../test/modules/mesh-103/native_fixture.py)）
- **mesh-105**：[目录](../test/modules/mesh-105)（[native_fixture.py](../test/modules/mesh-105/native_fixture.py), [propagate-shapes.test.mjs](../test/modules/mesh-105/propagate-shapes.test.mjs)）
- **mesh-106**：[目录](../test/modules/mesh-106)（[integration.test.mjs](../test/modules/mesh-106/integration.test.mjs), [native-fill-grid.blend](../test/modules/mesh-106/native-fill-grid.blend), [native_fixture.py](../test/modules/mesh-106/native_fixture.py)）
- **mesh-107**：[目录](../test/modules/mesh-107)（[integration.test.mjs](../test/modules/mesh-107/integration.test.mjs), [native-flip-normals.blend](../test/modules/mesh-107/native-flip-normals.blend), [native_fixture.py](../test/modules/mesh-107/native_fixture.py)）
- **mesh-108**：[目录](../test/modules/mesh-108)（[integration.test.mjs](../test/modules/mesh-108/integration.test.mjs), [native-edge-rotate.blend](../test/modules/mesh-108/native-edge-rotate.blend), [native_fixture.py](../test/modules/mesh-108/native_fixture.py)）
- **mesh-109**：[目录](../test/modules/mesh-109)（[integration.test.mjs](../test/modules/mesh-109/integration.test.mjs), [native-seam.blend](../test/modules/mesh-109/native-seam.blend), [native_fixture.py](../test/modules/mesh-109/native_fixture.py)）
- **mesh-11**：[目录](../test/modules/mesh-11)（[fixture.py](../test/modules/mesh-11/fixture.py), [symmetrize.test.mjs](../test/modules/mesh-11/symmetrize.test.mjs)）
- **mesh-110**：[目录](../test/modules/mesh-110)（[integration.test.mjs](../test/modules/mesh-110/integration.test.mjs), [native-sharp.blend](../test/modules/mesh-110/native-sharp.blend), [native_fixture.py](../test/modules/mesh-110/native_fixture.py)）
- **mesh-111**：[目录](../test/modules/mesh-111)（[native-extrude-manifold.test.mjs](../test/modules/mesh-111/native-extrude-manifold.test.mjs)）
- **mesh-112**：[目录](../test/modules/mesh-112)（[native-extrude-repeat.test.mjs](../test/modules/mesh-112/native-extrude-repeat.test.mjs)）
- **mesh-113**：[目录](../test/modules/mesh-113)（[native-extrude-edges.test.mjs](../test/modules/mesh-113/native-extrude-edges.test.mjs)）
- **mesh-114**：[目录](../test/modules/mesh-114)（[headless-native-noop.test.mjs](../test/modules/mesh-114/headless-native-noop.test.mjs)）
- **mesh-115**：[目录](../test/modules/mesh-115)（[native-split.test.mjs](../test/modules/mesh-115/native-split.test.mjs), [native_split_fixture.py](../test/modules/mesh-115/native_split_fixture.py)）
- **mesh-117**：[目录](../test/modules/mesh-117)（[native-edge-face.test.mjs](../test/modules/mesh-117/native-edge-face.test.mjs), [native_edge_face_fixture.py](../test/modules/mesh-117/native_edge_face_fixture.py)）
- **mesh-118**：[目录](../test/modules/mesh-118)（[native-dissolve-edges.test.mjs](../test/modules/mesh-118/native-dissolve-edges.test.mjs), [native_dissolve_edges_fixture.py](../test/modules/mesh-118/native_dissolve_edges_fixture.py)）
- **mesh-119**：[目录](../test/modules/mesh-119)（[native-dissolve-faces.test.mjs](../test/modules/mesh-119/native-dissolve-faces.test.mjs), [native_dissolve_faces_fixture.py](../test/modules/mesh-119/native_dissolve_faces_fixture.py)）
- **mesh-12**：[目录](../test/modules/mesh-12)（[fixture.py](../test/modules/mesh-12/fixture.py), [rotate-edge.test.mjs](../test/modules/mesh-12/rotate-edge.test.mjs)）
- **mesh-128**：[目录](../test/modules/mesh-128)（[integration.test.mjs](../test/modules/mesh-128/integration.test.mjs), [native_fixture.py](../test/modules/mesh-128/native_fixture.py)）
- **mesh-129**：[目录](../test/modules/mesh-129)（[integration.test.mjs](../test/modules/mesh-129/integration.test.mjs), [native_fixture.py](../test/modules/mesh-129/native_fixture.py)）
- **mesh-13**：[目录](../test/modules/mesh-13)（[fixture.py](../test/modules/mesh-13/fixture.py), [poke-faces.test.mjs](../test/modules/mesh-13/poke-faces.test.mjs)）
- **mesh-130**：[目录](../test/modules/mesh-130)（[integration.test.mjs](../test/modules/mesh-130/integration.test.mjs), [native_fixture.py](../test/modules/mesh-130/native_fixture.py)）
- **mesh-131**：[目录](../test/modules/mesh-131)（[integration.test.mjs](../test/modules/mesh-131/integration.test.mjs), [native_fixture.py](../test/modules/mesh-131/native_fixture.py)）
- **mesh-132**：[目录](../test/modules/mesh-132)（[integration.test.mjs](../test/modules/mesh-132/integration.test.mjs), [native_fixture.py](../test/modules/mesh-132/native_fixture.py)）
- **mesh-133**：[目录](../test/modules/mesh-133)（[integration.test.mjs](../test/modules/mesh-133/integration.test.mjs), [native_fixture.py](../test/modules/mesh-133/native_fixture.py)）
- **mesh-134**：[目录](../test/modules/mesh-134)（[integration.test.mjs](../test/modules/mesh-134/integration.test.mjs), [native_fixture.py](../test/modules/mesh-134/native_fixture.py)）
- **mesh-135**：[目录](../test/modules/mesh-135)（[integration.test.mjs](../test/modules/mesh-135/integration.test.mjs), [native_fixture.py](../test/modules/mesh-135/native_fixture.py)）
- **mesh-136**：[目录](../test/modules/mesh-136)（[integration.test.mjs](../test/modules/mesh-136/integration.test.mjs), [native_fixture.py](../test/modules/mesh-136/native_fixture.py)）
- **mesh-137**：[目录](../test/modules/mesh-137)（[integration.test.mjs](../test/modules/mesh-137/integration.test.mjs), [native_fixture.py](../test/modules/mesh-137/native_fixture.py)）
- **mesh-138**：[目录](../test/modules/mesh-138)（[integration.test.mjs](../test/modules/mesh-138/integration.test.mjs), [native_fixture.py](../test/modules/mesh-138/native_fixture.py)）
- **mesh-139**：[目录](../test/modules/mesh-139)（[integration.test.mjs](../test/modules/mesh-139/integration.test.mjs), [native_fixture.py](../test/modules/mesh-139/native_fixture.py)）
- **mesh-14**：[目录](../test/modules/mesh-14)（[fixture.py](../test/modules/mesh-14/fixture.py), [smooth-vertices.test.mjs](../test/modules/mesh-14/smooth-vertices.test.mjs)）
- **mesh-140**：[目录](../test/modules/mesh-140)（[integration.test.mjs](../test/modules/mesh-140/integration.test.mjs), [native_fixture.py](../test/modules/mesh-140/native_fixture.py)）
- **mesh-141**：[目录](../test/modules/mesh-141)（[integration.test.mjs](../test/modules/mesh-141/integration.test.mjs), [native_fixture.py](../test/modules/mesh-141/native_fixture.py)）
- **mesh-142**：[目录](../test/modules/mesh-142)（[integration.test.mjs](../test/modules/mesh-142/integration.test.mjs), [native_fixture.py](../test/modules/mesh-142/native_fixture.py)）
- **mesh-143**：[目录](../test/modules/mesh-143)（[integration.test.mjs](../test/modules/mesh-143/integration.test.mjs), [native_fixture.py](../test/modules/mesh-143/native_fixture.py)）
- **mesh-144**：[目录](../test/modules/mesh-144)（[integration.test.mjs](../test/modules/mesh-144/integration.test.mjs), [native_fixture.py](../test/modules/mesh-144/native_fixture.py)）
- **mesh-145**：[目录](../test/modules/mesh-145)（[integration.test.mjs](../test/modules/mesh-145/integration.test.mjs), [native_fixture.py](../test/modules/mesh-145/native_fixture.py)）
- **mesh-146**：[目录](../test/modules/mesh-146)（[integration.test.mjs](../test/modules/mesh-146/integration.test.mjs), [native_fixture.py](../test/modules/mesh-146/native_fixture.py)）
- **mesh-147**：[目录](../test/modules/mesh-147)（[integration.test.mjs](../test/modules/mesh-147/integration.test.mjs), [native_fixture.py](../test/modules/mesh-147/native_fixture.py)）
- **mesh-148**：[目录](../test/modules/mesh-148)（[integration.test.mjs](../test/modules/mesh-148/integration.test.mjs), [native_fixture.py](../test/modules/mesh-148/native_fixture.py)）
- **mesh-149**：[目录](../test/modules/mesh-149)（[integration.test.mjs](../test/modules/mesh-149/integration.test.mjs), [native_fixture.py](../test/modules/mesh-149/native_fixture.py)）
- **mesh-15**：[目录](../test/modules/mesh-15)（[edge-crease.test.mjs](../test/modules/mesh-15/edge-crease.test.mjs), [fixture.py](../test/modules/mesh-15/fixture.py)）
- **mesh-150**：[目录](../test/modules/mesh-150)（[integration.test.mjs](../test/modules/mesh-150/integration.test.mjs), [native_fixture.py](../test/modules/mesh-150/native_fixture.py)）
- **mesh-151**：[目录](../test/modules/mesh-151)（[integration.test.mjs](../test/modules/mesh-151/integration.test.mjs), [native_fixture.py](../test/modules/mesh-151/native_fixture.py)）
- **mesh-152**：[目录](../test/modules/mesh-152)（[integration.test.mjs](../test/modules/mesh-152/integration.test.mjs), [native_fixture.py](../test/modules/mesh-152/native_fixture.py)）
- **mesh-153**：[目录](../test/modules/mesh-153)（[integration.test.mjs](../test/modules/mesh-153/integration.test.mjs), [native_fixture.py](../test/modules/mesh-153/native_fixture.py)）
- **mesh-154**：[目录](../test/modules/mesh-154)（[integration.test.mjs](../test/modules/mesh-154/integration.test.mjs), [native_fixture.py](../test/modules/mesh-154/native_fixture.py)）
- **mesh-155**：[目录](../test/modules/mesh-155)（[integration.test.mjs](../test/modules/mesh-155/integration.test.mjs), [native_fixture.py](../test/modules/mesh-155/native_fixture.py)）
- **mesh-156**：[目录](../test/modules/mesh-156)（[integration.test.mjs](../test/modules/mesh-156/integration.test.mjs), [native_fixture.py](../test/modules/mesh-156/native_fixture.py)）
- **mesh-157**：[目录](../test/modules/mesh-157)（[integration.test.mjs](../test/modules/mesh-157/integration.test.mjs), [native_fixture.py](../test/modules/mesh-157/native_fixture.py)）
- **mesh-158**：[目录](../test/modules/mesh-158)（[integration.test.mjs](../test/modules/mesh-158/integration.test.mjs), [native_fixture.py](../test/modules/mesh-158/native_fixture.py)）
- **mesh-159**：[目录](../test/modules/mesh-159)（[integration.test.mjs](../test/modules/mesh-159/integration.test.mjs), [native_fixture.py](../test/modules/mesh-159/native_fixture.py)）
- **mesh-16**：[目录](../test/modules/mesh-16)（[corner-surface.test.mjs](../test/modules/mesh-16/corner-surface.test.mjs), [face-shading.test.mjs](../test/modules/mesh-16/face-shading.test.mjs), [fixture.py](../test/modules/mesh-16/fixture.py)）
- **mesh-17**：[目录](../test/modules/mesh-17)（[edge-sharp.test.mjs](../test/modules/mesh-17/edge-sharp.test.mjs), [fixture.py](../test/modules/mesh-17/fixture.py)）
- **mesh-18**：[目录](../test/modules/mesh-18)（[edge-seam.test.mjs](../test/modules/mesh-18/edge-seam.test.mjs), [edge-wire-groups.test.mjs](../test/modules/mesh-18/edge-wire-groups.test.mjs), [fixture.py](../test/modules/mesh-18/fixture.py), [native-edge-marker-endpoints.test.mjs](../test/modules/mesh-18/native-edge-marker-endpoints.test.mjs), [native-edge-marker-face.test.mjs](../test/modules/mesh-18/native-edge-marker-face.test.mjs), [native-edge-measure-overlay.test.mjs](../test/modules/mesh-18/native-edge-measure-overlay.test.mjs), [native-face-normal-overlay.test.mjs](../test/modules/mesh-18/native-face-normal-overlay.test.mjs), [native-split-normal-overlay.test.mjs](../test/modules/mesh-18/native-split-normal-overlay.test.mjs)，另有 1 个文件）
- **mesh-19**：[目录](../test/modules/mesh-19)（[bevel-weight.test.mjs](../test/modules/mesh-19/bevel-weight.test.mjs), [fixture.py](../test/modules/mesh-19/fixture.py)）
- **mesh-20**：[目录](../test/modules/mesh-20)（[fixture.py](../test/modules/mesh-20/fixture.py), [native-limits.py](../test/modules/mesh-20/native-limits.py), [vertex-groups-ui.test.mjs](../test/modules/mesh-20/vertex-groups-ui.test.mjs), [vertex-groups.test.mjs](../test/modules/mesh-20/vertex-groups.test.mjs)）
- **mesh-21**：[目录](../test/modules/mesh-21)（[README.md](../test/modules/mesh-21/README.md), [knife-browser.test.mjs](../test/modules/mesh-21/knife-browser.test.mjs), [knife-fixture.py](../test/modules/mesh-21/knife-fixture.py), [knife-http.test.mjs](../test/modules/mesh-21/knife-http.test.mjs), [knife-override-fixture.py](../test/modules/mesh-21/knife-override-fixture.py), [knife-override-native-scope.py](../test/modules/mesh-21/knife-override-native-scope.py), [knife-override-reopen.py](../test/modules/mesh-21/knife-override-reopen.py), [knife-override.test.mjs](../test/modules/mesh-21/knife-override.test.mjs)，另有 6 个文件）
- **mesh-22**：[目录](../test/modules/mesh-22)（[README.md](../test/modules/mesh-22/README.md), [knife-path-fixture.mjs](../test/modules/mesh-22/knife-path-fixture.mjs), [knife-path-integration.test.mjs](../test/modules/mesh-22/knife-path-integration.test.mjs), [knife-path.test.mjs](../test/modules/mesh-22/knife-path.test.mjs), [path-fixture.py](../test/modules/mesh-22/path-fixture.py), [path-http.test.mjs](../test/modules/mesh-22/path-http.test.mjs), [path-reopen.py](../test/modules/mesh-22/path-reopen.py)）
- **mesh-23**：[目录](../test/modules/mesh-23)（[README.md](../test/modules/mesh-23/README.md), [proportional-axis-extra-fixture.py](../test/modules/mesh-23/proportional-axis-extra-fixture.py), [proportional-axis-extra-http.test.mjs](../test/modules/mesh-23/proportional-axis-extra-http.test.mjs), [proportional-fixture.py](../test/modules/mesh-23/proportional-fixture.py), [proportional-http.test.mjs](../test/modules/mesh-23/proportional-http.test.mjs), [proportional-native.py](../test/modules/mesh-23/proportional-native.py), [proportional-session.test.mjs](../test/modules/mesh-23/proportional-session.test.mjs), [proportional-ui-integration.test.mjs](../test/modules/mesh-23/proportional-ui-integration.test.mjs)，另有 1 个文件）
- **mesh-24**：[目录](../test/modules/mesh-24)（[README.md](../test/modules/mesh-24/README.md), [folded-fixture.mjs](../test/modules/mesh-24/folded-fixture.mjs), [folded-fixture.py](../test/modules/mesh-24/folded-fixture.py), [folded-http.test.mjs](../test/modules/mesh-24/folded-http.test.mjs), [folded-integration.test.mjs](../test/modules/mesh-24/folded-integration.test.mjs), [folded-path.test.mjs](../test/modules/mesh-24/folded-path.test.mjs), [folded-reopen.py](../test/modules/mesh-24/folded-reopen.py)）
- **mesh-25**：[目录](../test/modules/mesh-25)（[README.md](../test/modules/mesh-25/README.md), [grid-fill-extra-fixture.py](../test/modules/mesh-25/grid-fill-extra-fixture.py), [grid-fill-extra-http.test.mjs](../test/modules/mesh-25/grid-fill-extra-http.test.mjs), [grid-fill-fixture.py](../test/modules/mesh-25/grid-fill-fixture.py), [grid-fill-http.test.mjs](../test/modules/mesh-25/grid-fill-http.test.mjs), [grid-fill-native.py](../test/modules/mesh-25/grid-fill-native.py), [grid-fill-ui.test.mjs](../test/modules/mesh-25/grid-fill-ui.test.mjs)）
- **mesh-26**：[目录](../test/modules/mesh-26)（[README.md](../test/modules/mesh-26/README.md), [native-product.py](../test/modules/mesh-26/native-product.py), [vertex-bevel-fixture.py](../test/modules/mesh-26/vertex-bevel-fixture.py), [vertex-bevel-http.test.mjs](../test/modules/mesh-26/vertex-bevel-http.test.mjs), [vertex-bevel-native-fixture.json](../test/modules/mesh-26/vertex-bevel-native-fixture.json), [vertex-bevel-ui.test.mjs](../test/modules/mesh-26/vertex-bevel-ui.test.mjs)）
- **mesh-27**：[目录](../test/modules/mesh-27)（[README.md](../test/modules/mesh-27/README.md), [individual-extrude-fixture.py](../test/modules/mesh-27/individual-extrude-fixture.py), [individual-extrude-http.test.mjs](../test/modules/mesh-27/individual-extrude-http.test.mjs), [individual-extrude-native-fixture.json](../test/modules/mesh-27/individual-extrude-native-fixture.json), [individual-extrude-ui.test.mjs](../test/modules/mesh-27/individual-extrude-ui.test.mjs), [native-product.py](../test/modules/mesh-27/native-product.py)）
- **mesh-28**：[目录](../test/modules/mesh-28)（[README.md](../test/modules/mesh-28/README.md), [individual-inset-fixture.py](../test/modules/mesh-28/individual-inset-fixture.py), [individual-inset-http.test.mjs](../test/modules/mesh-28/individual-inset-http.test.mjs), [individual-inset-ui-fixture.json](../test/modules/mesh-28/individual-inset-ui-fixture.json), [individual-inset-ui-oracle.py](../test/modules/mesh-28/individual-inset-ui-oracle.py), [individual-inset-ui.test.mjs](../test/modules/mesh-28/individual-inset-ui.test.mjs)）
- **mesh-29**：[目录](../test/modules/mesh-29)（[README.md](../test/modules/mesh-29/README.md), [shortest-path-fixture.py](../test/modules/mesh-29/shortest-path-fixture.py), [shortest-path-http.test.mjs](../test/modules/mesh-29/shortest-path-http.test.mjs), [shortest-path-ui.test.mjs](../test/modules/mesh-29/shortest-path-ui.test.mjs)）
- **mesh-30**：[目录](../test/modules/mesh-30)（[README.md](../test/modules/mesh-30/README.md), [checker-fixture.py](../test/modules/mesh-30/checker-fixture.py), [checker-http.test.mjs](../test/modules/mesh-30/checker-http.test.mjs), [checker-ui.test.mjs](../test/modules/mesh-30/checker-ui.test.mjs)）
- **mesh-31**：[目录](../test/modules/mesh-31)（[README.md](../test/modules/mesh-31/README.md), [shrink-fatten-http.test.mjs](../test/modules/mesh-31/shrink-fatten-http.test.mjs), [shrink-fatten-oracle.py](../test/modules/mesh-31/shrink-fatten-oracle.py), [shrink-fatten-ui.test.mjs](../test/modules/mesh-31/shrink-fatten-ui.test.mjs)）
- **mesh-32**：[目录](../test/modules/mesh-32)（[README.md](../test/modules/mesh-32/README.md), [bisect-fixture.py](../test/modules/mesh-32/bisect-fixture.py), [bisect-http.test.mjs](../test/modules/mesh-32/bisect-http.test.mjs), [bisect-ui.test.mjs](../test/modules/mesh-32/bisect-ui.test.mjs), [native-fixture.json](../test/modules/mesh-32/native-fixture.json)）
- **mesh-33**：[目录](../test/modules/mesh-33)（[README.md](../test/modules/mesh-33/README.md), [sphere-fixture.py](../test/modules/mesh-33/sphere-fixture.py), [sphere-http.test.mjs](../test/modules/mesh-33/sphere-http.test.mjs), [sphere-ui.test.mjs](../test/modules/mesh-33/sphere-ui.test.mjs)）
- **mesh-35**：[目录](../test/modules/mesh-35)（[README.md](../test/modules/mesh-35/README.md), [extrude-normals-fixture.py](../test/modules/mesh-35/extrude-normals-fixture.py), [extrude-normals-http.test.mjs](../test/modules/mesh-35/extrude-normals-http.test.mjs), [extrude-normals-ui.test.mjs](../test/modules/mesh-35/extrude-normals-ui.test.mjs)）
- **mesh-36**：[目录](../test/modules/mesh-36)（[README.md](../test/modules/mesh-36/README.md), [planarize-faces-http.test.mjs](../test/modules/mesh-36/planarize-faces-http.test.mjs), [planarize-faces-oracle.py](../test/modules/mesh-36/planarize-faces-oracle.py), [planarize-faces-ui.test.mjs](../test/modules/mesh-36/planarize-faces-ui.test.mjs)）
- **mesh-37**：[目录](../test/modules/mesh-37)（[README.md](../test/modules/mesh-37/README.md), [fixture.py](../test/modules/mesh-37/fixture.py), [generalized-ui.test.mjs](../test/modules/mesh-37/generalized-ui.test.mjs), [split-nonplanar-http.test.mjs](../test/modules/mesh-37/split-nonplanar-http.test.mjs)）
- **mesh-38**：[目录](../test/modules/mesh-38)（[README.md](../test/modules/mesh-38/README.md), [delete-loose-fixture.py](../test/modules/mesh-38/delete-loose-fixture.py), [delete-loose-http.test.mjs](../test/modules/mesh-38/delete-loose-http.test.mjs), [delete-loose-native-fixture.json](../test/modules/mesh-38/delete-loose-native-fixture.json), [delete-loose-ui.test.mjs](../test/modules/mesh-38/delete-loose-ui.test.mjs)）
- **mesh-39**：[目录](../test/modules/mesh-39)（[README.md](../test/modules/mesh-39/README.md), [degenerate-dissolve-guard.py](../test/modules/mesh-39/degenerate-dissolve-guard.py), [degenerate-dissolve-http.test.mjs](../test/modules/mesh-39/degenerate-dissolve-http.test.mjs), [degenerate-dissolve-oracle.py](../test/modules/mesh-39/degenerate-dissolve-oracle.py), [degenerate-dissolve-ui.test.mjs](../test/modules/mesh-39/degenerate-dissolve-ui.test.mjs)）
- **mesh-40**：[目录](../test/modules/mesh-40)（[README.md](../test/modules/mesh-40/README.md), [solidify-fixture.py](../test/modules/mesh-40/solidify-fixture.py), [solidify-http.test.mjs](../test/modules/mesh-40/solidify-http.test.mjs), [solidify-ui.test.mjs](../test/modules/mesh-40/solidify-ui.test.mjs)）
- **mesh-41**：[目录](../test/modules/mesh-41)（[README.md](../test/modules/mesh-41/README.md), [spin-fixture.py](../test/modules/mesh-41/spin-fixture.py), [spin-http.test.mjs](../test/modules/mesh-41/spin-http.test.mjs), [spin-ui.test.mjs](../test/modules/mesh-41/spin-ui.test.mjs)）
- **mesh-42**：[目录](../test/modules/mesh-42)（[README.md](../test/modules/mesh-42/README.md), [native-fixture.json](../test/modules/mesh-42/native-fixture.json), [outset-fixture.py](../test/modules/mesh-42/outset-fixture.py), [outset-http.test.mjs](../test/modules/mesh-42/outset-http.test.mjs), [outset-ui.test.mjs](../test/modules/mesh-42/outset-ui.test.mjs)）
- **mesh-43**：[目录](../test/modules/mesh-43)（[README.md](../test/modules/mesh-43/README.md), [collapse-controller.test.mjs](../test/modules/mesh-43/collapse-controller.test.mjs), [collapse-fixture.py](../test/modules/mesh-43/collapse-fixture.py), [collapse-http.test.mjs](../test/modules/mesh-43/collapse-http.test.mjs), [collapse-ui.test.mjs](../test/modules/mesh-43/collapse-ui.test.mjs), [preview-proof.test.mjs](../test/modules/mesh-43/preview-proof.test.mjs)）
- **mesh-44**：[目录](../test/modules/mesh-44)（[README.md](../test/modules/mesh-44/README.md), [delete-loop-draft.test.mjs](../test/modules/mesh-44/delete-loop-draft.test.mjs), [delete-loop-fixture.py](../test/modules/mesh-44/delete-loop-fixture.py), [delete-loop-http.test.mjs](../test/modules/mesh-44/delete-loop-http.test.mjs)）
- **mesh-45**：[目录](../test/modules/mesh-45)（[README.md](../test/modules/mesh-45/README.md), [subdivide-wire-draft.test.mjs](../test/modules/mesh-45/subdivide-wire-draft.test.mjs), [subdivide-wire-fixture.py](../test/modules/mesh-45/subdivide-wire-fixture.py), [subdivide-wire-http.test.mjs](../test/modules/mesh-45/subdivide-wire-http.test.mjs)）
- **mesh-45-46**：[目录](../test/modules/mesh-45-46)（[README.md](../test/modules/mesh-45-46/README.md), [peer-contract.test.mjs](../test/modules/mesh-45-46/peer-contract.test.mjs), [peer-http.test.mjs](../test/modules/mesh-45-46/peer-http.test.mjs), [wire-proof-ui.test.mjs](../test/modules/mesh-45-46/wire-proof-ui.test.mjs)）
- **mesh-46**：[目录](../test/modules/mesh-46)（[README.md](../test/modules/mesh-46/README.md), [extrude-vertex-draft.test.mjs](../test/modules/mesh-46/extrude-vertex-draft.test.mjs), [extrude-vertex-fixture.py](../test/modules/mesh-46/extrude-vertex-fixture.py), [extrude-vertex-http.test.mjs](../test/modules/mesh-46/extrude-vertex-http.test.mjs)）
- **mesh-47**：[目录](../test/modules/mesh-47)（[core-handoff.md](../test/modules/mesh-47/core-handoff.md), [core-integration-after-uv16.patch](../test/modules/mesh-47/core-integration-after-uv16.patch), [core-integration.patch](../test/modules/mesh-47/core-integration.patch), [native-http-result.json](../test/modules/mesh-47/native-http-result.json), [probe-browser.mjs.txt](../test/modules/mesh-47/probe-browser.mjs.txt), [subdivide-backend-smoke.py](../test/modules/mesh-47/subdivide-backend-smoke.py), [subdivide-browser.test.mjs](../test/modules/mesh-47/subdivide-browser.test.mjs), [subdivide-proof.test.mjs](../test/modules/mesh-47/subdivide-proof.test.mjs)，另有 3 个文件）
- **mesh-48**：[目录](../test/modules/mesh-48)（[core-backend-integration.patch](../test/modules/mesh-48/core-backend-integration.patch), [core-handoff.md](../test/modules/mesh-48/core-handoff.md), [preview-proof.test.mjs](../test/modules/mesh-48/preview-proof.test.mjs), [test-tris-to-quads-browser.mjs](../test/modules/mesh-48/test-tris-to-quads-browser.mjs), [test-tris-to-quads.mjs](../test/modules/mesh-48/test-tris-to-quads.mjs), [tris-to-quads-http.test.mjs](../test/modules/mesh-48/tris-to-quads-http.test.mjs), [verify_native_tris_to_quads.py](../test/modules/mesh-48/verify_native_tris_to_quads.py)）
- **mesh-48-49**：[目录](../test/modules/mesh-48-49)（[make-peer-fixture.py](../test/modules/mesh-48-49/make-peer-fixture.py), [verify-http-peer.mjs](../test/modules/mesh-48-49/verify-http-peer.mjs)）
- **mesh-48-core**：[目录](../test/modules/mesh-48-core)（[latest-guard.test.mjs](../test/modules/mesh-48-core/latest-guard.test.mjs), [make-browser-fixture.py](../test/modules/mesh-48-core/make-browser-fixture.py), [make-selection-fixture.py](../test/modules/mesh-48-core/make-selection-fixture.py), [verify-browser.mjs](../test/modules/mesh-48-core/verify-browser.mjs), [verify-native-selection.py](../test/modules/mesh-48-core/verify-native-selection.py), [verify-selection-http.mjs](../test/modules/mesh-48-core/verify-selection-http.mjs)）
- **mesh-49**：[目录](../test/modules/mesh-49)（[bridge-edge-loops-browser.test.mjs](../test/modules/mesh-49/bridge-edge-loops-browser.test.mjs), [bridge-edge-loops-proof.test.mjs](../test/modules/mesh-49/bridge-edge-loops-proof.test.mjs), [bridge-edge-loops-ui.test.mjs](../test/modules/mesh-49/bridge-edge-loops-ui.test.mjs), [bridge-test-data.mjs](../test/modules/mesh-49/bridge-test-data.mjs), [bridge-ui-fixtures.json](../test/modules/mesh-49/bridge-ui-fixtures.json), [core-handoff.md](../test/modules/mesh-49/core-handoff.md), [core-integration-after-ref03-combined.patch](../test/modules/mesh-49/core-integration-after-ref03-combined.patch), [core-integration.patch](../test/modules/mesh-49/core-integration.patch)，另有 10 个文件）
- **mesh-50**：[目录](../test/modules/mesh-50)（[native-poke-generalized.py](../test/modules/mesh-50/native-poke-generalized.py), [native-poke-http.test.mjs](../test/modules/mesh-50/native-poke-http.test.mjs), [native-result.json](../test/modules/mesh-50/native-result.json)）
- **mesh-51**：[目录](../test/modules/mesh-51)（[README.md](../test/modules/mesh-51/README.md), [native-grid-fill-generalized.py](../test/modules/mesh-51/native-grid-fill-generalized.py), [native-grid-fill-http.test.mjs](../test/modules/mesh-51/native-grid-fill-http.test.mjs)）
- **mesh-52**：[目录](../test/modules/mesh-52)（[README.md](../test/modules/mesh-52/README.md), [native-select-similar.test.mjs](../test/modules/mesh-52/native-select-similar.test.mjs)）
- **mesh-53**：[目录](../test/modules/mesh-53)（[multi-edge-contract.test.mjs](../test/modules/mesh-53/multi-edge-contract.test.mjs), [native-dissolve-edges.test.mjs](../test/modules/mesh-53/native-dissolve-edges.test.mjs), [native-normals-inside.py](../test/modules/mesh-53/native-normals-inside.py), [native-normals-inside.test.mjs](../test/modules/mesh-53/native-normals-inside.test.mjs)）
- **mesh-54**：[目录](../test/modules/mesh-54)（[contract.test.mjs](../test/modules/mesh-54/contract.test.mjs), [dissolve-faces-http.test.mjs](../test/modules/mesh-54/dissolve-faces-http.test.mjs), [guards.test.mjs](../test/modules/mesh-54/guards.test.mjs), [native-dissolve-faces.test.mjs](../test/modules/mesh-54/native-dissolve-faces.test.mjs), [ui-contract.test.mjs](../test/modules/mesh-54/ui-contract.test.mjs)）
- **mesh-55**：[目录](../test/modules/mesh-55)（[README.md](../test/modules/mesh-55/README.md), [native-select-regions.test.mjs](../test/modules/mesh-55/native-select-regions.test.mjs)）
- **mesh-56**：[目录](../test/modules/mesh-56)（[native-select-similar-freestyle.test.mjs](../test/modules/mesh-56/native-select-similar-freestyle.test.mjs)）
- **mesh-57**：[目录](../test/modules/mesh-57)（[native-select-similar-face-smooth.test.mjs](../test/modules/mesh-57/native-select-similar-face-smooth.test.mjs)）
- **mesh-58**：[目录](../test/modules/mesh-58)（[native-select-similar-edge-seam.test.mjs](../test/modules/mesh-58/native-select-similar-edge-seam.test.mjs)）
- **mesh-59**：[目录](../test/modules/mesh-59)（[native-select-similar-edge-sharpness.test.mjs](../test/modules/mesh-59/native-select-similar-edge-sharpness.test.mjs)）
- **mesh-60**：[目录](../test/modules/mesh-60)（[native-select-similar-face-coplanar.test.mjs](../test/modules/mesh-60/native-select-similar-face-coplanar.test.mjs)）
- **mesh-61**：[目录](../test/modules/mesh-61)（[native-select-similar-edge-crease.test.mjs](../test/modules/mesh-61/native-select-similar-edge-crease.test.mjs)）
- **mesh-62**：[目录](../test/modules/mesh-62)（[native-select-similar-face-normal.test.mjs](../test/modules/mesh-62/native-select-similar-face-normal.test.mjs)）
- **mesh-63**：[目录](../test/modules/mesh-63)（[native-select-similar-face-area.test.mjs](../test/modules/mesh-63/native-select-similar-face-area.test.mjs)）
- **mesh-64**：[目录](../test/modules/mesh-64)（[native-select-similar-face-perimeter.test.mjs](../test/modules/mesh-64/native-select-similar-face-perimeter.test.mjs)）
- **mesh-65**：[目录](../test/modules/mesh-65)（[native-select-similar-edge-angle.test.mjs](../test/modules/mesh-65/native-select-similar-edge-angle.test.mjs)）
- **mesh-66**：[目录](../test/modules/mesh-66)（[native-select-similar-edge-length.test.mjs](../test/modules/mesh-66/native-select-similar-edge-length.test.mjs)）
- **mesh-67**：[目录](../test/modules/mesh-67)（[native-select-similar-vertex-groups.test.mjs](../test/modules/mesh-67/native-select-similar-vertex-groups.test.mjs)）
- **mesh-68**：[目录](../test/modules/mesh-68)（[native-select-similar-face-material.test.mjs](../test/modules/mesh-68/native-select-similar-face-material.test.mjs)）
- **mesh-69**：[目录](../test/modules/mesh-69)（[native-select-similar-edge-freestyle.test.mjs](../test/modules/mesh-69/native-select-similar-edge-freestyle.test.mjs)）
- **mesh-70**：[目录](../test/modules/mesh-70)（[native-select-similar-edge-bevel.test.mjs](../test/modules/mesh-70/native-select-similar-edge-bevel.test.mjs)）
- **mesh-71**：[目录](../test/modules/mesh-71)（[native-select-similar-vertex-crease.test.mjs](../test/modules/mesh-71/native-select-similar-vertex-crease.test.mjs)）
- **mesh-72**：[目录](../test/modules/mesh-72)（[native-select-similar-face-freestyle.test.mjs](../test/modules/mesh-72/native-select-similar-face-freestyle.test.mjs)）
- **mesh-73**：[目录](../test/modules/mesh-73)（[native-select-similar-vertex-normal.test.mjs](../test/modules/mesh-73/native-select-similar-vertex-normal.test.mjs)）
- **mesh-74**：[目录](../test/modules/mesh-74)（[native-select-similar-vertex-edges.test.mjs](../test/modules/mesh-74/native-select-similar-vertex-edges.test.mjs)）
- **mesh-75**：[目录](../test/modules/mesh-75)（[native-select-similar-face-sides.test.mjs](../test/modules/mesh-75/native-select-similar-face-sides.test.mjs)）
- **mesh-76**：[目录](../test/modules/mesh-76)（[native-select-similar-vertex-faces.test.mjs](../test/modules/mesh-76/native-select-similar-vertex-faces.test.mjs)）
- **mesh-77**：[目录](../test/modules/mesh-77)（[native-select-similar-edge-faces.test.mjs](../test/modules/mesh-77/native-select-similar-edge-faces.test.mjs)）
- **mesh-78**：[目录](../test/modules/mesh-78)（[native-select-similar-edge-direction.test.mjs](../test/modules/mesh-78/native-select-similar-edge-direction.test.mjs)）
- **mesh-79**：[目录](../test/modules/mesh-79)（[native-select-loose.test.mjs](../test/modules/mesh-79/native-select-loose.test.mjs)）
- **mesh-80**：[目录](../test/modules/mesh-80)（[native-select-interior-faces.test.mjs](../test/modules/mesh-80/native-select-interior-faces.test.mjs)）
- **mesh-81**：[目录](../test/modules/mesh-81)（[native-select-faces-by-sides.test.mjs](../test/modules/mesh-81/native-select-faces-by-sides.test.mjs)）
- **mesh-82**：[目录](../test/modules/mesh-82)（[native_fixture.py](../test/modules/mesh-82/native_fixture.py), [vertex-crease.test.mjs](../test/modules/mesh-82/vertex-crease.test.mjs)）
- **mesh-82-core**：[目录](../test/modules/mesh-82-core)（[fixture.py](../test/modules/mesh-82-core/fixture.py), [vertex-crease-http.test.mjs](../test/modules/mesh-82-core/vertex-crease-http.test.mjs)）
- **mesh-82-ui**：[目录](../test/modules/mesh-82-ui)（[vertex-crease.test.mjs](../test/modules/mesh-82-ui/vertex-crease.test.mjs)）
- **mesh-83**：[目录](../test/modules/mesh-83)（[connect-vertex-pairs.test.mjs](../test/modules/mesh-83/connect-vertex-pairs.test.mjs), [native_fixture.py](../test/modules/mesh-83/native_fixture.py)）
- **mesh-84**：[目录](../test/modules/mesh-84)（[beautify-faces.test.mjs](../test/modules/mesh-84/beautify-faces.test.mjs), [native_fixture.py](../test/modules/mesh-84/native_fixture.py)）
- **mesh-85**：[目录](../test/modules/mesh-85)（[edge-slide.test.mjs](../test/modules/mesh-85/edge-slide.test.mjs), [native_fixture.py](../test/modules/mesh-85/native_fixture.py)）
- **mesh-86**：[目录](../test/modules/mesh-86)（[native_fixture.py](../test/modules/mesh-86/native_fixture.py), [unsubdivide.test.mjs](../test/modules/mesh-86/unsubdivide.test.mjs)）
- **mesh-87**：[目录](../test/modules/mesh-87)（[native_fixture.py](../test/modules/mesh-87/native_fixture.py), [sharpness-by-angle.test.mjs](../test/modules/mesh-87/sharpness-by-angle.test.mjs)）
- **mesh-88**：[目录](../test/modules/mesh-88)（[native_fixture.py](../test/modules/mesh-88/native_fixture.py), [offset-edge-loops.test.mjs](../test/modules/mesh-88/offset-edge-loops.test.mjs)）
- **mesh-89**：[目录](../test/modules/mesh-89)（[fill-holes.test.mjs](../test/modules/mesh-89/fill-holes.test.mjs), [native_fixture.py](../test/modules/mesh-89/native_fixture.py)）
- **mesh-90**：[目录](../test/modules/mesh-90)（[fill-holes.test.mjs](../test/modules/mesh-90/fill-holes.test.mjs), [native_fixture.py](../test/modules/mesh-90/native_fixture.py)）
- **mesh-91**：[目录](../test/modules/mesh-91)（[intersect-faces.test.mjs](../test/modules/mesh-91/intersect-faces.test.mjs), [native_fixture.py](../test/modules/mesh-91/native_fixture.py)）
- **mesh-92**：[目录](../test/modules/mesh-92)（[convex-hull.test.mjs](../test/modules/mesh-92/convex-hull.test.mjs), [native_fixture.py](../test/modules/mesh-92/native_fixture.py)）
- **mesh-93**：[目录](../test/modules/mesh-93)（[native_fixture.py](../test/modules/mesh-93/native_fixture.py), [smooth-laplacian.test.mjs](../test/modules/mesh-93/smooth-laplacian.test.mjs)）
- **mesh-94**：[目录](../test/modules/mesh-94)（[freestyle-edge.test.mjs](../test/modules/mesh-94/freestyle-edge.test.mjs), [integration.test.mjs](../test/modules/mesh-94/integration.test.mjs), [native_fixture.py](../test/modules/mesh-94/native_fixture.py)）
- **mesh-95**：[目录](../test/modules/mesh-95)（[intersect-boolean.test.mjs](../test/modules/mesh-95/intersect-boolean.test.mjs), [native_fixture.py](../test/modules/mesh-95/native_fixture.py), [select-linked-loop.test.mjs](../test/modules/mesh-95/select-linked-loop.test.mjs)）
- **mesh-96**：[目录](../test/modules/mesh-96)（[edge-collapse.test.mjs](../test/modules/mesh-96/edge-collapse.test.mjs), [integration.test.mjs](../test/modules/mesh-96/integration.test.mjs), [native_fixture.py](../test/modules/mesh-96/native_fixture.py)）
- **mesh-97**：[目录](../test/modules/mesh-97)（[native_fixture.py](../test/modules/mesh-97/native_fixture.py), [wireframe.test.mjs](../test/modules/mesh-97/wireframe.test.mjs)）
- **mesh-98**：[目录](../test/modules/mesh-98)（[freestyle-face.test.mjs](../test/modules/mesh-98/freestyle-face.test.mjs), [integration.test.mjs](../test/modules/mesh-98/integration.test.mjs), [native_fixture.py](../test/modules/mesh-98/native_fixture.py)）
- **mesh-99**：[目录](../test/modules/mesh-99)（[edge-split.test.mjs](../test/modules/mesh-99/edge-split.test.mjs), [native_fixture.py](../test/modules/mesh-99/native_fixture.py)）
- **mesh-select-nonmanifold**：[目录](../test/modules/mesh-select-nonmanifold)（[app-route.test.mjs](../test/modules/mesh-select-nonmanifold/app-route.test.mjs)）

### UV

- **uv-01**：[目录](../test/modules/uv-01)（[fixture.py](../test/modules/uv-01/fixture.py), [test_uv_read.py](../test/modules/uv-01/test_uv_read.py), [test_uv_read_safety.py](../test/modules/uv-01/test_uv_read_safety.py), [uv-read.test.mjs](../test/modules/uv-01/uv-read.test.mjs), [uv-view.test.mjs](../test/modules/uv-01/uv-view.test.mjs)）
- **uv-02**：[目录](../test/modules/uv-02)（[fixture.py](../test/modules/uv-02/fixture.py), [native-contract.md](../test/modules/uv-02/native-contract.md), [test_uv_unwrap.py](../test/modules/uv-02/test_uv_unwrap.py), [uv-unwrap-http.test.mjs](../test/modules/uv-02/uv-unwrap-http.test.mjs), [uv-unwrap.test.mjs](../test/modules/uv-02/uv-unwrap.test.mjs)）
- **uv-03**：[目录](../test/modules/uv-03)（[fixture.py](../test/modules/uv-03/fixture.py), [native-contract.md](../test/modules/uv-03/native-contract.md), [test_uv_create.py](../test/modules/uv-03/test_uv_create.py), [uv-create-http.test.mjs](../test/modules/uv-03/uv-create-http.test.mjs), [uv-create.test.mjs](../test/modules/uv-03/uv-create.test.mjs)）
- **uv-04**：[目录](../test/modules/uv-04)（[fixture.py](../test/modules/uv-04/fixture.py), [native-contract.md](../test/modules/uv-04/native-contract.md), [test_uv_activate.py](../test/modules/uv-04/test_uv_activate.py), [uv-activate-http.test.mjs](../test/modules/uv-04/uv-activate-http.test.mjs), [uv-activate.test.mjs](../test/modules/uv-04/uv-activate.test.mjs)）
- **uv-05**：[目录](../test/modules/uv-05)（[bench_pack.py](../test/modules/uv-05/bench_pack.py), [fixture.py](../test/modules/uv-05/fixture.py), [native-contract.md](../test/modules/uv-05/native-contract.md), [probe_pack.py](../test/modules/uv-05/probe_pack.py), [test_uv_pack.py](../test/modules/uv-05/test_uv_pack.py), [uv-pack-http.test.mjs](../test/modules/uv-05/uv-pack-http.test.mjs), [uv-pack.test.mjs](../test/modules/uv-05/uv-pack.test.mjs)）
- **uv-06**：[目录](../test/modules/uv-06)（[fixture.py](../test/modules/uv-06/fixture.py), [native-contract.md](../test/modules/uv-06/native-contract.md), [probe_average.py](../test/modules/uv-06/probe_average.py), [test_uv_average.py](../test/modules/uv-06/test_uv_average.py), [uv-average-http.test.mjs](../test/modules/uv-06/uv-average-http.test.mjs), [uv-average-scale.test.mjs](../test/modules/uv-06/uv-average-scale.test.mjs)）
- **uv-07**：[目录](../test/modules/uv-07)（[fixture.py](../test/modules/uv-07/fixture.py), [native-contract.md](../test/modules/uv-07/native-contract.md), [probe_rename.py](../test/modules/uv-07/probe_rename.py), [test_uv_rename.py](../test/modules/uv-07/test_uv_rename.py), [uv-rename-http.test.mjs](../test/modules/uv-07/uv-rename-http.test.mjs), [uv-rename.test.mjs](../test/modules/uv-07/uv-rename.test.mjs)）
- **uv-08**：[目录](../test/modules/uv-08)（[cross-api-pin-unwrap-pack.test.mjs](../test/modules/uv-08/cross-api-pin-unwrap-pack.test.mjs), [fixture.py](../test/modules/uv-08/fixture.py), [native-contract.md](../test/modules/uv-08/native-contract.md), [probe_pin.py](../test/modules/uv-08/probe_pin.py), [test_uv_pin.py](../test/modules/uv-08/test_uv_pin.py), [uv-pin-http.test.mjs](../test/modules/uv-08/uv-pin-http.test.mjs), [uv-pin-overlay.test.mjs](../test/modules/uv-08/uv-pin-overlay.test.mjs), [uv-pin.test.mjs](../test/modules/uv-08/uv-pin.test.mjs)）
- **uv-09**：[目录](../test/modules/uv-09)（[cross-api-pin-reset-pack.test.mjs](../test/modules/uv-09/cross-api-pin-reset-pack.test.mjs), [fixture.py](../test/modules/uv-09/fixture.py), [native-contract.md](../test/modules/uv-09/native-contract.md), [probe_reset.py](../test/modules/uv-09/probe_reset.py), [test_uv_reset.py](../test/modules/uv-09/test_uv_reset.py), [uv-reset-http.test.mjs](../test/modules/uv-09/uv-reset-http.test.mjs), [uv-reset.test.mjs](../test/modules/uv-09/uv-reset.test.mjs)）
- **uv-10**：[目录](../test/modules/uv-10)（[bench.mjs](../test/modules/uv-10/bench.mjs), [performance.md](../test/modules/uv-10/performance.md), [uv-pin-project.test.mjs](../test/modules/uv-10/uv-pin-project.test.mjs)）
- **uv-11**：[目录](../test/modules/uv-11)（[README.md](../test/modules/uv-11/README.md), [browser.test.mjs](../test/modules/uv-11/browser.test.mjs), [core-handoff.md](../test/modules/uv-11/core-handoff.md), [core-integration.patch](../test/modules/uv-11/core-integration.patch), [core-u-menu.patch](../test/modules/uv-11/core-u-menu.patch), [packed_fixture.py](../test/modules/uv-11/packed_fixture.py), [probe-browser.mjs.txt](../test/modules/uv-11/probe-browser.mjs.txt), [probe-http-packed.mjs.txt](../test/modules/uv-11/probe-http-packed.mjs.txt)，另有 8 个文件）
- **uv-12**：[目录](../test/modules/uv-12)（[core-handoff.md](../test/modules/uv-12/core-handoff.md), [core-integration-after-uv11.patch](../test/modules/uv-12/core-integration-after-uv11.patch), [core-integration.patch](../test/modules/uv-12/core-integration.patch), [native-projection-browser.test.mjs](../test/modules/uv-12/native-projection-browser.test.mjs), [native-projection.test.mjs](../test/modules/uv-12/native-projection.test.mjs), [probe-browser.mjs.txt](../test/modules/uv-12/probe-browser.mjs.txt), [probe-http.mjs.txt](../test/modules/uv-12/probe-http.mjs.txt), [probe-u-browser.mjs.txt](../test/modules/uv-12/probe-u-browser.mjs.txt)，另有 3 个文件）
- **uv-13**：[目录](../test/modules/uv-13)（[core-handoff.md](../test/modules/uv-13/core-handoff.md), [core-integration-after-uv12.patch](../test/modules/uv-13/core-integration-after-uv12.patch), [core-integration.patch](../test/modules/uv-13/core-integration.patch), [lightmap-pack-browser.test.mjs](../test/modules/uv-13/lightmap-pack-browser.test.mjs), [lightmap-pack.test.mjs](../test/modules/uv-13/lightmap-pack.test.mjs), [probe-browser.mjs.txt](../test/modules/uv-13/probe-browser.mjs.txt), [probe-http.mjs.txt](../test/modules/uv-13/probe-http.mjs.txt), [test_lightmap_pack.py](../test/modules/uv-13/test_lightmap_pack.py)，另有 3 个文件）
- **uv-14**：[目录](../test/modules/uv-14)（[core-handoff.md](../test/modules/uv-14/core-handoff.md), [core-integration-after-uv13.patch](../test/modules/uv-14/core-integration-after-uv13.patch), [core-integration.patch](../test/modules/uv-14/core-integration.patch), [follow-active-quads-browser.test.mjs](../test/modules/uv-14/follow-active-quads-browser.test.mjs), [follow-active-quads.test.mjs](../test/modules/uv-14/follow-active-quads.test.mjs), [probe-browser.mjs.txt](../test/modules/uv-14/probe-browser.mjs.txt), [probe-http.mjs.txt](../test/modules/uv-14/probe-http.mjs.txt), [test_follow_active_quads.py](../test/modules/uv-14/test_follow_active_quads.py)，另有 3 个文件）
- **uv-15**：[目录](../test/modules/uv-15)（[core-handoff.md](../test/modules/uv-15/core-handoff.md), [core-integration-after-uv14.patch](../test/modules/uv-15/core-integration-after-uv14.patch), [core-integration.patch](../test/modules/uv-15/core-integration.patch), [probe-browser.mjs.txt](../test/modules/uv-15/probe-browser.mjs.txt), [probe-http.mjs.txt](../test/modules/uv-15/probe-http.mjs.txt), [project-from-view-browser.test.mjs](../test/modules/uv-15/project-from-view-browser.test.mjs), [project-from-view.test.mjs](../test/modules/uv-15/project-from-view.test.mjs), [test_project_from_view.py](../test/modules/uv-15/test_project_from_view.py)，另有 3 个文件）
- **uv-16**：[目录](../test/modules/uv-16)（[core-handoff.md](../test/modules/uv-16/core-handoff.md), [core-integration-after-uv15.patch](../test/modules/uv-16/core-integration-after-uv15.patch), [core-integration.patch](../test/modules/uv-16/core-integration.patch), [probe-browser.mjs.txt](../test/modules/uv-16/probe-browser.mjs.txt), [selection-transform.test.mjs](../test/modules/uv-16/selection-transform.test.mjs), [test_uv_transform.py](../test/modules/uv-16/test_uv_transform.py), [uv-edit-browser.test.mjs](../test/modules/uv-16/uv-edit-browser.test.mjs), [verify_http_uv_transform.mjs](../test/modules/uv-16/verify_http_uv_transform.mjs)，另有 1 个文件）

### 材质

- **mat-01**：[目录](../test/modules/mat-01)（[README.md](../test/modules/mat-01/README.md), [fixture.py](../test/modules/mat-01/fixture.py), [material-slot-http.test.mjs](../test/modules/mat-01/material-slot-http.test.mjs), [material-slots-native.test.mjs](../test/modules/mat-01/material-slots-native.test.mjs), [material-slots-ui.test.mjs](../test/modules/mat-01/material-slots-ui.test.mjs), [test_material_slots.py](../test/modules/mat-01/test_material_slots.py), [test_material_slots_guards.py](../test/modules/mat-01/test_material_slots_guards.py)）
- **mat-02**：[目录](../test/modules/mat-02)（[README.md](../test/modules/mat-02/README.md), [fixture.py](../test/modules/mat-02/fixture.py), [material-slot-activate-http.test.mjs](../test/modules/mat-02/material-slot-activate-http.test.mjs), [material-slot-activation.test.mjs](../test/modules/mat-02/material-slot-activation.test.mjs), [material-slot-native.test.mjs](../test/modules/mat-02/material-slot-native.test.mjs), [test_material_slot_activate.py](../test/modules/mat-02/test_material_slot_activate.py)）
- **mat-03**：[目录](../test/modules/mat-03)（[README.md](../test/modules/mat-03/README.md), [cross-api-activate-assign.test.mjs](../test/modules/mat-03/cross-api-activate-assign.test.mjs), [fixture.py](../test/modules/mat-03/fixture.py), [material-slot-assign-http.test.mjs](../test/modules/mat-03/material-slot-assign-http.test.mjs), [material-slot-assign-native.test.mjs](../test/modules/mat-03/material-slot-assign-native.test.mjs), [material-slot-assign.test.mjs](../test/modules/mat-03/material-slot-assign.test.mjs), [test_material_slot_assign.py](../test/modules/mat-03/test_material_slot_assign.py)）
- **mat-04**：[目录](../test/modules/mat-04)（[README.md](../test/modules/mat-04/README.md), [material-slot-edit.test.mjs](../test/modules/mat-04/material-slot-edit.test.mjs)）
- **mat-05**：[目录](../test/modules/mat-05)（[README.md](../test/modules/mat-05/README.md), [material-solid-http.test.mjs](../test/modules/mat-05/material-solid-http.test.mjs), [material-solid-native.test.mjs](../test/modules/mat-05/material-solid-native.test.mjs), [solid-material-entry.test.mjs](../test/modules/mat-05/solid-material-entry.test.mjs), [solid-material-layout.test.mjs](../test/modules/mat-05/solid-material-layout.test.mjs), [test_material_display.py](../test/modules/mat-05/test_material_display.py), [visual-fixture.py](../test/modules/mat-05/visual-fixture.py)）
- **mat-06**：[目录](../test/modules/mat-06)（[README.md](../test/modules/mat-06/README.md), [cross-api-create-assign-display.test.mjs](../test/modules/mat-06/cross-api-create-assign-display.test.mjs), [fixture.py](../test/modules/mat-06/fixture.py), [material-slot-create-http.test.mjs](../test/modules/mat-06/material-slot-create-http.test.mjs), [material-slot-create-native.test.mjs](../test/modules/mat-06/material-slot-create-native.test.mjs), [material-slot-create.test.mjs](../test/modules/mat-06/material-slot-create.test.mjs), [test_material_slot_create.py](../test/modules/mat-06/test_material_slot_create.py)）
- **mat-07**：[目录](../test/modules/mat-07)（[README.md](../test/modules/mat-07/README.md), [cross-api-create-assign-reopen-color.test.mjs](../test/modules/mat-07/cross-api-create-assign-reopen-color.test.mjs), [fixture.py](../test/modules/mat-07/fixture.py), [material-slot-color-http.test.mjs](../test/modules/mat-07/material-slot-color-http.test.mjs), [material-slot-color-native.test.mjs](../test/modules/mat-07/material-slot-color-native.test.mjs), [material-slot-color.test.mjs](../test/modules/mat-07/material-slot-color.test.mjs), [test_material_slot_color.py](../test/modules/mat-07/test_material_slot_color.py)）
- **mat-08**：[目录](../test/modules/mat-08)（[README.md](../test/modules/mat-08/README.md), [fixture.py](../test/modules/mat-08/fixture.py), [material-slot-faces-http.test.mjs](../test/modules/mat-08/material-slot-faces-http.test.mjs), [material-slot-faces-native.test.mjs](../test/modules/mat-08/material-slot-faces-native.test.mjs), [material-slot-selection.test.mjs](../test/modules/mat-08/material-slot-selection.test.mjs), [test_material_slot_faces.py](../test/modules/mat-08/test_material_slot_faces.py)）
- **mat-09**：[目录](../test/modules/mat-09)（[README.md](../test/modules/mat-09/README.md), [fixture.py](../test/modules/mat-09/fixture.py), [material-slot-attach-http.test.mjs](../test/modules/mat-09/material-slot-attach-http.test.mjs), [material-slot-attach-native.test.mjs](../test/modules/mat-09/material-slot-attach-native.test.mjs), [material-slot-attach.test.mjs](../test/modules/mat-09/material-slot-attach.test.mjs), [panel-mat06.fixture.vue](../test/modules/mat-09/panel-mat06.fixture.vue), [panel-mat08.fixture.vue](../test/modules/mat-09/panel-mat08.fixture.vue), [panel-patch.fixture.txt](../test/modules/mat-09/panel-patch.fixture.txt)，另有 1 个文件）
- **mat-10**：[目录](../test/modules/mat-10)（[README.md](../test/modules/mat-10/README.md), [fixture.py](../test/modules/mat-10/fixture.py), [material-slot-remove-http.test.mjs](../test/modules/mat-10/material-slot-remove-http.test.mjs), [material-slot-remove-native.test.mjs](../test/modules/mat-10/material-slot-remove-native.test.mjs), [material-slot-remove.test.mjs](../test/modules/mat-10/material-slot-remove.test.mjs), [probe_remove.py](../test/modules/mat-10/probe_remove.py), [test_material_slot_remove.py](../test/modules/mat-10/test_material_slot_remove.py)）
- **mat-11**：[目录](../test/modules/mat-11)（[README.md](../test/modules/mat-11/README.md), [fixture.py](../test/modules/mat-11/fixture.py), [material-slot-rename-http.test.mjs](../test/modules/mat-11/material-slot-rename-http.test.mjs), [material-slot-rename-native.test.mjs](../test/modules/mat-11/material-slot-rename-native.test.mjs), [material-slot-rename.test.mjs](../test/modules/mat-11/material-slot-rename.test.mjs), [test_material_slot_rename.py](../test/modules/mat-11/test_material_slot_rename.py)）
- **mat-12**：[目录](../test/modules/mat-12)（[README.md](../test/modules/mat-12/README.md), [context-surface.test.mjs](../test/modules/mat-12/context-surface.test.mjs)）
- **mat-13**：[目录](../test/modules/mat-13)（[README.md](../test/modules/mat-13/README.md), [evaluated-http.test.mjs](../test/modules/mat-13/evaluated-http.test.mjs), [fixture.py](../test/modules/mat-13/fixture.py)）
- **mat-14**：[目录](../test/modules/mat-14)（[README.md](../test/modules/mat-14/README.md), [fixture.py](../test/modules/mat-14/fixture.py), [material-slot-move-http.test.mjs](../test/modules/mat-14/material-slot-move-http.test.mjs), [material-slot-move-native.test.mjs](../test/modules/mat-14/material-slot-move-native.test.mjs), [material-slot-move.test.mjs](../test/modules/mat-14/material-slot-move.test.mjs), [probe_move.py](../test/modules/mat-14/probe_move.py), [test_material_slot_move.py](../test/modules/mat-14/test_material_slot_move.py)）
- **mat-15**：[目录](../test/modules/mat-15)（[README.md](../test/modules/mat-15/README.md), [fixture.py](../test/modules/mat-15/fixture.py), [material-slot-link-mode-http.test.mjs](../test/modules/mat-15/material-slot-link-mode-http.test.mjs), [material-slot-link-mode-native.test.mjs](../test/modules/mat-15/material-slot-link-mode-native.test.mjs), [material-slot-link-mode.test.mjs](../test/modules/mat-15/material-slot-link-mode.test.mjs), [test_material_slot_link_mode.py](../test/modules/mat-15/test_material_slot_link_mode.py)）
- **mat-16**：[目录](../test/modules/mat-16)（[README.md](../test/modules/mat-16/README.md), [fixture.py](../test/modules/mat-16/fixture.py), [material-slot-empty-add-http.test.mjs](../test/modules/mat-16/material-slot-empty-add-http.test.mjs), [material-slot-empty-add.test.mjs](../test/modules/mat-16/material-slot-empty-add.test.mjs), [material-slot-empty-native.test.mjs](../test/modules/mat-16/material-slot-empty-native.test.mjs), [probe_empty.py](../test/modules/mat-16/probe_empty.py), [test_empty_material_slot.py](../test/modules/mat-16/test_empty_material_slot.py)）
- **mat-17**：[目录](../test/modules/mat-17)（[README.md](../test/modules/mat-17/README.md), [fixture.py](../test/modules/mat-17/fixture.py), [material-bind-app.test.mjs](../test/modules/mat-17/material-bind-app.test.mjs), [material-slot-bind-http.test.mjs](../test/modules/mat-17/material-slot-bind-http.test.mjs), [material-slot-bind-native.test.mjs](../test/modules/mat-17/material-slot-bind-native.test.mjs), [material-slot-bind.test.mjs](../test/modules/mat-17/material-slot-bind.test.mjs), [test_material_slot_bind.py](../test/modules/mat-17/test_material_slot_bind.py)）
- **mat-18**：[目录](../test/modules/mat-18)（[README.md](../test/modules/mat-18/README.md), [fault_after_binding.py](../test/modules/mat-18/fault_after_binding.py), [fixture.py](../test/modules/mat-18/fixture.py), [material-create-bind-app.test.mjs](../test/modules/mat-18/material-create-bind-app.test.mjs), [material-slot-create-bind-http.test.mjs](../test/modules/mat-18/material-slot-create-bind-http.test.mjs), [material-slot-create-bind-native.test.mjs](../test/modules/mat-18/material-slot-create-bind-native.test.mjs), [material-slot-create-bind.test.mjs](../test/modules/mat-18/material-slot-create-bind.test.mjs), [test_material_slot_create_bind.py](../test/modules/mat-18/test_material_slot_create_bind.py)）
- **mat-19**：[目录](../test/modules/mat-19)（[README.md](../test/modules/mat-19/README.md), [budget-domain.py](../test/modules/mat-19/budget-domain.py), [evaluated-http.test.mjs](../test/modules/mat-19/evaluated-http.test.mjs), [fixture.py](../test/modules/mat-19/fixture.py)）
- **mat-20**：[目录](../test/modules/mat-20)（[material-texture-browser.test.mjs](../test/modules/mat-20/material-texture-browser.test.mjs), [material-texture-layout.test.mjs](../test/modules/mat-20/material-texture-layout.test.mjs), [material-textures-native.test.mjs](../test/modules/mat-20/material-textures-native.test.mjs), [verify_native_material_textures.py](../test/modules/mat-20/verify_native_material_textures.py)）
- **mat-20-core**：[目录](../test/modules/mat-20-core)（[material-texture-views.test.mjs](../test/modules/mat-20-core/material-texture-views.test.mjs)）
- **mat-21**：[目录](../test/modules/mat-21)（[base-color-texture-native.test.mjs](../test/modules/mat-21/base-color-texture-native.test.mjs), [verify_native_base_color_texture.py](../test/modules/mat-21/verify_native_base_color_texture.py)）
- **mat-21-ui**：[目录](../test/modules/mat-21-ui)（[base-color-texture-contract.test.mjs](../test/modules/mat-21-ui/base-color-texture-contract.test.mjs), [texture-staging.test.mjs](../test/modules/mat-21-ui/texture-staging.test.mjs)）
- **mat-ui-01**：[目录](../test/modules/mat-ui-01)（[README.md](../test/modules/mat-ui-01/README.md), [material-ui-fidelity.test.mjs](../test/modules/mat-ui-01/material-ui-fidelity.test.mjs)）

### 修改器

- **mod-01**：[目录](../test/modules/mod-01)（[chrome_reversed.py](../test/modules/mod-01/chrome_reversed.py), [native_clipping.py](../test/modules/mod-01/native_clipping.py), [native_evaluation.py](../test/modules/mod-01/native_evaluation.py), [native_reject.py](../test/modules/mod-01/native_reject.py)）
- **mod-02**：[目录](../test/modules/mod-02)（[empty_fixture.py](../test/modules/mod-02/empty_fixture.py), [native_dependency.py](../test/modules/mod-02/native_dependency.py), [native_operand.py](../test/modules/mod-02/native_operand.py), [native_order.py](../test/modules/mod-02/native_order.py), [reject-empty.test.mjs](../test/modules/mod-02/reject-empty.test.mjs)）
- **mod-03**：[目录](../test/modules/mod-03)（[mirror-reorder.test.mjs](../test/modules/mod-03/mirror-reorder.test.mjs)）
- **mod-04**：[目录](../test/modules/mod-04)（[fixture.py](../test/modules/mod-04/fixture.py)）
- **mod-05**：[目录](../test/modules/mod-05)（[fixture.py](../test/modules/mod-05/fixture.py), [native-bevel.py](../test/modules/mod-05/native-bevel.py)）
- **mod-06**：[目录](../test/modules/mod-06)（[fixture.py](../test/modules/mod-06/fixture.py), [native-array.py](../test/modules/mod-06/native-array.py)）
- **mod-07**：[目录](../test/modules/mod-07)（[fixture.py](../test/modules/mod-07/fixture.py), [native-subdivision.py](../test/modules/mod-07/native-subdivision.py)）
- **mod-08**：[目录](../test/modules/mod-08)（[fixture.py](../test/modules/mod-08/fixture.py), [native-triangulate.py](../test/modules/mod-08/native-triangulate.py)）
- **mod-09**：[目录](../test/modules/mod-09)（[fixture.py](../test/modules/mod-09/fixture.py), [mixed-stack.test.mjs](../test/modules/mod-09/mixed-stack.test.mjs)）
- **mod-10**：[目录](../test/modules/mod-10)（[fixture.py](../test/modules/mod-10/fixture.py), [weld.test.mjs](../test/modules/mod-10/weld.test.mjs)）
- **mod-11**：[目录](../test/modules/mod-11)（[edge-split.test.mjs](../test/modules/mod-11/edge-split.test.mjs), [fixture.py](../test/modules/mod-11/fixture.py)）
- **mod-12**：[目录](../test/modules/mod-12)（[fixture.py](../test/modules/mod-12/fixture.py), [planar-decimate.test.mjs](../test/modules/mod-12/planar-decimate.test.mjs)）
- **mod-13**：[目录](../test/modules/mod-13)（[bevel-limit-ui.test.mjs](../test/modules/mod-13/bevel-limit-ui.test.mjs), [bevel-limit-vertices.test.mjs](../test/modules/mod-13/bevel-limit-vertices.test.mjs), [bevel-limit.test.mjs](../test/modules/mod-13/bevel-limit.test.mjs), [fixture.py](../test/modules/mod-13/fixture.py), [vertices-fixture.py](../test/modules/mod-13/vertices-fixture.py)）
- **mod-14**：[目录](../test/modules/mod-14)（[bevel-amount.test.mjs](../test/modules/mod-14/bevel-amount.test.mjs), [bevel-measure-ui.test.mjs](../test/modules/mod-14/bevel-measure-ui.test.mjs), [fixture.py](../test/modules/mod-14/fixture.py)）
- **mod-15**：[目录](../test/modules/mod-15)（[bevel-detail-ui.test.mjs](../test/modules/mod-15/bevel-detail-ui.test.mjs), [bevel-profile.test.mjs](../test/modules/mod-15/bevel-profile.test.mjs), [profile-fixture.py](../test/modules/mod-15/profile-fixture.py)）
- **mod-16**：[目录](../test/modules/mod-16)（[modifier-stack-notice.test.mjs](../test/modules/mod-16/modifier-stack-notice.test.mjs), [modifier-stack-order.test.mjs](../test/modules/mod-16/modifier-stack-order.test.mjs), [modifier-stack-ui.test.mjs](../test/modules/mod-16/modifier-stack-ui.test.mjs), [stack-order-fixture.py](../test/modules/mod-16/stack-order-fixture.py)）
- **mod-17**：[目录](../test/modules/mod-17)（[bevel-vertex-group.test.mjs](../test/modules/mod-17/bevel-vertex-group.test.mjs), [bevel-vgroup.test.mjs](../test/modules/mod-17/bevel-vgroup.test.mjs), [fixture.py](../test/modules/mod-17/fixture.py), [probe_vertex_invert_amount.py](../test/modules/mod-17/probe_vertex_invert_amount.py), [test_bevel_vgroup.py](../test/modules/mod-17/test_bevel_vgroup.py)）

### 物理

- **phy-01**：[目录](../test/modules/phy-01)（[native-rigidbody.py](../test/modules/phy-01/native-rigidbody.py), [native-rigidbody.test.mjs](../test/modules/phy-01/native-rigidbody.test.mjs)）
- **phy-02**：[目录](../test/modules/phy-02)（[native-constraint.py](../test/modules/phy-02/native-constraint.py), [native-constraint.test.mjs](../test/modules/phy-02/native-constraint.test.mjs)）
- **phy-03**：[目录](../test/modules/phy-03)（[frame-batch.test.mjs](../test/modules/phy-03/frame-batch.test.mjs), [native-drop-fixture.py](../test/modules/phy-03/native-drop-fixture.py), [native_scheduler_e2e.py](../test/modules/phy-03/native_scheduler_e2e.py), [test_frame_batch.py](../test/modules/phy-03/test_frame_batch.py)）
- **phy-04**：[目录](../test/modules/phy-04)（[native-pose-service.py](../test/modules/phy-04/native-pose-service.py), [native-timeline.test.mjs](../test/modules/phy-04/native-timeline.test.mjs), [playback.test.mjs](../test/modules/phy-04/playback.test.mjs)）

### 参考图

- **ref-01**：[目录](../test/modules/ref-01)（[core-handoff.md](../test/modules/ref-01/core-handoff.md), [core-integration-after-mesh47.patch](../test/modules/ref-01/core-integration-after-mesh47.patch), [core-integration.patch](../test/modules/ref-01/core-integration.patch), [native-http-result.json](../test/modules/ref-01/native-http-result.json), [probe-browser.mjs.txt](../test/modules/ref-01/probe-browser.mjs.txt), [reference-fixture.png](../test/modules/ref-01/reference-fixture.png), [reference-image-browser.test.mjs](../test/modules/ref-01/reference-image-browser.test.mjs), [reference-image-ui.test.mjs](../test/modules/ref-01/reference-image-ui.test.mjs)，另有 2 个文件）
- **ref-02**：[目录](../test/modules/ref-02)（[core-handoff.md](../test/modules/ref-02/core-handoff.md), [core-integration-after-ref01-combined.patch](../test/modules/ref-02/core-integration-after-ref01-combined.patch), [core-integration-after-ref01.patch](../test/modules/ref-02/core-integration-after-ref01.patch), [native-http-result.json](../test/modules/ref-02/native-http-result.json), [probe-browser.mjs.txt](../test/modules/ref-02/probe-browser.mjs.txt), [reference-colors.png](../test/modules/ref-02/reference-colors.png), [reference-image-layer.test.mjs](../test/modules/ref-02/reference-image-layer.test.mjs), [reference-image-viewport-browser.test.mjs](../test/modules/ref-02/reference-image-viewport-browser.test.mjs)，另有 6 个文件）
- **ref-03**：[目录](../test/modules/ref-03)（[core-handoff.md](../test/modules/ref-03/core-handoff.md), [core-integration-after-ref02-combined.patch](../test/modules/ref-03/core-integration-after-ref02-combined.patch), [core-integration-after-ref02.patch](../test/modules/ref-03/core-integration-after-ref02.patch), [native-http-result.json](../test/modules/ref-03/native-http-result.json), [probe-browser.mjs.txt](../test/modules/ref-03/probe-browser.mjs.txt), [reference-colors.png](../test/modules/ref-03/reference-colors.png), [reference-image-pick-browser.test.mjs](../test/modules/ref-03/reference-image-pick-browser.test.mjs), [reference-image-pick.test.mjs](../test/modules/ref-03/reference-image-pick.test.mjs)，另有 6 个文件）

### 导入导出

- **io-01**：[目录](../test/modules/io-01)（[core-handoff.md](../test/modules/io-01/core-handoff.md), [core-integration.patch](../test/modules/io-01/core-integration.patch), [cross-scene-result.json](../test/modules/io-01/cross-scene-result.json), [gltf-export-browser.test.mjs](../test/modules/io-01/gltf-export-browser.test.mjs), [gltf-export-fixtures.mjs](../test/modules/io-01/gltf-export-fixtures.mjs), [gltf-export-ui.test.mjs](../test/modules/io-01/gltf-export-ui.test.mjs), [native-http-result.json](../test/modules/io-01/native-http-result.json), [native-verification.md](../test/modules/io-01/native-verification.md)，另有 3 个文件）
- **io-02**：[目录](../test/modules/io-02)（[core-handoff.md](../test/modules/io-02/core-handoff.md), [core-integration-after-core61.patch](../test/modules/io-02/core-integration-after-core61.patch), [core-integration-after-io01.patch](../test/modules/io-02/core-integration-after-io01.patch), [core-integration.patch](../test/modules/io-02/core-integration.patch), [core-joint-recheck.md](../test/modules/io-02/core-joint-recheck.md), [cross-scene-result.json](../test/modules/io-02/cross-scene-result.json), [fault-result.json](../test/modules/io-02/fault-result.json), [fbx-gn-result.json](../test/modules/io-02/fbx-gn-result.json)，另有 11 个文件）

### 形态键

- **key-01**：[目录](../test/modules/key-01)（[shape-keys-native.test.mjs](../test/modules/key-01/shape-keys-native.test.mjs), [verify_native_shape_keys.py](../test/modules/key-01/verify_native_shape_keys.py)）
- **key-01-ui**：[目录](../test/modules/key-01-ui)（[shape-key-contract.test.mjs](../test/modules/key-01-ui/shape-key-contract.test.mjs)）
- **key-02**：[目录](../test/modules/key-02)（[shape-parameters-native.test.mjs](../test/modules/key-02/shape-parameters-native.test.mjs), [verify_native_shape_parameters.py](../test/modules/key-02/verify_native_shape_parameters.py)）
- **key-02-ui**：[目录](../test/modules/key-02-ui)（[shape-parameter-contract.test.mjs](../test/modules/key-02-ui/shape-parameter-contract.test.mjs)）
- **key-03**：[目录](../test/modules/key-03)（[shape-vertices-native.test.mjs](../test/modules/key-03/shape-vertices-native.test.mjs), [verify_native_shape_vertices.py](../test/modules/key-03/verify_native_shape_vertices.py)）
- **key-03-ui**：[目录](../test/modules/key-03-ui)（[shape-vertex-contract.test.mjs](../test/modules/key-03-ui/shape-vertex-contract.test.mjs)）

### 同步

- **sync-01**：[目录](../test/modules/sync-01)（[command-state.test.mjs](../test/modules/sync-01/command-state.test.mjs)）
- **sync-02**：[目录](../test/modules/sync-02)（[checkpoint-store.test.mjs](../test/modules/sync-02/checkpoint-store.test.mjs)）
- **sync-03**：[目录](../test/modules/sync-03)（[mesh-buffer.test.mjs](../test/modules/sync-03/mesh-buffer.test.mjs)）
- **sync-04**：[目录](../test/modules/sync-04)（[scene-sync.test.mjs](../test/modules/sync-04/scene-sync.test.mjs)）

### 核心辅助

- **core-05**：[目录](../test/modules/core-05)（[selection-status.test.mjs](../test/modules/core-05/selection-status.test.mjs)）
- **core-06**：[目录](../test/modules/core-06)（[route-checkpoint.test.mjs](../test/modules/core-06/route-checkpoint.test.mjs)）
- **core-07**：[目录](../test/modules/core-07)（[fixture.py](../test/modules/core-07/fixture.py), [import-diagnostics.test.mjs](../test/modules/core-07/import-diagnostics.test.mjs)）
- **core-08**：[目录](../test/modules/core-08)（[pointer-cursor-fixture.py](../test/modules/core-08/pointer-cursor-fixture.py)）
- **core-09**：[目录](../test/modules/core-09)（[fixture.py](../test/modules/core-09/fixture.py), [native-reload.test.mjs](../test/modules/core-09/native-reload.test.mjs), [rpc-frame.test.mjs](../test/modules/core-09/rpc-frame.test.mjs), [test_worker_reply.py](../test/modules/core-09/test_worker_reply.py), [worker-lifecycle.test.mjs](../test/modules/core-09/worker-lifecycle.test.mjs)）
- **core-10**：[目录](../test/modules/core-10)（[README.md](../test/modules/core-10/README.md), [fixture.py](../test/modules/core-10/fixture.py), [override-archive-http.test.mjs](../test/modules/core-10/override-archive-http.test.mjs)）
- **core-11**：[目录](../test/modules/core-11)（[mesh-write-diagnostic-native.test.mjs](../test/modules/core-11/mesh-write-diagnostic-native.test.mjs), [mesh-write-notice.test.mjs](../test/modules/core-11/mesh-write-notice.test.mjs), [test_mesh_write_diagnostic.py](../test/modules/core-11/test_mesh_write_diagnostic.py)）
- **core-12**：[目录](../test/modules/core-12)（[README.md](../test/modules/core-12/README.md), [app-extraction.mjs](../test/modules/core-12/app-extraction.mjs), [app-extraction.test.mjs](../test/modules/core-12/app-extraction.test.mjs)）
- **core-14**：[目录](../test/modules/core-14)（[CORE14-MAT17-cross-acceptance.md](../test/modules/core-14/CORE14-MAT17-cross-acceptance.md), [README.md](../test/modules/core-14/README.md), [five-peer-fixture.py](../test/modules/core-14/five-peer-fixture.py), [five-peer-http.test.mjs](../test/modules/core-14/five-peer-http.test.mjs), [fresh-local-fixture.py](../test/modules/core-14/fresh-local-fixture.py), [fresh-local-transaction-http.test.mjs](../test/modules/core-14/fresh-local-transaction-http.test.mjs), [material-preserve-http.test.mjs](../test/modules/core-14/material-preserve-http.test.mjs), [material-preserve-proof.test.mjs](../test/modules/core-14/material-preserve-proof.test.mjs)，另有 5 个文件）
- **core-object-delete**：[目录](../test/modules/core-object-delete)（[README.md](../test/modules/core-object-delete/README.md), [native-fixture.py](../test/modules/core-object-delete/native-fixture.py), [object-delete-app.test.mjs](../test/modules/core-object-delete/object-delete-app.test.mjs), [object-delete-dialog.test.mjs](../test/modules/core-object-delete/object-delete-dialog.test.mjs), [object-delete-http.test.mjs](../test/modules/core-object-delete/object-delete-http.test.mjs), [object-delete-ui-draft.test.mjs](../test/modules/core-object-delete/object-delete-ui-draft.test.mjs)）

### 界面测量

- **ui-05**：[目录](../test/modules/ui-05)（[README.md](../test/modules/ui-05/README.md), [menu.test.mjs](../test/modules/ui-05/menu.test.mjs)）
- **ui-06**：[目录](../test/modules/ui-06)（[README.md](../test/modules/ui-06/README.md), [app-review.test.mjs](../test/modules/ui-06/app-review.test.mjs), [menu-intent.test.mjs](../test/modules/ui-06/menu-intent.test.mjs), [menu.test.mjs](../test/modules/ui-06/menu.test.mjs)）
- **ui-07**：[目录](../test/modules/ui-07)（[modifier-add-menu-app.test.mjs](../test/modules/ui-07/modifier-add-menu-app.test.mjs), [modifier-add-menu.test.mjs](../test/modules/ui-07/modifier-add-menu.test.mjs), [modifier-control-layout.test.mjs](../test/modules/ui-07/modifier-control-layout.test.mjs)）
- **ui-28**：[目录](../test/modules/ui-28)（[README.md](../test/modules/ui-28/README.md)）
- **ui-29**：[目录](../test/modules/ui-29)（[README.md](../test/modules/ui-29/README.md), [actual-app-compact-result.json](../test/modules/ui-29/actual-app-compact-result.json), [actual-app-core65-reference-result.json](../test/modules/ui-29/actual-app-core65-reference-result.json), [actual-app-core68-compact-result.json](../test/modules/ui-29/actual-app-core68-compact-result.json), [actual-app-core68-reference-result.json](../test/modules/ui-29/actual-app-core68-reference-result.json), [actual-app-core68-uv-compatibility-result.json](../test/modules/ui-29/actual-app-core68-uv-compatibility-result.json), [actual-app-core68-wide-result.json](../test/modules/ui-29/actual-app-core68-wide-result.json), [actual-app-wide-result.json](../test/modules/ui-29/actual-app-wide-result.json)，另有 26 个文件）
- **ui-30**：[目录](../test/modules/ui-30)（[README.md](../test/modules/ui-30/README.md), [ui30-browser.mjs.txt](../test/modules/ui-30/ui30-browser.mjs.txt), [ui30-ordinary-retention.mjs.txt](../test/modules/ui-30/ui30-ordinary-retention.mjs.txt), [uv-workspace.test.mjs](../test/modules/ui-30/uv-workspace.test.mjs)）
- **ui-31**：[目录](../test/modules/ui-31)（[README.md](../test/modules/ui-31/README.md), [actual-browser-compact-result.json](../test/modules/ui-31/actual-browser-compact-result.json), [actual-browser-wide-result.json](../test/modules/ui-31/actual-browser-wide-result.json), [adjust-last-operation-browser.test.mjs](../test/modules/ui-31/adjust-last-operation-browser.test.mjs), [adjust-last-operation-fixtures.mjs](../test/modules/ui-31/adjust-last-operation-fixtures.mjs), [adjust-last-operation.test.mjs](../test/modules/ui-31/adjust-last-operation.test.mjs), [app-fixtures-proposal.patch](../test/modules/ui-31/app-fixtures-proposal.patch), [app-integration-after-core70.patch](../test/modules/ui-31/app-integration-after-core70.patch)，另有 20 个文件）
- **ui-32**：[目录](../test/modules/ui-32)（[area-dock-contract.test.mjs](../test/modules/ui-32/area-dock-contract.test.mjs)）
- **ui-33**：[目录](../test/modules/ui-33)（[field-contract.test.mjs](../test/modules/ui-33/field-contract.test.mjs)）
- **ui-active-camera**：[目录](../test/modules/ui-active-camera)（[selection.test.mjs](../test/modules/ui-active-camera/selection.test.mjs)）
- **ui-box-space**：[目录](../test/modules/ui-box-space)（[gesture.test.mjs](../test/modules/ui-box-space/gesture.test.mjs)）
- **ui-cube-placement**：[目录](../test/modules/ui-cube-placement)（[spec.test.mjs](../test/modules/ui-cube-placement/spec.test.mjs)）
- **ui-delete-menu**：[目录](../test/modules/ui-delete-menu)（[app-route.test.mjs](../test/modules/ui-delete-menu/app-route.test.mjs), [menu-component.test.mjs](../test/modules/ui-delete-menu/menu-component.test.mjs)）
- **ui-edge-angle**：[目录](../test/modules/ui-edge-angle)（[native-angle-check.py](../test/modules/ui-edge-angle/native-angle-check.py), [native-edge-angle-overlay.test.mjs](../test/modules/ui-edge-angle/native-edge-angle-overlay.test.mjs)）
- **ui-edge-measure**：[目录](../test/modules/ui-edge-measure)（[native-format-check.py](../test/modules/ui-edge-measure/native-format-check.py)）
- **ui-edge-menu**：[目录](../test/modules/ui-edge-menu)（[README.md](../test/modules/ui-edge-menu/README.md), [advanced-preconditions.test.mjs](../test/modules/ui-edge-menu/advanced-preconditions.test.mjs), [app-route.test.mjs](../test/modules/ui-edge-menu/app-route.test.mjs), [menu-component.test.mjs](../test/modules/ui-edge-menu/menu-component.test.mjs), [preconditions.test.mjs](../test/modules/ui-edge-menu/preconditions.test.mjs)）
- **ui-edit-add-pointer**：[目录](../test/modules/ui-edit-add-pointer)（[app-route.test.mjs](../test/modules/ui-edit-add-pointer/app-route.test.mjs), [menu-component.test.mjs](../test/modules/ui-edit-add-pointer/menu-component.test.mjs)）
- **ui-face-angle**：[目录](../test/modules/ui-face-angle)（[native-face-angle-check.py](../test/modules/ui-face-angle/native-face-angle-check.py), [native-face-angle-overlay.test.mjs](../test/modules/ui-face-angle/native-face-angle-overlay.test.mjs)）
- **ui-face-center**：[目录](../test/modules/ui-face-center)（[native-face-centers.test.mjs](../test/modules/ui-face-center/native-face-centers.test.mjs)）
- **ui-face-measure**：[目录](../test/modules/ui-face-measure)（[native-area-format-check.py](../test/modules/ui-face-measure/native-area-format-check.py), [native-face-area-overlay.test.mjs](../test/modules/ui-face-measure/native-face-area-overlay.test.mjs)）
- **ui-face-menu**：[目录](../test/modules/ui-face-menu)（[app-route.test.mjs](../test/modules/ui-face-menu/app-route.test.mjs), [convex-hull-preconditions.test.mjs](../test/modules/ui-face-menu/convex-hull-preconditions.test.mjs), [intersect-preconditions.test.mjs](../test/modules/ui-face-menu/intersect-preconditions.test.mjs), [menu-component.test.mjs](../test/modules/ui-face-menu/menu-component.test.mjs), [preconditions.test.mjs](../test/modules/ui-face-menu/preconditions.test.mjs)）
- **ui-g-draft-markers**：[目录](../test/modules/ui-g-draft-markers)（[native-g-draft-markers.test.mjs](../test/modules/ui-g-draft-markers/native-g-draft-markers.test.mjs)）
- **ui-g-move-history**：[目录](../test/modules/ui-g-move-history)（[native-g-move-history.test.mjs](../test/modules/ui-g-move-history/native-g-move-history.test.mjs)）
- **ui-grouped-collection**：[目录](../test/modules/ui-grouped-collection)（[selection.test.mjs](../test/modules/ui-grouped-collection/selection.test.mjs)）
- **ui-hover-linked**：[目录](../test/modules/ui-hover-linked)（[app-route.test.mjs](../test/modules/ui-hover-linked/app-route.test.mjs), [linked-pick.test.mjs](../test/modules/ui-hover-linked/linked-pick.test.mjs), [viewport-hover.test.mjs](../test/modules/ui-hover-linked/viewport-hover.test.mjs)）
- **ui-key-context**：[目录](../test/modules/ui-key-context)（[keyboard-scope.test.mjs](../test/modules/ui-key-context/keyboard-scope.test.mjs)）
- **ui-live-edge-length**：[目录](../test/modules/ui-live-edge-length)（[native-live-edge-length.test.mjs](../test/modules/ui-live-edge-length/native-live-edge-length.test.mjs)）
- **ui-loop-cancel**：[目录](../test/modules/ui-loop-cancel)（[app-loop.test.mjs](../test/modules/ui-loop-cancel/app-loop.test.mjs), [keyboard-loop.test.mjs](../test/modules/ui-loop-cancel/keyboard-loop.test.mjs), [viewport-loop.test.mjs](../test/modules/ui-loop-cancel/viewport-loop.test.mjs)）
- **ui-merge-menu**：[目录](../test/modules/ui-merge-menu)（[README.md](../test/modules/ui-merge-menu/README.md), [app-route.test.mjs](../test/modules/ui-merge-menu/app-route.test.mjs), [menu-component.test.mjs](../test/modules/ui-merge-menu/menu-component.test.mjs)）
- **ui-mesh-indices**：[目录](../test/modules/ui-mesh-indices)（[native-element-index-check.py](../test/modules/ui-mesh-indices/native-element-index-check.py), [native-element-index-overlay.test.mjs](../test/modules/ui-mesh-indices/native-element-index-overlay.test.mjs)）
- **ui-mode-pie**：[目录](../test/modules/ui-mode-pie)（[app-route.test.mjs](../test/modules/ui-mode-pie/app-route.test.mjs)）
- **ui-object-box**：[目录](../test/modules/ui-object-box)（[scope.test.mjs](../test/modules/ui-object-box/scope.test.mjs)）
- **ui-object-circle**：[目录](../test/modules/ui-object-circle)（[scope.test.mjs](../test/modules/ui-object-circle/scope.test.mjs)）
- **ui-object-context**：[目录](../test/modules/ui-object-context)（[README.md](../test/modules/ui-object-context/README.md), [app-route.test.mjs](../test/modules/ui-object-context/app-route.test.mjs), [menu-component.test.mjs](../test/modules/ui-object-context/menu-component.test.mjs), [menu-model.test.mjs](../test/modules/ui-object-context/menu-model.test.mjs)）
- **ui-object-grouped**：[目录](../test/modules/ui-object-grouped)（[selection.test.mjs](../test/modules/ui-object-grouped/selection.test.mjs)）
- **ui-object-lasso**：[目录](../test/modules/ui-object-lasso)（[scope.test.mjs](../test/modules/ui-object-lasso/scope.test.mjs)）
- **ui-object-mirror-select**：[目录](../test/modules/ui-object-mirror-select)（[selection.test.mjs](../test/modules/ui-object-mirror-select/selection.test.mjs)）
- **ui-object-pattern**：[目录](../test/modules/ui-object-pattern)（[selection.test.mjs](../test/modules/ui-object-pattern/selection.test.mjs)）
- **ui-pivot-pie**：[目录](../test/modules/ui-pivot-pie)（[README.md](../test/modules/ui-pivot-pie/README.md), [app-route.test.mjs](../test/modules/ui-pivot-pie/app-route.test.mjs), [menu-component.test.mjs](../test/modules/ui-pivot-pie/menu-component.test.mjs)）
- **ui-select-linked-data**：[目录](../test/modules/ui-select-linked-data)（[selection.test.mjs](../test/modules/ui-select-linked-data/selection.test.mjs)）
- **ui-select-linked-material**：[目录](../test/modules/ui-select-linked-material)（[selection.test.mjs](../test/modules/ui-select-linked-material/selection.test.mjs)）
- **ui-select-type**：[目录](../test/modules/ui-select-type)（[selection.test.mjs](../test/modules/ui-select-type/selection.test.mjs)）
- **ui-similar-menu**：[目录](../test/modules/ui-similar-menu)（[app-route.test.mjs](../test/modules/ui-similar-menu/app-route.test.mjs), [menu-component.test.mjs](../test/modules/ui-similar-menu/menu-component.test.mjs)）
- **ui-vertex-crease-overlay**：[目录](../test/modules/ui-vertex-crease-overlay)（[native-vertex-crease-overlay.test.mjs](../test/modules/ui-vertex-crease-overlay/native-vertex-crease-overlay.test.mjs)）
- **ui-vertex-menu**：[目录](../test/modules/ui-vertex-menu)（[app-route.test.mjs](../test/modules/ui-vertex-menu/app-route.test.mjs), [menu-component.test.mjs](../test/modules/ui-vertex-menu/menu-component.test.mjs), [preconditions.test.mjs](../test/modules/ui-vertex-menu/preconditions.test.mjs)）
- **ui-view-pie**：[目录](../test/modules/ui-view-pie)（[app-route.test.mjs](../test/modules/ui-view-pie/app-route.test.mjs), [menu-component.test.mjs](../test/modules/ui-view-pie/menu-component.test.mjs)）

### 其他

- **circle-select**：[目录](../test/modules/circle-select)（[README.md](../test/modules/circle-select/README.md), [actual-circle-ui.test.mjs](../test/modules/circle-select/actual-circle-ui.test.mjs), [circle-select.test.mjs](../test/modules/circle-select/circle-select.test.mjs), [optimized.test.mjs](../test/modules/circle-select/optimized.test.mjs)）
- **lasso-select**：[目录](../test/modules/lasso-select)（[README.md](../test/modules/lasso-select/README.md), [actual-lasso-ui.test.mjs](../test/modules/lasso-select/actual-lasso-ui.test.mjs), [lasso-select.test.mjs](../test/modules/lasso-select/lasso-select.test.mjs)）
- **qa-06**：[目录](../test/modules/qa-06)（[README.md](../test/modules/qa-06/README.md), [app-source-integrity.test.mjs](../test/modules/qa-06/app-source-integrity.test.mjs)）
- **qa-08**：[目录](../test/modules/qa-08)（[README.md](../test/modules/qa-08/README.md), [runner.test.mjs](../test/modules/qa-08/runner.test.mjs)）
- **qa-09**：[目录](../test/modules/qa-09)（[README.md](../test/modules/qa-09/README.md), [integration.test.mjs](../test/modules/qa-09/integration.test.mjs), [native_fixture.py](../test/modules/qa-09/native_fixture.py)）
- **qa-10**：[目录](../test/modules/qa-10)（[README.md](../test/modules/qa-10/README.md), [integration.test.mjs](../test/modules/qa-10/integration.test.mjs), [native_fixture.py](../test/modules/qa-10/native_fixture.py)）
- **qa-11**：[目录](../test/modules/qa-11)（[README.md](../test/modules/qa-11/README.md), [integration.test.mjs](../test/modules/qa-11/integration.test.mjs), [native_fixture.py](../test/modules/qa-11/native_fixture.py)）
- **qa-12**：[目录](../test/modules/qa-12)（[README.md](../test/modules/qa-12/README.md), [integration.test.mjs](../test/modules/qa-12/integration.test.mjs), [native_fixture.py](../test/modules/qa-12/native_fixture.py)）
- **qa-13**：[目录](../test/modules/qa-13)（[README.md](../test/modules/qa-13/README.md), [integration.test.mjs](../test/modules/qa-13/integration.test.mjs), [native_fixture.py](../test/modules/qa-13/native_fixture.py)）
- **qa-14**：[目录](../test/modules/qa-14)（[README.md](../test/modules/qa-14/README.md), [integration.test.mjs](../test/modules/qa-14/integration.test.mjs), [native_fixture.py](../test/modules/qa-14/native_fixture.py)）
- **qa-15**：[目录](../test/modules/qa-15)（[README.md](../test/modules/qa-15/README.md), [integration.test.mjs](../test/modules/qa-15/integration.test.mjs), [native_fixture.py](../test/modules/qa-15/native_fixture.py)）
- **qa-16**：[目录](../test/modules/qa-16)（[README.md](../test/modules/qa-16/README.md), [integration.test.mjs](../test/modules/qa-16/integration.test.mjs), [native_fixture.py](../test/modules/qa-16/native_fixture.py)）
- **qa-17**：[目录](../test/modules/qa-17)（[integration.test.mjs](../test/modules/qa-17/integration.test.mjs), [native_fixture.py](../test/modules/qa-17/native_fixture.py)）
- **qa-18**：[目录](../test/modules/qa-18)（[integration.test.mjs](../test/modules/qa-18/integration.test.mjs), [native_fixture.py](../test/modules/qa-18/native_fixture.py)）
- **qa-19**：[目录](../test/modules/qa-19)（[integration.test.mjs](../test/modules/qa-19/integration.test.mjs), [native_fixture.py](../test/modules/qa-19/native_fixture.py)）
- **qa-20**：[目录](../test/modules/qa-20)（[integration.test.mjs](../test/modules/qa-20/integration.test.mjs), [native_fixture.py](../test/modules/qa-20/native_fixture.py)）
- **qa-21**：[目录](../test/modules/qa-21)（[integration.test.mjs](../test/modules/qa-21/integration.test.mjs), [native_fixture.py](../test/modules/qa-21/native_fixture.py)）
- **qa-22**：[目录](../test/modules/qa-22)（[integration.test.mjs](../test/modules/qa-22/integration.test.mjs), [native_fixture.py](../test/modules/qa-22/native_fixture.py)）
- **qa-23**：[目录](../test/modules/qa-23)（[integration.test.mjs](../test/modules/qa-23/integration.test.mjs), [native_fixture.py](../test/modules/qa-23/native_fixture.py)）
- **qa-24**：[目录](../test/modules/qa-24)（[integration.test.mjs](../test/modules/qa-24/integration.test.mjs), [native_fixture.py](../test/modules/qa-24/native_fixture.py)）
- **qa-25**：[目录](../test/modules/qa-25)（[integration.test.mjs](../test/modules/qa-25/integration.test.mjs), [native_fixture.py](../test/modules/qa-25/native_fixture.py)）
- **qa-26**：[目录](../test/modules/qa-26)（[integration.test.mjs](../test/modules/qa-26/integration.test.mjs), [native_fixture.py](../test/modules/qa-26/native_fixture.py)）
- **qa-27**：[目录](../test/modules/qa-27)（[integration.test.mjs](../test/modules/qa-27/integration.test.mjs), [native_fixture.py](../test/modules/qa-27/native_fixture.py)）
- **qa-28**：[目录](../test/modules/qa-28)（[integration.test.mjs](../test/modules/qa-28/integration.test.mjs), [native_fixture.py](../test/modules/qa-28/native_fixture.py)）
- **qa-29**：[目录](../test/modules/qa-29)（[integration.test.mjs](../test/modules/qa-29/integration.test.mjs), [native_fixture.py](../test/modules/qa-29/native_fixture.py)）
- **qa-30**：[目录](../test/modules/qa-30)（[integration.test.mjs](../test/modules/qa-30/integration.test.mjs), [native_fixture.py](../test/modules/qa-30/native_fixture.py)）
- **qa-31**：[目录](../test/modules/qa-31)（[integration.test.mjs](../test/modules/qa-31/integration.test.mjs), [native_fixture.py](../test/modules/qa-31/native_fixture.py)）
- **qa-32**：[目录](../test/modules/qa-32)（[README.md](../test/modules/qa-32/README.md), [integration.test.mjs](../test/modules/qa-32/integration.test.mjs), [native_fixture.py](../test/modules/qa-32/native_fixture.py)）
- **qa-33**：[目录](../test/modules/qa-33)（[README.md](../test/modules/qa-33/README.md), [integration.test.mjs](../test/modules/qa-33/integration.test.mjs), [native_fixture.py](../test/modules/qa-33/native_fixture.py)）
- **qa-34**：[目录](../test/modules/qa-34)（[README.md](../test/modules/qa-34/README.md), [integration.test.mjs](../test/modules/qa-34/integration.test.mjs), [native_fixture.py](../test/modules/qa-34/native_fixture.py)）
- **qa-35**：[目录](../test/modules/qa-35)（[README.md](../test/modules/qa-35/README.md), [integration.test.mjs](../test/modules/qa-35/integration.test.mjs), [native_fixture.py](../test/modules/qa-35/native_fixture.py)）
- **qa-36**：[目录](../test/modules/qa-36)（[README.md](../test/modules/qa-36/README.md), [integration.test.mjs](../test/modules/qa-36/integration.test.mjs), [native_fixture.py](../test/modules/qa-36/native_fixture.py)）
- **qa-37**：[目录](../test/modules/qa-37)（[README.md](../test/modules/qa-37/README.md), [integration.test.mjs](../test/modules/qa-37/integration.test.mjs), [native_fixture.py](../test/modules/qa-37/native_fixture.py)）
- **qa-38**：[目录](../test/modules/qa-38)（[README.md](../test/modules/qa-38/README.md), [integration.test.mjs](../test/modules/qa-38/integration.test.mjs), [native_fixture.py](../test/modules/qa-38/native_fixture.py)）
- **qa-39**：[目录](../test/modules/qa-39)（[README.md](../test/modules/qa-39/README.md), [integration.test.mjs](../test/modules/qa-39/integration.test.mjs), [native_fixture.py](../test/modules/qa-39/native_fixture.py)）
- **qa-40**：[目录](../test/modules/qa-40)（[README.md](../test/modules/qa-40/README.md), [integration.test.mjs](../test/modules/qa-40/integration.test.mjs), [native_fixture.py](../test/modules/qa-40/native_fixture.py)）
- **qa-41**：[目录](../test/modules/qa-41)（[README.md](../test/modules/qa-41/README.md), [integration.test.mjs](../test/modules/qa-41/integration.test.mjs), [native_fixture.py](../test/modules/qa-41/native_fixture.py)）
- **qa-42**：[目录](../test/modules/qa-42)（[README.md](../test/modules/qa-42/README.md), [integration.test.mjs](../test/modules/qa-42/integration.test.mjs), [native_fixture.py](../test/modules/qa-42/native_fixture.py)）
- **qa-43**：[目录](../test/modules/qa-43)（[README.md](../test/modules/qa-43/README.md), [integration.test.mjs](../test/modules/qa-43/integration.test.mjs), [native_fixture.py](../test/modules/qa-43/native_fixture.py)）
- **qa-44**：[目录](../test/modules/qa-44)（[README.md](../test/modules/qa-44/README.md), [integration.test.mjs](../test/modules/qa-44/integration.test.mjs), [native_fixture.py](../test/modules/qa-44/native_fixture.py)）
- **qa-45**：[目录](../test/modules/qa-45)（[README.md](../test/modules/qa-45/README.md), [integration.test.mjs](../test/modules/qa-45/integration.test.mjs), [native_fixture.py](../test/modules/qa-45/native_fixture.py)）
- **qa-46**：[目录](../test/modules/qa-46)（[README.md](../test/modules/qa-46/README.md), [integration.test.mjs](../test/modules/qa-46/integration.test.mjs), [native_fixture.py](../test/modules/qa-46/native_fixture.py)）
- **qa-47**：[目录](../test/modules/qa-47)（[README.md](../test/modules/qa-47/README.md), [integration.test.mjs](../test/modules/qa-47/integration.test.mjs), [native_fixture.py](../test/modules/qa-47/native_fixture.py)）
- **qa-48**：[目录](../test/modules/qa-48)（[README.md](../test/modules/qa-48/README.md), [integration.test.mjs](../test/modules/qa-48/integration.test.mjs), [native_fixture.py](../test/modules/qa-48/native_fixture.py)）
- **sculpt-01**：[目录](../test/modules/sculpt-01)（[README.md](../test/modules/sculpt-01/README.md), [context-poll-matrix.py](../test/modules/sculpt-01/context-poll-matrix.py), [context-poll-matrix.test.mjs](../test/modules/sculpt-01/context-poll-matrix.test.mjs), [native-probe.test.mjs](../test/modules/sculpt-01/native-probe.test.mjs), [native_probe.py](../test/modules/sculpt-01/native_probe.py), [screen-context.test.mjs](../test/modules/sculpt-01/screen-context.test.mjs), [screen_context_probe.py](../test/modules/sculpt-01/screen_context_probe.py)）
- **view-02**：[目录](../test/modules/view-02)（[edit-pick-depth.test.mjs](../test/modules/view-02/edit-pick-depth.test.mjs)）
- **view-03**：[目录](../test/modules/view-03)（[geometry-adapter.test.mjs](../test/modules/view-03/geometry-adapter.test.mjs)）
- **view-04**：[目录](../test/modules/view-04)（[pose-contract.test.mjs](../test/modules/view-04/pose-contract.test.mjs)）

## 使用建议

- 先读根目录 [README](../README.md) 了解入口，再按功能进入本索引。
- 需要完整历史说明时读 [README 详细内容](readme-details.md)；需要安全边界时读 [网页建模快捷键与适用范围](网页建模快捷键与适用范围.md)。
- 新增叶模块必须在自己的目录附测试与文档，不要把细节重新塞回根目录 README。

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
