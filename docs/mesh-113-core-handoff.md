# MESH-113 · 原生边挤出叶适配器（S0）

- **Dot-ID**：`f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- **Issue**：[#425](https://github.com/wmyqq/blender_web_view/issues/425)
- **Main-Base**：`f9a5e095732bafd1f613195e79f2fea20b432676`
- **范围**：Blender 4.3.2 factory startup 中，单个可见、可选、独占本地 Mesh 工作副本，在 Edit/Edge 域调用原生 `bpy.ops.mesh.extrude_edges_move`。这是验证型叶模块，不接生产 UI/API。

## 叶文件边界

- `server/modules/mesh-113/native_extrude_edges.py`：原生算子探针、完整网格/属性 digest、源隔离与预算 guard。
- `test/modules/mesh-113/native-extrude-edges.test.mjs`：调用 Blender 的独立 Node runner。
- `docs/mesh-113-core-handoff.md`：证据与后续 CORE 接线限制。

禁止修改 `src/App.vue`、`server/index.mjs`、`server/worker.py`、公共菜单/API，以及 MESH-27/35/46 和其他协作者卡。后续接线前需重新定义选区、方向、取消、撤销/重做和错误回读合同，不能把 S0 探针当成生产功能。

## 验证合同

探针记录完整顶点坐标、边/面拓扑、选择状态、UV 层、材质索引及 SHA-256；正例要求原生返回 `FINISHED`、拓扑确实变化、源副本不变、坐标有限且不超预算。空选和取消仅做 guard-level 零写证据，`operatorInvoked=false`，不冒充真实交互取消。

```sh
BLENDER_BIN=blender node --test test/modules/mesh-113/native-extrude-edges.test.mjs
python3 -m py_compile server/modules/mesh-113/native_extrude_edges.py
node --check test/modules/mesh-113/native-extrude-edges.test.mjs
git diff --check
```

## 当前状态

首验已在 Blender 4.3.2 通过（工作树分支 `work/mesh-113-native-extrude-edges`）：

- `MESH113_NATIVE_PASS`；`poll=true`；`operatorResult=[FINISHED]`；`operatorError=null`。
- 正例从 8V/12E/6F 变为 10V/15E/7F，`geometryChanged=true`；源副本 `sourceUnchanged=true`。
- 前后网格坐标、边/面拓扑、选择、UV 层、材质索引均纳入 SHA-256 digest；正例坐标 `finite=true`，预算 guard 通过。
- 空选路径记录 `poll=true`（Blender poll 不保证有选边），但 guard 不调用算子：`operatorInvoked=false`、`zeroWrite=true`。取消同样只记录 guard-level `operatorInvoked=false`、`zeroWrite=true`，没有冒充真实交互取消。

目标验证命令全部通过：

- `python3 -m py_compile server/modules/mesh-113/native_extrude_edges.py`
- `node --check test/modules/mesh-113/native-extrude-edges.test.mjs`
- `BLENDER_BIN=blender node --test test/modules/mesh-113/native-extrude-edges.test.mjs`（1/1 PASS）
- `git diff --check`

MESH-113 只证明原生算子在隔离 headless 上可执行，不宣称公共 Mesh API、菜单或浏览器视口已经接线。
