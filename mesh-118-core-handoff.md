# MESH-118 · Separate Loose Parts 原生叶交接

## 范围

本叶只验证 Blender 原生 `bpy.ops.mesh.separate(type='LOOSE')`，不接入
`src/App.vue`、`server/index.mjs`、`server/worker.py` 或公共 API。操作在
独立场景和 `Mesh.copy()` 上执行；原始对象、网格、选择状态和存档不写入。

文件仅限：

- `server/modules/mesh-118/native_separate_loose.py`
- `test/modules/mesh-118/native-separate-loose.test.mjs`
- `test/modules/mesh-118/fixture.py`
- `docs/mesh-118-core-handoff.md`

公开叶函数为 `native_separate_loose_object(ob, *, limit=30000)`，并提供
`native_separate_loose` 别名。返回值包含 `method: "LOOSE"`、部件数量、每个
部件的有界坐标/拓扑/UV/材质索引/标记记录与 SHA-256 digest，以及源网格操作
前后 digest。这里的 digest 只覆盖列明的有界字段，不声称覆盖 Blender 的全部
RNA 或自定义数据。源 digest 必须相同。

## 安全边界

仅接受物体模式、可见、可选择的本地单用户网格。非网格、隐藏对象、禁止选择的
对象、共享网格、带形态键网格、空网格、预算超限或非有限坐标会拒绝。所有拒绝
均发生在 scratch copy 之前，测试会比较每个源 digest 证明零写入。

## 验收命令与结果

```bash
python -m py_compile server/modules/mesh-118/native_separate_loose.py
BLENDER_BIN=blender node --test test/modules/mesh-118/native-separate-loose.test.mjs
git diff --check
```

Blender 4.3.2 fixture 使用两个断开的四边面和一个孤立顶点，原生操作应返回
3 个部件，顶点数为 `4,4,1`，源网格 digest 不变。测试同时覆盖非网格、空网格、
隐藏、共享网格和形态键拒绝。该叶没有声称网页入口已经接线，也没有验证
Windows 或 Blender 5.3.1 像素一致性。
