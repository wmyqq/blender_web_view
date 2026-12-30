# MESH-121 · Vertex Randomize 原生叶交接

## 范围

本叶只验证 Blender 原生 `bpy.ops.transform.vertex_random`，不接入
`src/App.vue`、`server/index.mjs`、`server/worker.py`、MESH-120 或公共 API。
操作在独立场景和 `Mesh.copy()` 上执行；原始对象、网格、选择状态和存档不写入。

文件仅限：

- `server/modules/mesh-121/native_vertex_random.py`
- `test/modules/mesh-121/native-vertex-random.test.mjs`
- `test/modules/mesh-121/fixture.py`
- `docs/mesh-121-core-handoff.md`

公开叶函数为 `native_vertex_random_object(ob, data, *, limit=30000)`，并提供
`native_vertex_random` 别名。`data` 必须是有限的 `offset`、`uniform` 与 32 位
整数 `seed`。调用原生 operator 时固定 `normal=0.0`、`wait_for_input=False`。

返回值包含参数、源 digest 前后、结果坐标 digest、源计数、坐标是否变化和拓扑
是否保持。digest 是有界的拓扑、坐标、UV、材质索引和 flags 记录，不声称覆盖
Blender 全部 RNA 或自定义数据。源 digest 必须相同，scratch 结果只能改变坐标。

## 安全边界

仅接受物体模式、可见、可选择的本地单用户网格。非网格、隐藏对象、禁止选择的
对象、共享网格、带形态键网格、空网格、预算超限、非有限参数或非有限坐标会拒绝。
所有拒绝均发生在 scratch copy 之前，测试会比较每个源 digest 证明零写入。

## 验收命令与结果

```bash
python -m py_compile server/modules/mesh-121/native_vertex_random.py
BLENDER_BIN=blender node --test test/modules/mesh-121/native-vertex-random.test.mjs
git diff --check
```

Blender 4.3.2 fixture 使用四边面，固定 `normal=0`、`offset=0.25`、
`uniform=0.4`、`seed=123`。测试验证坐标变化、拓扑/UV/材质 flags 保持、同 seed
结果确定，以及无效参数和对象拒绝。该叶没有声称网页入口已经接线，也没有验证
Windows 或 Blender 5.3.1 像素一致性。
