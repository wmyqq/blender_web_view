# MAT-12：场景中的原始网格实心材质色
在 MAT-05 基础上，让非活动原始网格也使用各自 DATA/OBJECT 有效显示色（含空 OBJECT 回底材），即使未选中对象。仍是 Solid diffuse RGB，不是着色器/贴图/渲染。对于评估或时间预览网格，在本卡先保持灰色。
- 场景聚合颜色预算 30,000 原始面、120,000 loops、256 原生槽、150,000 顶点+loops；活动原始先读，再遍历既有上下文。未能装下颜色的对象仍显示原灰几何，不阻止后续小对象。既有上下文几何24件、V+E+F ≤12,000、单对象18,000 loops限制不变。
- 原始/评估来源显式标记，必须是同一 obj.data；共享Mesh不同Object覆盖不混用。多色渲染子对象不参加拾取、游标、框入、BVH，原网格仍为唯一深度/选择几何，透明与X-ray/线框/面向检查优先级不变。不会写 .blend。
- Linux Blender 4.3.2 真实 HTTP/Three 定向14/14；独立原生验证正确共享 DATA/OBJECT、隐藏/超限灰退、下载与历史字节一致。真实 Chrome 四低模盒：两个沙黄、一个暖橙对象覆盖、评估倒角灰；其余冷青/深蓝保持，鼠标准确拾取暖橙，R0存档未写。
- 隔离 CPU 测量24网格4380面/17520 loops/72 slots：原生读色中位/P95 0.994/1.267 ms，Three overlay build 1.621/3.139ms；不是全帧或查询端到端性能。
运行：`BLENDER_BIN=blender node --test test/modules/mat-05/*.test.mjs test/modules/mat-12/*.test.mjs`。没有 Windows 或 5.3.1 兼容性声明。
