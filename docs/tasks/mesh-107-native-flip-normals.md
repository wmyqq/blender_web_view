# MESH-107：原生 Flip Normals 叶卡

- **认领 Dot-ID**：`f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- **分支**：`work/mesh-107-native-flip-normals`
- **范围**：将现有 `normals` 操作的 `method: "FLIP"` 改由 Blender 4.3.2 原生 `bpy.ops.mesh.flip_normals()` 在隔离副本中执行；保留 `OUTSIDE` 现有路径。
- **安全边界**：单个可见、可选、本地普通网格；面选择模式；显式有效面 ID；拒绝自定义法线、形态键、活动视口修改器、隐藏选区和超限网格。仅翻转选中面的绕向，拓扑数量、坐标和未选面保持不变。
- **不改共享 CORE**：不修改 `src/App.vue` 或菜单入口；沿用现有 `normals` API 与撤销/存档合同。
- **验收**：Blender 4.3.2 原生正向/负向绕向回读、部分面翻转、非法/隐藏/形态键/修改器零写入；Node 叶卡断言、Python 编译、现有回归。
