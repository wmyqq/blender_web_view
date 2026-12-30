# MESH-123 · Set Normals from Faces 原生叶交接

本叶只验证 `bpy.ops.mesh.set_normals_from_faces(keep_sharp=bool)`，不接入公共 UI/API/worker、MESH-121 或 MESH-102。操作在 scratch `Mesh.copy()` 上执行，源对象和存档不写入。

文件仅限 `server/modules/mesh-123/native_set_normals_from_faces.py`、`test/modules/mesh-123/native-set-normals-from-faces.test.mjs`、fixture 与本 handoff。

叶函数 `native_set_normals_from_faces_object(ob, data, *, limit=30000)` 要求 `data={'keep_sharp': bool}`，返回 bounded topology/coords/UV/material-index/flags digest、loop-normal digest、几何/坐标不变结果与 zero-write 源 digest。

安全边界包括物体模式、可见/可选择、本地单用户网格、形态键/空网格/预算/非有限坐标及所有拒绝零写入。Blender 4.3.2 fixture 用两张成角度四边面，分别验证 `keep_sharp=False/True` 的 loop normals 更新、拓扑/坐标/材质/UV 保持。

```bash
python -m py_compile server/modules/mesh-123/native_set_normals_from_faces.py
BLENDER_BIN=blender node --test test/modules/mesh-123/native-set-normals-from-faces.test.mjs
git diff --check
```
