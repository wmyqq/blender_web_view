# MESH-122 · Smooth Normals 原生叶交接

## 范围

本叶只验证 Blender 原生 `bpy.ops.mesh.smooth_normals(factor=...)`，不接入
`src/App.vue`、`server/index.mjs`、`server/worker.py`、MESH-121、MESH-102 或公共 API。
操作在独立场景和 `Mesh.copy()` 上执行；原始对象、网格、选择状态和存档不写入。

文件仅限：

- `server/modules/mesh-122/native_smooth_normals.py`
- `test/modules/mesh-122/native-smooth-normals.test.mjs`
- `test/modules/mesh-122/fixture.py`
- `docs/mesh-122-core-handoff.md`

公开叶函数为 `native_smooth_normals_object(ob, data, *, limit=30000)`，并提供
`native_smooth_normals` 别名。`data` 必须是 `{'factor': number}`，factor 为
`0..1` 的有限值。调用原生 operator 时只传入该 factor，受控的自定义分裂法线
由 fixture 预先设置。

返回值包含 factor、源 digest 前后、源/结果 loop-normal digest、几何是否保持和
源计数。digest 是有界的拓扑、坐标、UV、材质索引、flags 与 loop normals 记录，
不声称覆盖 Blender 全部 RNA 或自定义数据。源 digest 必须相同，结果只能改变
loop normals。

## 安全边界

仅接受物体模式、可见、可选择、本地单用户且已有受控 custom split normals 的网格。
非网格、隐藏对象、禁止选择、共享网格、带形态键、空网格、没有 custom normals、
预算超限或非有限参数/坐标会拒绝。所有拒绝均发生在 scratch copy 之前，测试会
比较每个源 digest 证明零写入。

## 验收命令与结果

```bash
python -m py_compile server/modules/mesh-122/native_smooth_normals.py
BLENDER_BIN=blender node --test test/modules/mesh-122/native-smooth-normals.test.mjs
git diff --check
```

Blender 4.3.2 fixture 使用两张成角度的四边面和受控自定义 loop normals，验证
factor `0` 可安全执行、factor `0.5` 平滑 loop normals，同时拓扑、坐标、材质、UV
和 flags 保持。该叶没有声称网页入口已经接线，也没有验证 Windows 或 Blender
5.3.1 像素一致性。
