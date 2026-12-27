# UI-29 原生 Quad View 对照与真实浏览器验收

## Blender 4.3.2 原生设计（源码对照）

- [Blender 4.3 手册](https://docs.blender.org/manual/en/4.3/editors/3dview/navigate/views.html)：View → Area → Toggle Quad View，Ctrl+Alt+Q。三正交与用户视图属于同一编辑器，共享显示设置。原生可锁定正交旋转，只有锁定时才能启用 Sync Zoom/Pan。
- [v4.3.2 screen_ops.cc](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/screen/screen_ops.cc#L4450-L4492) 分配三个正交锁定视图，第四个继承原单视图（通常为透视，并非强制）。
- [v4.3.2 area.cc](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/screen/area.cc#L1544-L1590) 与 [view3d_utils.cc](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/space_view3d/view3d_utils.cc#L1423-L1435) 的组合确定实际位置：左上 Top，右上原用户视图；左下 Front，右下 Right。
- [v4.3.2 view3d_utils.cc](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/space_view3d/view3d_utils.cc#L819-L884) 的同步逻辑复制两视图共同的可见轴坐标：Top–Front 为 X，Top–Right 为 Y，Front–Right 为 Z；原生额外同步距离/缩放。本卡的中心联动保留用户要求的独立缩放，因此不是完整原生 Sync Zoom/Pan 的像素/功能等价承诺。
- Blender 4.3.2 的 background-only 尝试运行 screen.region_quadview 导致进程退出，未获取 native GUI 布局截图。以上为官方指定版本源码和手册对照，不声称 Blender 5.3.1 像素级实测。

## 自包含真实 Chromium 功能探针

```sh
blender -b -t 2 --factory-startup -Y --python-exit-code 13 --python test/modules/ui-29/make-quad-fixture.py -- /tmp/ui29-source.blend
cp test/modules/ui-29/probe-browser.mjs.txt /tmp/ui29-browser-probe.mjs
node /tmp/ui29-browser-probe.mjs --app /path/to/integrated/app --source /tmp/ui29-source.blend --layout wide --retain-user --require-release --gizmo --modeling --lock-control
node /tmp/ui29-browser-probe.mjs --app /path/to/integrated/app --source /tmp/ui29-source.blend --layout compact --retain-user --require-release --gizmo --modeling --lock-control
```

先构建已接入 UI-29 的 App。可传入 `--chrome` 与 `--blender` 路径。CDP 对自建本地应用执行真实键鼠输入、截图、Blender 工作区存档检查；不存在性能指标。两个不等形状、中心位于世界 X ±1.1 的网格提供独立选择与投影坐标对照。探针仅观测真实 WebGL 着色器矩阵上传（不改写参数），必要时由两个已知世界平移物体的 model-view 矩阵反算共同相机 view matrix；核验正交和透视矩阵、对应世界轴，并比较相机变化与存档字节。

最终接线使用 `--require-release --gizmo --modeling`。前两项验证退出后侧视口的实际 WebGL context 回收及每窗轴向 gizmo；最后一项独立于纯导航零写入阶段，执行真实跨窗编辑（Top 选择、Front 移动所选网格点），检查唯一编辑 POST、每个真实 WebGL canvas 上传修改后的顶点数据、原生网格回读，以及 Ctrl+Z 恢复确认档原始字节。若运行旧接线版本，没有对应功能时省略这些可选项。

最新接线增加 `--retain-user`：原生 Blender 在锁定的正交窗退出 Quad View 时保留四视图中**当前用户窗**的姿态（而非激活的正交窗，也非总是进 Quad 前的快照）；探针先旋转右上用户窗，再激活左下 Front 退出并验证实际用户相机矩阵保留。该项可与 `--require-release --gizmo --modeling` 一并执行。初版旧接线的原始相机回退策略可不传 `--retain-user` 重验，仅作历史对照。

`--lock-control` 实测默认锁定三正交区域的 MMB、NumPad 3、NumPad 5 与轴向 gizmo；Shift+MMB 平移仍可用。解除旋转锁定时正交中心联动不可用，Top 的独立 MMB 旋转应更新实际投影和相机；重新锁定后恢复三窗的指定正交方向。纯导航阶段不得改变存档历史。

## 最终实测结果（CORE63 公共接线）

两套真实 Chromium 窗口 1440×900、1000×720 分别通过 12 项检查，未捕获未处理异常。原生 Blender 4.3.2 的确认网格与真实 WebGL 上传均参与验收。详见 `actual-app-wide-result.json`、`actual-app-compact-result.json`。

- 四个独立 WebGL 投影矩阵和标准方向；默认锁定，显式解锁后 Top 真实旋转，再锁定返回正交；按住 Shift+中键仍可平移。精确极点处朝极点方向拖动的旋转夹限为既有 Three.js OrbitControls 行为，不宣称完整原生 trackball。
- 可选共同轴联动、隐藏深度不变、独立缩放、User 独立旋转。两次进出 Quad 在每个尺寸各释放六个临时 GL context；导航阶段零 API 写入、存档字节完全不变。
- Top→Front 选择后 G X +0.25：8 个所选网格顶点；四视图均在 Enter 前实际上传同一草稿且无写入，确认仅一次 native move，四视口均回读确认数据；Ctrl+Z 恢复原网格 GPU buffers 与归档原字节。

上述记录对应本卡 CORE63 兼容补丁与最终旋转锁版本，后续 CORE65 的参考图层接入只做独立兼容回归，不把前一基线的真实浏览器结果冒称为新的实测。

## CORE-65 参考图像集成回归（独立真实浏览器）

原生 Blender 夹具中额外创建三个方向不重叠、颜色不同的 Image Empty，全部使用合成 PNG 并原生打包入 .blend。无外部图片或文件依赖；用实际 Chromium 截图逐像素辨认品红、青、黄色，而非读取模拟模型状态。用户窗显示全部三图，三正交窗各显示正确方向的图。点击 Top 对应像素选中原生参考图，修改其「透视」显示选项并应用，要求只有 User 窗的品红图消失；切换选择至 Front 参考图、Ctrl+Z 后四窗重新出现相同方向颜色且确认 .blend 字节恢复。退出后三个旧 WebGL contexts 全部失效，保留原单窗三图，没有额外写入。

```sh
blender -b -t 2 --factory-startup -Y --python-exit-code 13 --python test/modules/ui-29/make-reference-fixture.py -- /tmp/ui29-source.blend /tmp/ui29-reference-source.blend
cp test/modules/ui-29/probe-reference-browser.mjs.txt /tmp/ui29-reference-probe.mjs
node /tmp/ui29-reference-probe.mjs --app /path/to/integrated/app --source /tmp/ui29-reference-source.blend --layout wide
```

记录：`actual-app-core65-reference-result.json`。截图颜色阈值用于识别明确的三张合成测试图，不是原生 Blender 5.3.1 像素一致度。

## CORE-68 并行开发兼容性回归

在 CORE-68 候选集成上，不覆盖 CORE-63 / CORE-65 的原始结果；同样的实际浏览器功能探针重新运行。该候选同时保留参考图像与 UV 工作区功能，Quad View 内不启动独立 UV 工作区。本节仅验证 Quad View 相关功能。多套 SwiftShader 浏览器并发导致 CDP 传输超时，故改为一次运行一套浏览器，并将 CDP 传输等待上限放宽；不是性能验收，所有几何、视觉、写入和撤销断言保持不变。

实际结果：`actual-app-core68-wide-result.json` 与 `actual-app-core68-compact-result.json` 各 12 项通过，`actual-app-core68-reference-result.json` 6 项通过；三次均无未捕获浏览器异常。
