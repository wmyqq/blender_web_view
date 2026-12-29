# MESH-119 · Quads to Tris 原生叶交接

## 范围

本叶只验证 Blender 原生 `bpy.ops.mesh.quads_convert_to_tris`，不接入
`src/App.vue`、`server/index.mjs`、`server/worker.py`、MESH-48 或 MOD-08。
操作在独立场景和 `Mesh.copy()` 上执行；原始对象、网格、选择状态和存档不写入。

文件仅限：

- `server/modules/mesh-119/native_quads_to_tris.py`
- `test/modules/mesh-119/native-quads-to-tris.test.mjs`
- `test/modules/mesh-119/fixture.py`
- `docs/mesh-119-core-handoff.md`

公开叶函数为 `native_quads_to_tris_object(ob, data=None, *, limit=30000)`，并
提供 `native_quads_to_tris` 别名。`data` 为空时使用 `BEAUTY`；否则必须是
`{'quad_method': <method>}`，支持 Blender 4.3.2 的五个原生值：
`BEAUTY`、`FIXED`、`FIXED_ALTERNATE`、`SHORTEST_DIAGONAL`、
`LONGEST_DIAGONAL`。

返回值包含方法、源 digest 前后、结果 digest 和源/结果计数。digest 是有界的
拓扑、坐标、UV、材质索引和 flags 记录，不声称覆盖 Blender 全部 RNA 或自定义
数据。源 digest 必须相同。

## 安全边界

仅接受物体模式、可见、可选择的本地单用户网格。非网格、隐藏对象、禁止选择的
对象、共享网格、带形态键网格、空网格、预算超限、非有限坐标或无效方法会拒绝。
所有拒绝均发生在 scratch copy 之前，测试会比较每个源 digest 证明零写入。

## 验收命令与结果

```bash
python -m py_compile server/modules/mesh-119/native_quads_to_tris.py
BLENDER_BIN=blender node --test test/modules/mesh-119/native-quads-to-tris.test.mjs
git diff --check
```

Blender 4.3.2 fixture 使用一个偏斜四边面，逐一调用五种 `quad_method`；每次
原生 scratch 结果为两个三角面，源 digest 不变。测试同时覆盖非网格、空网格、
隐藏、禁止选择、共享网格、形态键和无效方法拒绝。该叶没有声称网页入口已经
接线，也没有验证 Windows 或 Blender 5.3.1 像素一致性。
