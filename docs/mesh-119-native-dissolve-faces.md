# MESH-119：原生 Dissolve Faces 叶适配器

Dot-ID：`f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`

## 目的与边界

本卡只增加一个不接入共享 CORE 的能力叶：在 Blender 4.3.2 无头模式中，
对一个明确选中的、可见且可编辑的内部相邻三角面二元组调用原生
`bpy.ops.mesh.dissolve_faces`，验证两个三角面合并为一个四边面。S0 使用
`use_verts=false`，不以自定义几何算法冒充 Blender 原生结果。

适配器在隔离临时场景和网格副本上执行 Blender 操作；只有当原生返回值、
计数、坐标、有限性和四边面不变量全部通过时，才将结果回写原网格。边界或
不相邻面、非三角面、隐藏/重复/陈旧 ID、UV/颜色属性、形态键、自定义法线、
活动修改器、非有限坐标、空选区和超预算均保持 zero-write。空选区的原生
返回值仅作为证据记录，不扩大契约。

## 证据与测试

```bash
node --test test/modules/mesh-119/native-dissolve-faces.test.mjs
python3 -m py_compile server/modules/mesh-119/native_dissolve_faces.py test/modules/mesh-119/native_dissolve_faces_fixture.py
node --check test/modules/mesh-119/native-dissolve-faces.test.mjs
git diff --check
```

测试使用 `blender -b --factory-startup --python-exit-code 13`，真实执行
`EXEC_DEFAULT`，校验：

- `4V/5E/2F/6L -> 4V/4E/1F/4L`，原有顶点坐标保持不变；
- 无关对象、源对象和已保存 `source.blend` 字节不变；
- 边界面/非相邻面拒绝且原网格 zero-write；
- 空选区原生调用不改变拓扑；
- 所有输出坐标有限且在 30,000 编辑预算内。

本卡未修改 `src/App.vue`、`server/index.mjs`、`server/worker.py` 或菜单 wiring。
接入生产 RPC/菜单、更多面选区和 Blender 5.3.1 兼容性需后续 CORE 卡单独评审。
