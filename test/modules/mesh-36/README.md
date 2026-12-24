# MESH-36 · 面平面化 Make Planar Faces

编辑模式选择一个独立翘曲四边面（首版只支持整个原始网格 4 V / 4 E / 1 F），F3「面平面化」或面菜单一步执行。Blender `bpy.ops.mesh.face_make_planar(factor=1,repeat=1)`；不会用前端替代原生算法，不进行投影预览或猜测。已平面或低于精度阈值的面被禁用，原始隐藏、曲折过大、凹/退化投影、共享/外链、形态键、修改器、自定义角法线和不明确编辑范围保守拒绝。暂不支持多个面和相邻面。

`POST /api/edit {op:"planarize_faces",object,revision,data:{mode:"f",ids:[0]}}`，快照 `mesh.planarizeFacesBlock` 是 null 或禁用原因；原生回执 `planarizeFaces={ids:[0],movedCount:4,deviationBefore,deviationAfter}`。独立 Blender 原生临时编辑网格复制同一源索引与变换，验证原生面环、点映射、凸平面、法线与偏移，再只将实际位置写入原始点属性；原始 UV、材质、面/边属性和其他档案信息不通过 BMesh 转换。前端仅核对实际回执及源选区/编辑域/工作区/档案版本，防重复和 ABA。

`planarize-faces-http.test.mjs` 独立生成原生翘曲四边面，另起 Blender 原生操作获得对照，再用真实 HTTP、下载及 Blender 重新打开核验：拓扑 4/4/1 不变，最大平面偏差约 .09901476 → 1.325e−8（版本及浮点差异视实际运行），材质、UV/pin、seam/sharp、着色、原始选择、顶点组、点/角 attributes、对象矩阵、游标和场景保持；撤销重做逐字节。错误原点/过时版本、异常请求、隐藏/共用/修改器/非凸、已平面等完全不写存档。仅声明 Linux 原生版本测试，不能替代实际 Chrome、Windows 或完整全量回归。
