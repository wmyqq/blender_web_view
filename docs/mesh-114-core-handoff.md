# MESH-114 · Blender 4.3.2 无头原生操作 no-op 证据

- Issue: [#430](https://github.com/wmyqq/blender_web_view/issues/430)
- Branch: `work/mesh-114-headless-native-noop`
- Owner Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Scope: 仅 `server/modules/mesh-114/`、`test/modules/mesh-114/` 与本文件；不接 HTTP/API/UI，不修改 `src/App.vue`、`server/index.mjs`、`server/worker.py` 或菜单 wiring。

## 目的

这不是新建模功能，也不是对 Blender 的限制解除。它把当前云端 Blender 4.3.2 无头环境中的实际行为固化为可复现证据：`EXEC_DEFAULT` 返回 `FINISHED` 不等于网格已经写入。后续 CORE 接线必须先确认交互式 `VIEW_3D` 上下文，再决定是否支持；不能仅凭返回 token 宣布支持。

## 可复现命令

```bash
BLENDER_BIN=blender node --test test/modules/mesh-114/headless-native-noop.test.mjs
python3 -m py_compile server/modules/mesh-114/headless_native_noop.py
node --check test/modules/mesh-114/headless-native-noop.test.mjs
```

探针实际由 Node 测试以如下形态启动：

```text
blender -b --factory-startup --python-exit-code 13 \
  --python server/modules/mesh-114/headless_native_noop.py -- <temporary-output-dir>
```

每个 case 在独立的立方体副本上进入 FACE 或 EDGE 编辑模式并明确清空选区，记录 before/after 的点、边、面、材质/平滑/接缝/锐边属性、选区、有限性和源副本哈希。探针不把结果写回仓库；JSON 只保存在临时测试目录。

## 观测边界（Blender 4.3.2）

目标测试会逐项断言以下当前结果（所有可用操作均为空选区 guard case；这不是有效选区能力证明）：

| operator | 当前调用结果 | 几何写入 | authored flags 写入 | 结论 |
| --- | --- | ---: | ---: | --- |
| `bpy.ops.mesh.extrude_region` | `FINISHED` | 否 | 否 | headless no-op，不能宣称区域挤出成功 |
| `bpy.ops.mesh.extrude_region_move` | `FINISHED` | 否 | 否 | headless no-op，不能宣称区域挤出移动成功 |
| `bpy.ops.mesh.quads_convert_to_tris` | `FINISHED` | 否 | 否 | headless no-op，不能宣称三角化成功 |
| `bpy.ops.mesh.subdivide` | `FINISHED` | 否 | 否 | headless no-op，不能宣称细分成功 |
| `bpy.ops.mesh.bevel` | `CANCELLED` | 否 | 否 | 空选区被取消，不能宣称倒角成功 |
| `bpy.ops.mesh.edge_crease` | operator 不存在（`AttributeError: ... could not be found`） | 否 | 否 | 4.3.2 不可用，不能伪造该入口 |
| `bpy.ops.mesh.mark_seam` | `FINISHED` | 否 | 否 | headless no-op，不能宣称 UV 接缝已写入 |
| `bpy.ops.mesh.mark_sharp` | `FINISHED` | 否 | 否 | headless no-op，不能宣称锐边已写入 |

这些结论只适用于本卡的 `--factory-startup --background`、无 `VIEW_3D` 区域、`EXEC_DEFAULT` 调用和受控立方体与空选区，不外推到 Blender GUI、带真实视口的运行环境或其他 Blender 版本。`sourceUnchanged=true`、`changedGeometry=false`、`changedAuthored=false`、`noWrite=true` 是证据字段，不代表所有网格都会如此。

## 验收与后续

- `MESH114_HEADLESS_NATIVE_PASS` 必须出现且 JSON `pass=true`；
- `edge_crease` 必须明确记录不可用，而不是用同名自写实现替代；
- 其他七个操作必须明确记录实际返回（包括 `CANCELLED`）与 no-write 的差异；
- `py_compile`、`node --check`、目标 Node 测试和 `git diff --check` 通过；
- 本卡完成后如需支持这些操作，应另开 CORE/视口上下文任务，先在真实 Blender `VIEW_3D` 中独立验证，再接线。
