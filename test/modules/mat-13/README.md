# MAT-13：实际评估网格实心材质色
支持既有有界 Mirror/Bevel/Array/Subdivision Surface 等经典修改器显示路径；从与实际显示三角面完全同一 evaluated Mesh 读原生材质索引、有效槽及颜色，不用原始面号或相同面数推断。原始编辑笼仍使用原始域；显式 EVALUATED 标记，不可证明或超预算时灰回退。Geometry Nodes、实例、不支持的求值与时间预览保持灰色。MAT12 聚合预算和既有几何上限不放宽；不改变 .blend、拾取或遮挡。
- Blender 4.3.2 原生 Mirror/Array raw [0,1,0,1]、Subsurf [0×4,1×4]，Bevel 6原面+48生成面读取真正评估槽。15个真实 Blender Workbench Flat 材质像素检测通过，OBJECT青色覆盖面而非DATA黄；同面数的GN改变槽/排序和额外实例证明不能借原始数据。
- Linux 4.3.2 真实HTTP/Three 定向16/16，实际 archive/history 不变；真实Chrome同四盒：先前灰倒角D现在沙黄/深蓝/青色，点击D正确选中；归档R0字节一致、原生回读6原始面→54评估面。
- 24个已评估网格3136面/12544 loops/48槽，采集颜色与限额核查中位/P95 .953/1.017ms，raw JSON 7929B。此测量不含求值、HTTP、GPU或FPS。
运行：`BLENDER_BIN=blender node --test test/modules/mat-05/*.test.mjs test/modules/mat-12/*.test.mjs test/modules/mat-13/*.test.mjs`。没有 Windows 或 5.3.1 验证声明。
