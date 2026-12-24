# MESH-42 原生外插 Outset

编辑面模式中，仅选中完整矩形直角共面 3×3 四边面网格的中心四边面，再按 F3「外插邻面」或面菜单。Blender 原生 `mesh.inset(use_outset=True)`，固定 `depth=0`、`use_individual=False`、`use_boundary=False`、`use_edge_rail=False`、`use_interpolate=True`。厚度是正的原始局部尺寸，最大最短网格边的 1/4。支持 Even Offset 与 Select Outer。中心面完整原坐标不动，外边界不动，从四个邻面分出四条带，不是自由扩大中心面。原生完整结果 16/24/9→20/32/13。

严格限定二维直角 4×4 点阵（可旋转/平移，正的非均匀网格间距）与9个正确绕向的矩形四边面，至多两个普通仿射 UV 图层。隐藏、共享、其他网格属性、非仿射UV、修改器、自定义法线、自动合并、边界/孤立/全选均拒绝。原生结果逐面/边核验所有旧坐标、四条带、面积守恒、面材料/着色、边接缝锐边、原UV坐标及邻面仿射映射，并通过凸分离轴检验面重叠；仅验证、从不以计算证书生成网格。没有预览，确认才发原生编辑命令。

验收：`npm run build`，`BLENDER_BIN=blender node --test test/modules/mesh-42/*.test.mjs`。真实 HTTP 四组 Even/Select Outer 组合，与独立 Blender 4.3.2 原生操作和文件重开对照，源文件/撤销字节不变。
