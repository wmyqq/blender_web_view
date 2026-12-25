# MESH-39 · 退化溶解 Degenerate Dissolve

使用 F3「退化溶解」或网格菜单，对单一原始可写网格中一个或多个选边、或者两端均选中的原始边调用 Blender 原生 bpy.ops.mesh.dissolve_degenerate。支持相邻面、n-gon、多条短边、裸线、坐标重合的独立点/零长度边和近共线退化面；不再要求整个对象为分离四边面、固定1个短边、净减1V/1E或合并至数学中点。部分选中的长边可保留，近共线三角也可消失并使邻面变成多边形。受影响区域按 Blender 原生 UV、材质和属性合并规则运行。无原生几何变化不写入历史，其他对象不变，仍可撤销。

- 请求 op:"dissolve_degenerate"，data:{mode:"v"|"e",ids,threshold} 不变。快照 mesh.degenerateDissolveBlock 与 mesh.degenerateDissolveThreshold:{min,max,default} 取运行时原生操作阈值（4.3.2 约 1e-6–50、默认 .0001）。
- 回执 degenerateDissolve={mode,sourceIds,threshold,before,after,selected,protected:{vertices,edges,faces}}。protected 每项是 [原始ID,新ID]。保护点是显式选择点/边的端点以外的原始点；保护边面不触及该点域。原生临时 INT POINT/EDGE/FACE 正负标记证明受保护的身份完整，不能按坐标猜身份；受影响元素的标签可能参与原生融合，因此不声称全体一一映射。保护点坐标、保护边/面的索引绕序、角与各域属性和材质逐项验证后才保存。选择按实际原生结果返回，边域可有剩余选边。
- 不修改用户 authored 数据层的领域或类型。原生编辑态可能省略全默认内建标记/材质索引（例如所有非默认值所属的元素已被合法删除）；非空域仅原生等价值的已知默认层恢复原始 schema，仍须通过保护值逐项核验。已空域允许内建可选空标记消失；空结构数组、旧5.3.1完整全false原生UV选区三元组的例外仍限定精确类型和值。
- 继续保留已有本地独占、可见可选、隐藏元素、原始数据与全局网格/属性预算保护，以及未支持的父级、约束、动画、修改器、形态键、顶点组/skin、自定义角法线、网格编辑对称、自动合并和面属性纠正限制。不是“所有 Blender 编辑上下文”已完成。

Linux 4.3.2 真实 HTTP 独立 Blender 操作对照：原分离quad、多种原生属性融合、共享短边与独立同位点、多选边含长边、近共线三角与未选邻面、裸线和三角退化至无面；核对下载重开、原生选择、UV/pin、各域属性、材质和标记、独立对象、撤销重做字节。实际 App 参数对话框确认/取消/过期回执、保护 ID 篡改及 native 非固定拓扑回执均为功能验收。额外 5.3.1 兼容 schema guard 逻辑回归并不等于本次 5.3.1 原生验收，未运行性能或跨系统全量。

真实浏览器全17点退化溶解、属性保存、下载重开与撤销见 [browser-generalized-evidence](browser-generalized-evidence/README.md)。
