# MESH-33 · To Sphere
F3 → **球形化 / To Sphere** 或 Shift+Alt+S。编辑模式中选择一个完整凸形全部 3–64 个顶点。支持一张严格凸平面或闭合向外凸壳，且结果仍保持凸形。对象必须为独占可编辑原始网格、正均匀缩放，无隐藏元素、修改器或自定义角法线。

因 Blender 4.3.2 无头 `transform.tosphere` 不可靠地读取 CURSOR 枢轴，明确把真实场景游标（世界坐标）通过原生 `center_override` 传入。中点模式也传入经世界矩阵变换的平均顶点中心。原生算子在独立 scratch scene/mesh 执行，输出须通过独立径向与拓扑安全检查。然后仅更新原始 mesh 顶点坐标，不替换网格/拓扑/属性/对象选择。

系数 0 无变化不提交；1 等半径；内部半径为零、游标越界、非凸或非平面结果全部拒绝。

```sh
npm run build
BLENDER_BIN=/usr/bin/blender node --test --test-concurrency=1 test/modules/mesh-33/*.test.mjs
```
HTTP 采用六个直接原生 Blender 比较案例：不等半径菱形 factor=1 和 .5，旋转平移均匀缩放对象中点与非零 Cursor factor=.5/1，闭合三角凸壳。下载重开检查 UV/接缝/锐边/材质索引/选择/变换/游标原值、逐次撤销字节相同。UI 收据采用真实 HTTP 回执。
