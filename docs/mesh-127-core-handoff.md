# MESH-127 · Native Convex Hull 叶适配器

- Issue：[#466](https://github.com/wmyqq/blender_web_view/issues/466)
- 认领 Dot-ID：`f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- 范围：Blender 4.3.2 原生 `bpy.ops.mesh.convex_hull` 的独立叶验证；不修改 HTTP、菜单或 shared CORE。

## 能力边界

`server/modules/mesh-127/native_convex_hull.py` 只接受一个可见、可选、无活动视口修改器的本地网格对象，以及 `{"mode":"v","ids":[四个点]}`。输入网格必须恰好有四个裸点、没有边和面；四点坐标有限、互不重合且非共面。该范围固定为四点四面体凸包，不宣称处理共面点、多点点云、已有拓扑或未选顶点。

操作在隔离 scratch 副本中运行，使用 Blender 原生 `convex_hull(delete_unused=False, use_existing_faces=False)`。只有当原生结果恰好为 `4V/6E/4F/12L`、四个面均为三角形、坐标有限且与输入完全一致时，才回写原对象。空选区、共面点、含边/面、隐藏/不可选、超限或校验失败均保持 zero-write。

## Blender 4.3.2 证据

`test/modules/mesh-127/native_convex_hull_fixture.py` 覆盖：

- `4V/0E/0F/0L → 4V/6E/4F/12L`，生成四面体；
- 来源对象保持不变；坐标有限且未改变；
- 共面四点被拒绝并 zero-write；
- 原生空选区返回 `FINISHED` 但保持 zero-write。

对应 Node 测试 `test/modules/mesh-127/native-convex-hull.test.mjs` 只声明 Blender 4.3.2、factory-startup/background/`EXEC_DEFAULT` 证据。该测试是叶级验证，不代表 CORE 菜单、HTTP 路由或浏览器入口已经接线。

## 集成交接

后续 CORE owner 需自行决定命名、权限/确认流程、HTTP 路由、Undo/Redo 和真实 Chromium 验收。接线前不得把本叶的 Blender 4.3.2 native 结果表述为生产功能。若 shared CORE 正在开发，本叶只作为只读能力与证据清单。