# MESH-124 · Native Fill Holes 叶适配器

- Issue：[#460](https://github.com/wmyqq/blender_web_view/issues/460)
- 认领 Dot-ID：`f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- 范围：Blender 4.3.2 原生 `bpy.ops.mesh.fill_holes` 的独立叶验证；不修改 HTTP、菜单或 shared CORE。

## 能力边界

`server/modules/mesh-124/native_fill_holes.py` 只接受一个可见、可选、无活动视口修改器的本地网格对象，以及 `{"mode":"e","ids":[...]}` 形式的 3–128 条边选择。选择必须形成一个连通的简单闭环；每条边最多连接一个现有面（边界边或裸边），并拒绝已由现有面完整封闭的环。当前叶拒绝 UV、颜色属性、自定义法线和形态键，以保持回写和证据可审计。

操作在隔离 scratch 副本中运行，使用 Blender 原生 `fill_holes(sides=0)`。只有当原生结果恰好新增一个面、顶点/边数量与坐标不变、循环数增加闭环边数、结果有限且新增面顶点集合与选区一致时，才回写原对象。空选区、非闭环、隐藏/不可选、超限或校验失败均保持 zero-write。

## Blender 4.3.2 证据

`test/modules/mesh-124/native_fill_holes_fixture.py` 覆盖一个缺顶面的开放立方体：

- `[8, 12, 5, 20] → [8, 12, 6, 24]`，新增一个四边面；
- 来源对象保持不变；坐标有限且未改变；
- 三边开放路径被拒绝并 zero-write；
- 原生空选区返回 `FINISHED` 但保持 zero-write。

对应 Node 测试 `test/modules/mesh-124/native-fill-holes.test.mjs` 只声明 Blender 4.3.2、factory-startup/background/`EXEC_DEFAULT` 证据。该测试是叶级验证，不代表 CORE 菜单、HTTP 路由或浏览器入口已经接线。

## 集成交接

后续 CORE owner 需自行决定命名、权限/确认流程、HTTP 路由、Undo/Redo 和真实 Chromium 验收。接线前不得把本叶的 Blender 4.3.2 native 结果表述为生产功能。若 shared CORE 正在开发，本叶只作为只读能力与证据清单。