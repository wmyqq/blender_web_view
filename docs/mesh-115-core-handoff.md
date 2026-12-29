# MESH-115：原生 Split Faces 选区边界分离叶探针

状态：已在 Blender 4.3.2 `--background --factory-startup` 中验证；本叶卡不接入 CORE、HTTP、菜单或 `src/App.vue`。

## 能力边界

`server/modules/mesh-115/native_split.py` 只接受本地、可见、可选的网格对象，且一次只接受一个可见的内部流形三角面或四边面。它在隔离 scratch 场景中调用 `bpy.ops.mesh.split("EXEC_DEFAULT")`，确认几何计数和坐标不变量后才回写原始网格。活动视口修改器、自定义法线、形态键、隐藏元素和非三/四边面都会拒绝。

## 证据

`test/modules/mesh-115/native_split_fixture.py` 的参考立方体（8V/12E/6F/24L）选择一个四边面后得到 12V/16E/6F/24L；源副本保持字节语义不变，坐标有限且预算通过。适配器的空 `ids` 以及原生操作的空选区都保持零写入；Blender 对空选区仍返回 `FINISHED`，所以证据同时记录返回值和实际几何状态，不能仅按返回值声称成功。

## 复现

```bash
node --test test/modules/mesh-115/native-split.test.mjs
```

## CORE 接线提示

若以后接入生产路由，需另开 CORE 任务并保留这里的单面、流形、三/四边面约束；不要把这个叶探针当作全量 Blender `Split` 移植。原生 Blender 5.x、浏览器 HTTP 和 UI 像素等价性均未在本卡声明。

Dot-ID：`f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
