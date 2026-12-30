# Blender Link 模块与文档索引


> 该索引集中列出代码叶模块、测试目录、覆盖交接和任务文档。根目录 README 只放大模块入口；叶模块的行为细节以代码、测试和专项文档为准。


## 当前基线


- 主线基线：`fff2da3`（DOC-09 已合并；DOC-10 扫描交接见下）。
- 最新 QA：[QA-87 Skin Add → Screw → Clear](qa-87-skin-screw-clear-chain.md)。
- 最新交接：[QA-79–86 与 MESH-101–113 边界](coverage/qa-79-86-and-mesh-101-106-111-113-boundaries.md)。
- 最新扫描：[DOC-10 post-DOC-09 无安全叶卡交接](coverage/doc-10-post-doc09-scan-handoff.md)。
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
