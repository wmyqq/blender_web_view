# MESH-117：原生 Make Edge/Face 叶适配器

状态：已在 Blender 4.3.2 `--background --factory-startup` 中验证；本叶卡不接入 CORE、HTTP、菜单或 `src/App.vue`。

## 能力边界

`server/modules/mesh-117/native_edge_face.py` 只接受一个本地、可见、可选网格对象上 **一组** 3–128 条不重复边。边必须构成单一、连通、简单闭环，且当前没有相邻面（裸边环）。它在隔离 scratch 场景中调用 Blender 原生 `bpy.ops.mesh.edge_face_add("EXEC_DEFAULT")`，确认只新增一个由该闭环组成的面、既有点/边/坐标不变且坐标有限后才回写原始网格。

活动视口修改器、自定义法线、形态键、隐藏元素、非闭环、多环、重复/越界/过期输入均拒绝；拒绝路径不改变原始网格。该范围不是 Blender Make Edge/Face 的全量移植，也不处理带既有面的孔洞边界、非平面自交环或生产路由。

## 证据

`test/modules/mesh-117/native_edge_face_fixture.py` 在工厂启动背景进程创建 4V/4E/0F 的正方形裸边环。原生执行后得到 4V/4E/1F/4L，源副本不变，新增面顶点集合等于闭环，且所有坐标有限。三边开放路径拒绝并零写入；原生空选区返回 `CANCELLED` 且保持几何零写入，测试同时记录返回值和实际状态。

## 复现

```bash
node --test test/modules/mesh-117/native-edge-face.test.mjs
```

## CORE 接线提示

若以后接入生产路由，必须另开 CORE 任务并保留单闭环、裸边、原生回读及零写入约束；不要把此叶探针当作可填充任意孔洞的通用实现。Blender 5.x、浏览器 HTTP、UI 像素等价性和性能均未在本卡声明。

Dot-ID：`f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
