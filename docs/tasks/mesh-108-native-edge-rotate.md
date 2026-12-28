# MESH-108：原生 Edge Rotate 叶卡

- **认领 Dot-ID**：`f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- **分支**：`work/mesh-108-native-edge-rotate`
- **范围**：新增独立 `edge_rotate_native` 叶端点，使用 Blender 4.3.2 原生 `bpy.ops.mesh.edge_rotate(use_ccw=...)`；现有 BMesh `rotate_edge` 保持不变。
- **安全边界**：一个可见可选内部流形边、两侧可见一致面、普通本地网格；拒绝隐藏元素、自定义法线、形态键、活动视口修改器、非连续/退化区域和超限网格。只允许三角/四边面局部原生旋转，要求顶点/边/面数量和坐标不意外变化，回写前验证结果。
- **不改共享 CORE**：不修改 `src/App.vue`；公共菜单接线留给 CORE，现有 `rotate_edge` API 不被替换。
- **验收**：Blender 4.3.2 原生顺/逆方向回读、局部属性与计数保护、非法/隐藏/边界/修改器零写入；Node 叶卡、Python 编译、现有 MESH-106/107 回归。
