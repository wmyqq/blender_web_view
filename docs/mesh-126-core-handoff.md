# MESH-126 · Native Edge Collapse 叶适配器

- Issue：[#464](https://github.com/wmyqq/blender_web_view/issues/464)
- 认领 Dot-ID：`f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- 范围：Blender 4.3.2 原生 `bpy.ops.mesh.edge_collapse` 的独立叶验证；不修改 HTTP、菜单或 shared CORE。

## 能力边界

`server/modules/mesh-126/native_edge_collapse.py` 只接受一个可见、可选、无活动视口修改器的本地网格对象，以及 `{"mode":"e","ids":[单条边]}`。选中边必须是有限坐标、无面相邻的裸边；两个端点各自只能连接该边，且两端点不能重合。这一窄范围保证塌陷不会隐式重连其他拓扑或生成面。

操作在隔离 scratch 副本中运行，使用 Blender 原生 `edge_collapse`。只有当原生结果恰好移除一个点和一条边、面数/循环数不变、坐标有限，并且新增坐标是两个端点的中点时，才回写原对象。空选区、零长度边、连接其他边/面、隐藏/不可选、超限或校验失败均保持 zero-write。

## Blender 4.3.2 证据

`test/modules/mesh-126/native_edge_collapse_fixture.py` 覆盖：

- `3V/1E/0F/0L → 2V/0E/0F/0L`，中点从 `(0,0,0)` 与 `(1,0,0)` 得到 `(0.5,0,0)`；
- 来源对象保持不变；坐标有限且只发生预期塌陷；
- 端点连接第二条边的选择被拒绝并 zero-write；
- 原生空选区返回 `FINISHED` 但保持 zero-write。

对应 Node 测试 `test/modules/mesh-126/native-edge-collapse.test.mjs` 只声明 Blender 4.3.2、factory-startup/background/`EXEC_DEFAULT` 证据。该测试是叶级验证，不代表 CORE 菜单、HTTP 路由或浏览器入口已经接线。

## 集成交接

后续 CORE owner 需自行决定命名、权限/确认流程、HTTP 路由、Undo/Redo 和真实 Chromium 验收。接线前不得把本叶的 Blender 4.3.2 native 结果表述为生产功能。若 shared CORE 正在开发，本叶只作为只读能力与证据清单。