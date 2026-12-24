# MESH-39 · 退化溶解 Degenerate Dissolve

F3「退化溶解」或网格菜单，点模式选短边两个端点、边模式选一条短边。首版仅支持 1–32 个彼此完全独立、凸、平面的四边面；选中一条特别短的原始边，局部阈值严格大于边长和数值精度保护，且不超过所在四边面其余最短边的四分之一与 1000 小者。默认 .09 若安全，否则取安全区间内数；界面显示精确阈值边界，不把科学计数或窄范围误四舍五入。不开预览，不支持相邻面、多边或普通长边、隐藏/共享/修改器/属性纠正。操作是 Blender 原生 `bpy.ops.mesh.dissolve_degenerate(threshold=...)`，不是普通溶解、距离合并或 JS 合成坐标。

`op:"dissolve_degenerate"`, `data:{mode:"v"|"e",ids:[两点或一边],threshold:number}`。快照 `mesh.degenerateDissolveBlock`、`mesh.degenerateDissolveCandidates` 提供短边 ID、面 ID、安全范围。回执 `degenerateDissolve={mode,sourceIds,sourceEdge,threshold,vertex,face,selected}`。原生几何必须净减一顶点、一边，不减面，保持其余点的坐标、边、面连续绕向；中点和三角面的真实索引按坐标和原生拓扑核验。点域选择新中点，边域没有剩余的选边，保留对应域，不做虚假选择。撤销恢复原生存档。

原生 UV 合并角按 Blender 真值中点插值，所有其他 UV 和顶点、面、边属性逐值核验。合并端点颜色或其他点属性必须相同，合并角的非 UV 属性及 UV 标记必须相同。带 seam/sharp 或非零边属性的候选短边拒绝；原生属性角色/材质或无关几何变化拒绝、不保存。Blender 5.3.1 原生编辑态会新增三个全 false UV 选区 Boolean 属性，仅在原档完全没有这三项、原来有 UV 且确切为 5.3.1 时允许完整三个已核验的原生默认标志；不得丢失原始属性或许可其它新增。独立直接原生 oracle 同时比较这些标志。复用 MESH27 的原生 attribute/ID/topology 读取验证函数，模块导入顺序必须保持 MESH27 先加载。

实际 HTTP/native oracle 独立创建 2 个带 UV、两个材质、seam/sharp、点色的四边面组，.08 边与 .09 阈值，8V/8E/2F→7V/7E/2F，合并中点 x=-2.960000038，点模式和边模式各一份，重复打开下载的原生 .blend 复核所有属性及原生选区，撤销重做字节一致。异常属性/选择/阈值/版本、预览帧和禁用几何验证不写存档。实际 App 测试检验回执、F3与参数窗口、取消与 ABA。Linux 验收不代表 Windows；全量回归及真实 Chrome 另行完成。
