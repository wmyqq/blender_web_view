# MESH-31 · 法向缩放 Shrink/Fatten

Blender 的编辑态 **Alt+S / F3 → 法向缩放（Shrink/Fatten）**。先全选单一、小型、外向凸闭壳（点、边或面模式都支持），输入有符号的局部距离。正膨胀、负收缩；不等同于 S 比例缩放或实体化，不增加点、边、面。首版没有鼠标拖动预览、均匀偏移、部分选区、隐藏元素、非均匀对象缩放、原生比例编辑、镜像/修改器或自定义角法线。输入绝对值必须大于原始精度阈值，不超过最短边的四分之一和 1000 中较小者。

`/api/edit`：`{op:"shrink_fatten",object,revision,data:{mode:"v"|"e"|"f",ids:[全部原始域 ID],distance:number}}`。源快照携带 `mesh.shrinkFattenBlock`（null 或禁用原因）及 `mesh.shrinkFattenRange`（距离下/上界）。响应 `shrinkFatten={mode,ids,distance,movedCount}`；前端验证确切源、版本、选区、点边面索引及每个点的实际位移后采用结果。

后台在隔离临时场景、单一原生 Edit Mesh 中运行 Blender `bpy.ops.transform.shrink_fatten`，不在 JS 近似拟合顶点法线。原始点索引通过原生整数属性证明；结果复查同一有向拓扑、闭壳凸性/平面/体积和位移量。只将原生结果坐标写回原始 Mesh，不转换原始自定义数据。拒绝输入或实际结果不安全时不写入，不覆盖用户源文件。

`shrink-fatten-http.test.mjs` 运行同一版本 Blender 的独立直接编辑 oracle 和真实本机 HTTP worker：旋转/均匀缩放盒体全选顶点 +0.35、全选边 −0.35，四面体全选面 +0.2。原生文件另起进程回读比对点、边、面、体积、材质、UV/pin、seam/sharp、顶点组、自定义属性、原生选择及场景；三次撤销／重做逐字节验证。违规输入、过时版本、错误来源、预览帧、开口/隐藏/修改器/共享/凹形或实际偏移后不再平面均有无写入测试。`shrink-fatten-ui.test.mjs` 检查实际 App 绑定、F3/快捷键作用域、防重复/回执篡改、取消及选区和工作区 ABA。
