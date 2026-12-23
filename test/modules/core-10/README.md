# CORE-10 库覆写原始网格安全写保护

Blender 4.3.2 的本地 Object 可引用真实库覆盖 Mesh，Mesh.library 为 None 且 users=1/is_editable=True。此前 G/E 的内存编辑及 API 返回成功并创建检查点，但 Blender 原生重开自动由参考网格覆盖，已验证不能承诺存档持久化。公共 editable() 现在将此类源几何当作只读，保守拒绝写入，保留读取检查。此卡不扩展库覆写原生编辑语义或承诺对象仅属性编辑。

真实 HTTP 专项守卫：可读但不可写的覆盖Mesh，G/E/挤出预览原生拒绝、不增加revision/检查点/history/下载字节。普通本地 G 移动/挤出/对象变换原生重开与 undo/redo精确；已拒的 linked Mesh 与真正 Object override 不改变。原始输入和库文件保持字节不变。

    BLENDER_BIN=/usr/bin/blender node --test test/modules/core-10/override-archive-http.test.mjs

测试基线 Linux Blender 4.3.2，Windows 未复测。
