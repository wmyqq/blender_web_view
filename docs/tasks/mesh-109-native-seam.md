# MESH-109：原生 UV Seam 标记/清除叶卡

- **认领 Dot-ID**：`f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- **分支**：`work/mesh-109-native-seam`
- **范围**：新增独立 `edge_seam_native` 叶端点，调用 Blender 4.3.2 原生 `bpy.ops.mesh.mark_seam(clear=...)`；现有 `edge_seam` BMesh 路径保持不变。
- **安全边界**：单个可见、可选、本地普通网格；边选择模式；显式有效边 ID；拒绝隐藏边/顶点、活动视口修改器和超限网格。只允许原生修改选中边的 Seam 标记，拓扑、坐标与未选属性保持不变。
- **UI 接线状态**：CORE 已将 Edge 菜单的 MARK/CLEAR Seam 路由到 `edge_seam_native`，现有 `edge_seam` API 仍保留供兼容路径使用。
- **验收**：Blender 4.3.2 原生 mark/clear 回读、重复/非法/隐藏/修改器零写入；Node 叶卡、Python 编译、MESH-106/107/108 回归。
