# MESH-42 原生外插 Outset

编辑面模式中，仅选中完整矩形直角共面 3×3 四边面网格的中心四边面，再按 F3「外插邻面」或面菜单。Blender 原生 `mesh.inset(use_outset=True)`，固定 `depth=0`、`use_individual=False`、`use_boundary=False`、`use_edge_rail=False`、`use_interpolate=True`。厚度是正的原始局部尺寸，最大最短网格边的 1/4。支持 Even Offset 与 Select Outer。中心面完整原坐标不动，外边界不动，从四个邻面分出四条带，不是自由扩大中心面。原生完整结果 16/24/9→20/32/13。

严格限定二维直角 4×4 点阵（可旋转/平移，正的非均匀网格间距）与9个正确绕向的矩形四边面，至多两个普通仿射 UV 图层。隐藏、共享、其他网格属性、非仿射UV、修改器、自定义法线、自动合并、边界/孤立/全选均拒绝。原生结果逐面/边核验所有旧坐标、四条带、面积守恒、面材料/着色、边接缝锐边、原UV坐标及邻面仿射映射，并通过凸分离轴检验面重叠；仅验证、从不以计算证书生成网格。没有预览，确认才发原生编辑命令。

验收：`npm run build`，`BLENDER_BIN=blender node --test test/modules/mesh-42/*.test.mjs`。真实 HTTP 四组 Even/Select Outer 组合，与独立 Blender 4.3.2 原生操作和文件重开对照，源文件/撤销字节不变。

## Blender 5.3.1 兼容（已通过专项真实原生验收）

仅对精确版本 5.3.1 使用已测得的原生 UV 接缝字段 `uv_seam`（EDGE BOOLEAN）、类型/域/长度校验及 FLOAT2 CORNER 通用属性 UV 读取。允许有 UV 网格在编辑前不存在共享选区，或拥有完整且全 false 的三个原生共享选区；操作后有 UV 时须为完整全 false 组，无 UV 时不得出现共享选区。对非空共享选区、部分组、错误属性类型、UV 固定点、自定义属性均拒绝；不删除或重置任何用户属性。原几何、面积、绕向、边标记、材质、选区和 UV 逐角插值验证仍保留，4.3.2 原生路径未改用 5.3.1 schema。

真实 HTTP 验证扩展至 5.3.1 四种 Even/Select Outer 组合及已有空组、双 UV 图层、无 UV 的三个案例，原文件字节和撤销字节不变。拒绝非空/部分组、错误接缝域和固定点，核查重开归档和独立原生结果的 UV 全图层与活动角色、类型、选区。使用实际 Linux 4.3.2 和 5.3.1 分别运行 `BLENDER_BIN=/absolute/path/to/blender node --test --test-concurrency=1 test/modules/mesh-42/*.test.mjs`。Linux Blender 4.3.2 与官方 5.3.1 的专项真实 HTTP/原生验收分别通过 1/1（无失败、取消、跳过或待办）。5.3.1 的七组成功案例及异常属性拒绝、原生归档对照、撤销字节验证通过。此为专项验收，不代表整个软件已通过 5.3.1 全回归或 Windows 兼容。


### 5.3.1 Chrome 定向复验

云端 Linux，实际 Blender 5.3.1 官方构建 `6dba84d904e6`、源码提交 `e22d6a5e`（树 `841cf0d7ebe1753097041cb0c2e3c0d2f2709f1f`）。导入 3×3 四边面网格，仿射 UV、3 条接缝；厚度 0.2，Even Offset 与 Select Outer 均启用。Chrome 实际提交约 172 ms，16/24/9 → 20/32/13，选中 4 条新带，UV Viewer 显示结果。原生重开面积 9 → 8.99999991059，原 16 顶点坐标不变，UV 仿射误差 3.97×10⁻⁸，接缝数 3 保留。原始共享选区三组属性不存在；结果原生创建全 false `.uv_select_vert`、`.uv_select_edge`（CORNER 各 52 项）及 `.uv_select_face`（FACE 13 项）。撤销约 259 ms，历史指回导入归档（SHA-256 前缀 `5987de81`）。该次耗时仅该次测量，且未验证 Windows 或所有 5.3.1 工具/参数。
