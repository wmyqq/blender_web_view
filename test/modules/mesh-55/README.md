# MESH-55：Select Similar Face Regions

本叶验证 Blender 原生 `bpy.ops.mesh.select_similar_region()` 的浏览器契约边界：

- 立方体上的四面种子 `[0,1,4,5]` 扩展到完整六面区域；
- 选择历史保持原始顺序，返回 `extend: true`；
- 单面种子被后端安全拒绝；
- 原始顶点、边、面选择标记与几何数据保持只读。

验证环境为 Linux 云端 Blender 4.3.2，不宣称 Windows 或 Blender 5.3.1 兼容。

```bash
BLENDER_BIN=blender node --test test/modules/mesh-55/native-select-regions.test.mjs
```
