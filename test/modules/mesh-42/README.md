# MESH-42 原生外插 Outset

编辑面模式选一个或多个面，至少有一条边连接未选邻面，再按 F3「外插邻面」或面菜单。原生 Blender `mesh.inset(use_outset=True)`，固定 `depth=0`、`use_individual=False`、`use_boundary=False`、`use_edge_rail=False`、`use_interpolate=True`。支持 Even Offset 与 Select Outer；厚度为有限正值，不超过原生 RNA 参数上限。外插从邻面生成条带，选面原始核心几何仍保留，并非自由扩大面。不是固定 3×3 网格，不限定中心单面、固定四条带、最短边的 1/4 或仿射 UV。厚度过大可能产生 Blender 原生重叠。

普通不规则网格、相邻/凹多面选区、接触网格边界、n-gon，以及常规网格属性和非仿射 UV 由原生工具计算。只允许可见可写的独占原始网格；修改器、父级/动画/约束、形态键、蒙皮/顶点组、特殊属性类型、自定义法线、隐藏元素、网格编辑对称、自动合并及属性纠正仍不可用。没有与未选面的共享边或原生未改变拓扑时拒绝写档；不人为制造历史。

后端通过临时原始索引与非线性见证、原始坐标及保护边面连接核验原始元素；新增元素标签可能被 Blender 插值，不能视作独立身份。保护原始点、完全不相邻的边面、选中核心面及其对应属性，保留材质槽、UV 与通用属性活动角色。实际邻面及新条带的属性插值由 Blender 完成；不以手写几何算法代替原生操作，不把原生重叠当作功能失败。确认才提交，取消不写。

验收：`npm run build`，`BLENDER_BIN=blender node --test test/modules/mesh-42/*.test.mjs`。实际 HTTP 请求与独立 Blender 原生操作、归档重开对照，覆盖不规则、凹多面、边界、多边形和较厚外插、属性与 UV、原始文件/撤销字节不变，以及真实 App 的确认、取消和过时回执拒绝。

## 版本范围

上述扩围在 Linux Blender 4.3.2 实际验证。原固定矩形范围曾在官方 Blender 5.3.1 专项验证（含 Chrome）；新范围不继承该版本的运行时验收声明。保留 5.3.1 已知共享 UV 选择结构约束：来源无共享选择字段或完整全 false 组；可允许原生初始化完整全 false 组，不清空用户数据；来源非空/部分组继续拒绝。Windows 运行未验证。

真实浏览器凹L三面外插、属性保存重开和撤销见 [browser-generalized-evidence](browser-generalized-evidence/README.md)。
