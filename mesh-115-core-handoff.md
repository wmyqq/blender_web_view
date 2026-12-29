# MESH-115 · Blender 原生挤出到游标 S0 上下文可行性

- Issue: [#434](https://github.com/wmyqq/blender_web_view/issues/434)
- Branch: `work/mesh-115-native-extrude-cursor`
- Base: `fead8ebf1288fca737b1a0fe719bbd8db826a945`
- Scope: 仅 `server/modules/mesh-115/`、`test/modules/mesh-115/` 与本文件；不接 HTTP/API/UI，不修改 `src/`、`server/index.mjs`、`server/worker.py` 或菜单 wiring。

## S0 结论

本卡只验证 Blender 4.3.2 的上下文边界，不宣称生产支持。探针在一次性立方体副本上选中一个 FACE，场景游标固定为有限坐标 `(0, 0, 1.25)`，然后只调用：

```python
bpy.ops.mesh.dupli_extrude_cursor(rotate_source=False)
```

背景启动的原始 `bpy.context.area` / `bpy.context.region` 为 `None`，所以无头 `poll()` 为 `False`。`--factory-startup --background` 的 screen 虽列出一个 `VIEW_3D` 区域和 `WINDOW` region，显式 `temp_override` 后 `poll()` 为 `True`，但没有真实鼠标事件；实际调用返回 `{'PASS_THROUGH'}`，没有改变几何或 mesh-authored 数据。该结果是可复现的 no-op 证据，不是可接线的挤出实现。

| 证据 | Blender 4.3.2 观测 |
| --- | --- |
| `background` | `true` |
| 原始 context | `area=null`, `region=null` |
| headless `poll()` | `false` |
| screen 中 `VIEW_3D/WINDOW` | `1 / 1`，仅可用于显式 override 观察 |
| override `poll()` | `true` |
| 原生调用结果 | `['PASS_THROUGH']` |
| 游标 | `[0, 0, 1.25]`，finite |
| before/after counts | `vertices=8`, `edges=12`, `polygons=6`, `loops=24` |
| before/after full digest | 相同 SHA-256（`noWrite=true`） |
| source copy | before/after SHA-256 相同（`sourceUnchanged=true`） |

探针 JSON 同时保留完整 geometry（点坐标、拓扑、选中/隐藏、材质/平滑/接缝/锐边）、loops、UV layers、attributes、materials、cursor 和每个阶段的 SHA-256。任何未来 CORE 适配都必须重新在真实交互式 `VIEW_3D/WINDOW` 和真实事件路径中验证，不能把 `PASS_THROUGH` 或背景 screen 的 override 当成生产能力。

## 可复现命令

```bash
BLENDER_BIN=blender node --test test/modules/mesh-115/native-extrude-cursor.test.mjs
python3 -m py_compile server/modules/mesh-115/native_extrude_cursor.py
node --check test/modules/mesh-115/native-extrude-cursor.test.mjs
git diff --check
```

Node 测试会启动：

```text
blender -b --factory-startup --python-exit-code 13 \
  --python server/modules/mesh-115/native_extrude_cursor.py -- <temporary-output-dir>
```

## 叶边界与后续

- 本卡没有 UI/API/worker 改动，没有新建模请求入口，也没有将 cursor extrude 写入任何生产网格。
- `sourceUnchanged=true`、`noWrite=true` 和相同完整 digest 是本卡的安全护栏；它们不等于所有模型、事件或 Blender 版本都 no-op。
- 如需生产支持，应另开 CORE/视口上下文卡，提供真实 `VIEW_3D/WINDOW`、鼠标事件、选区、游标和 Undo/权限验证；不得在此叶卡内用 Python 几何近似替代 Blender 原生 operator。
