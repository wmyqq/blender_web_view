# VIEW-02 轮廓边缘拾取

点击容差以内的普通实心顶点和边，改在候选元素的投影位置检查编辑笼深度。光标的位置和候选位置跨过前景轮廓时，候选可能与光标受到不同遮挡。此阶段保留现有面、穿透、环切入口；未重定义求值镜像面、其他物体与背面策略。

- `node --test test/modules/view-02/edit-pick-depth.test.mjs`：Three 正交视口复现两类错判，并覆盖 X-Ray、隐藏和深度裁剪。
- 从空场景生成：`blender -b -P qa/modules/view-02/fixture.py -- /tmp/view02-silhouette.blend silhouette`。顶视正交构图下，前方四边面左侧有一个暴露的后层松散点，右侧有一个被挡的松散点。
- Chrome / Blender 5.3.1：关闭穿透时，点击轮廓左侧靠近被挡点，未选中；点击轮廓右侧靠近露出点，选中一个；打开穿透重试第一次点击，选中一个。三次操作保持 R0，前后下载的原生 .blend 逐字节相同。
- 先构建，再跑 Blender 5.3.1 全量，225 项通过。
