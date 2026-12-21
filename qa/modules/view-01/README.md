# VIEW-01：鼠标缩放锚点

启用 Three.js OrbitControls 的鼠标位置缩放。普通视口才走这条路径；相机取景、环切和线性模态工具仍先消费自己的滚轮事件。行为参考 [Blender 5.3 手册：导航](https://docs.blender.org/manual/en/latest/editors/preferences/navigation.html) 的 Zoom to Mouse Position；这里未复刻 Auto Depth、原生滚轮倍率或全套导航偏好。

## 复验

1. 用 Blender 5.3.1 生成非对称夹具：`blender -b --python-exit-code 1 --python test/view-fixture.py -- /tmp/navigation.blend`。以该文件启动开发预览，使用新的 MODELER_DATA。在 Chrome 下载初始 .blend。
2. 依次切前、右、顶视，检查每次进入对应的正交投影。保持页面布局和窗口不变；在顶视读出画面中原点处 3D 游标的 CSS 位置，在该位置向上轻滚。用同样过程切到透视复验。确认模型缩放了而游标基本不动。游标坐标可由 `.project-cursor-marker` 的内联 left/top 读出；滚轮位置使用其视口像素（包含画布顶部偏移）。
3. 点一下空白视口给予键盘焦点，NumPad 6 从轴对齐旋转到用户透视。前后下载用 `cmp` 比对，工作台应仍显示 R0。

实际 Chrome 1363×936、Blender 5.3.1，使用相同夹具和滚轮量：修正前游标漂移约 18.23 / 14.38 CSS px（正交 / 透视），修正后约 0.03 / 0.04 CSS px。按 NumPad 6 旋转后，下载仍与初始存档逐字节一致。这里只测视口标记位置，不是 Blender 原生桌面 UI 的像素级对照。

## 滚轮优先级

同一场景选中 Asymmetric Anchor，建模工作区进入环切工具，顶视滚轮从 1 刀改为 2 刀。3D 游标 CSS 位置保持 (449.835, 644.83)，版本仍为 R0。Esc 退出环切，回布局，NumPad 0 进入只读相机取景；在视口绝对像素 (730, 410) 滚动，取景框由 950×534 改为 1173×660。退出取景再下载，存档与初始文件逐字节一致。

### 移动模态：Enter 与鼠标确认一致

使用 MESH-04 的 `clear` 夹具，建模顶视并聚焦该条带。在 1363×936 的 Chrome 中选中屏幕 (559,340) 的单个顶点，鼠标移到 (600,450)，按 G→X，再移到 (660,450)，向上滚动（本次使用 0.45 页）。不再移动鼠标，先用 Enter 确认并下载。撤销后恢复相同聚焦与起点，重复相同输入，用左键确认并下载。另做无滚轮 Enter 对照。原版本回读的 X 位移分别是 0.4090724、0.3295885 和 0.4090724；修复后均为 0.4090724。Esc 不写入，三次撤销与取消下载均与初始档逐字节一致。

```sh
blender -b --python-exit-code 1 --python qa/modules/view-01/verify-grab-wheel.py -- base.blend enter.blend click.blend no-wheel.blend
```
