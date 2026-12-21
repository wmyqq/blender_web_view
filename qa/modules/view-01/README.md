# VIEW-01：鼠标缩放锚点

启用 Three.js OrbitControls 的鼠标位置缩放。普通视口才走这条路径；相机取景、环切和线性模态工具仍先消费自己的滚轮事件。行为参考 [Blender 5.3 手册：导航](https://docs.blender.org/manual/en/latest/editors/preferences/navigation.html) 的 Zoom to Mouse Position；这里未复刻 Auto Depth、原生滚轮倍率或全套导航偏好。

## 复验

1. 用 Blender 5.3.1 生成非对称夹具：`blender -b --python-exit-code 1 --python test/view-fixture.py -- /tmp/navigation.blend`。以该文件启动开发预览，使用新的 MODELER_DATA。在 Chrome 下载初始 .blend。
2. 依次切前、右、顶视，检查每次进入对应的正交投影。保持页面布局和窗口不变；在顶视读出画面中原点处 3D 游标的 CSS 位置，在该位置向上轻滚。用同样过程切到透视复验。确认模型缩放了而游标基本不动。游标坐标可由 `.project-cursor-marker` 的内联 left/top 读出；滚轮位置使用其视口像素（包含画布顶部偏移）。
3. 点一下空白视口给予键盘焦点，NumPad 6 从轴对齐旋转到用户透视。前后下载用 `cmp` 比对，工作台应仍显示 R0。

实际 Chrome 1363×936、Blender 5.3.1，使用相同夹具和滚轮量：修正前游标漂移约 18.23 / 14.38 CSS px（正交 / 透视），修正后约 0.03 / 0.04 CSS px。按 NumPad 6 旋转后，下载仍与初始存档逐字节一致。这里只测视口标记位置，不是 Blender 原生桌面 UI 的像素级对照。
