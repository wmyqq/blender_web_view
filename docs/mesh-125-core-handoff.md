# MESH-125 · Native Dissolve Degenerate 叶适配器

- Issue：[#462](https://github.com/wmyqq/blender_web_view/issues/462)
- 认领 Dot-ID：`f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- 范围：Blender 4.3.2 原生 `bpy.ops.mesh.dissolve_degenerate` 的独立叶验证；不修改 HTTP、菜单或 shared CORE。

## 能力边界

`server/modules/mesh-125/native_dissolve_degenerate.py` 只接受一个可见、可选、无活动视口修改器的本地网格对象，以及 `{"mode":"e","ids":[单条边],"threshold":有限非负数}`。选中边必须是有限坐标的裸边，长度不超过显式 `threshold`，且两个端点都只连接该边、没有面连接。这一窄范围避免退化溶解隐式重连其他拓扑。

操作在隔离 scratch 副本中运行，使用 Blender 原生 `dissolve_degenerate(threshold=...)`。只有当原生结果恰好移除一个端点和一条边、面数/循环数不变、坐标有限且坐标多重集只少一个退化坐标时，才回写原对象。空选区、非退化边、非法 threshold、隐藏/不可选、超限或校验失败均保持 zero-write。

## Blender 4.3.2 证据

`test/modules/mesh-125/native_dissolve_degenerate_fixture.py` 覆盖：

- `3V/1E/0F/0L → 2V/0E/0F/0L`，原生返回 `FINISHED`；
- 来源对象保持不变；坐标有限，且仅移除一个重复坐标；
- 非退化边被拒绝并 zero-write；
- 原生空选区返回 `FINISHED` 但保持 zero-write。

对应 Node 测试 `test/modules/mesh-125/native-dissolve-degenerate.test.mjs` 只声明 Blender 4.3.2、factory-startup/background/`EXEC_DEFAULT` 证据。该测试是叶级验证，不代表 CORE 菜单、HTTP 路由或浏览器入口已经接线。

## 集成交接

后续 CORE owner 需自行决定命名、权限/确认流程、HTTP 路由、Undo/Redo 和真实 Chromium 验收。接线前不得把本叶的 Blender 4.3.2 native 结果表述为生产功能。若 shared CORE 正在开发，本叶只作为只读能力与证据清单。