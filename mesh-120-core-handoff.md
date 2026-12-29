# MESH-120 · Separate by Material 原生叶交接

## 范围

本叶只验证 Blender 原生 `bpy.ops.mesh.separate(type='MATERIAL')`，不接入
`src/App.vue`、`server/index.mjs`、`server/worker.py`、MESH-118 或公共 API。
操作在独立场景和 `Mesh.copy()` 上执行；原始对象、网格、选择状态和存档不写入。

文件仅限：

- `server/modules/mesh-120/native_separate_material.py`
- `test/modules/mesh-120/native-separate-material.test.mjs`
- `test/modules/mesh-120/fixture.py`
- `docs/mesh-120-core-handoff.md`

公开叶函数为 `native_separate_material_object(ob, *, limit=30000)`，并提供
`native_separate_material` 别名。它只调用 `bpy.ops.mesh.separate(type='MATERIAL')`
作为分离操作，返回方法、部件数量、每个部件的计数/材质槽摘要，以及源 digest
前后结果。digest 是有界的拓扑、坐标、UV、材质索引和 flags 记录，不声称覆盖
Blender 全部 RNA 或自定义数据。源 digest 必须相同。

## 安全边界

仅接受物体模式、可见、可选择的本地单用户多材质网格。非网格、隐藏对象、禁止
选择的对象、共享网格、带形态键网格、空网格、没有材质槽、预算超限、非有限坐标
或无效材质索引会拒绝。所有拒绝均发生在 scratch copy 之前，测试会比较每个源
digest 证明零写入。

## 验收命令与结果

```bash
python -m py_compile server/modules/mesh-120/native_separate_material.py
BLENDER_BIN=blender node --test test/modules/mesh-120/native-separate-material.test.mjs
git diff --check
```

Blender 4.3.2 fixture 使用相邻的两个四边面和两个不同材质槽，验证原生按材质
得到两个部件而不是按松散拓扑分离；源 digest 不变。测试同时覆盖非网格、空网格、
隐藏、禁止选择、共享网格、形态键和无材质槽拒绝。该叶没有声称网页入口已经接线，
也没有验证 Windows 或 Blender 5.3.1 像素一致性。
