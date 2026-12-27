# MESH-52 原生 Select Similar 多参考种子

本叶模块验证 FACE_NORMAL、VERT_NORMAL、EDGE_DIR、EDGE_FACES 的多参考种子、隐藏过滤、选择历史和非均匀对象缩放。请求中的隐藏 ids/history 在进入临时 BMesh 前被过滤，保留可见元素顺序；越界、重复、退化几何和不可逆变换仍拒绝，原始对象保持只读。

证据命令：

```bash
BLENDER_BIN=blender node --test test/modules/mesh-52/native-select-similar.test.mjs
```

基线为 Blender 4.3.2 Linux 云端原生对照，不宣称 Windows 或 Blender 5.3.1 兼容。
