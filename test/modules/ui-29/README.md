# UI-29 · Blender 四视图导航（Issue #317）
首版功能与视觉范围：对象模式、透视、实心、无活动编辑工具/模态/局部视图/场景相机/动画预览/侧栏。使用当前真实 Blender 原生快照和 Three.js 原有场景及渲染器，非独立模拟模型。首次不支持在四视图进行物体拾取、网格编辑、Box Clip、写档视角或非默认旋转设定；恢复正常单视口后，原有编辑仍可用。

- View → Quad View、F3 → Quad View 或聚焦原视口 Ctrl+Alt+Q。原生 4.3.2 区域顺序：左上 Top、右上 User、左下 Front、右下 Right。正交三视锁定方向，右上继承原来用户透视相机。保留原模型/选区/实心着色/参考图和各方向网格，不将四个独立场景伪称 Blender 同一场景。
- 三正交使用原生轴向和长边尺度投影。默认不联动。原厂 Shift+MMB 平移；User 普通 MMB 转台旋转；锁定正交普通 MMB 不改变方向或中心；滚轮缩放采用原生 1.2 步长（首版中心缩放）。可切换 Sync View：正交距离同步且只复制共享可见世界轴中心分量，右上 User 独立。关闭后各自独立导航。
- 恢复单视口、Esc 或 Ctrl+Alt+Q 恢复。未导航 User 时不更改原相机；已导航 User 时按 Blender 退出锁定区域规则使用右上 User 最终导航姿态。本卡不把导航写成原生 .blend 更改。
- 四视图期间阻止原 canvas 与其他编辑控件的操作输入，中央 edit 再守卫；编辑域、工作区、版本或原生相机状态变更则安全退出。0 后端写入。测试真实进入、导航、退出、再进入、原单视口 native G 移动+Undo，且被禁用的 edit/orthographic 未误入。
- Linux Blender 4.3.2 已执行数学轴向与实际 WebGL 像素投影对照；Blender 背景调用 GUI screen.region_quadview 在无 GUI 的运行环境退出139，不能冒称 Blender 原生 GUI 物理操作／像素重合。纯功能视觉验证，不进行性能测试。

## 原生依据（4.3.2 标记）
- https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/screen/screen_ops.cc （region_quadview_exec）
- https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/screen/area.cc （RGN_ALIGN_QSPLIT）
- https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/space_view3d/view3d_utils.cc （ED_view3d_lock_view_from_index、view3d_boxview_sync_axis、view3d_boxview_sync、ED_view3d_quadview_update）
- https://github.com/blender/blender/blob/v4.3.2/scripts/presets/keyconfig/keymap_data/blender_default.py （stock navigation keymap）
- https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/space_view3d/view3d_navigate.cc （view3d_navigation_poll_impl）
- https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/space_view3d/view3d_navigate_view_zoom.cc （step zoom）

## 复验
    blender -b -t 1 -Y --python-exit-code 1 --python test/modules/ui-29/native-axis-oracle.py
    node --test test/modules/ui-29/quad-state.test.mjs
    npm run build
    blender -b -t 1 -Y --python-exit-code 1 --python test/modules/ui-29/make-fixture.py -- /tmp/asymmetric.blend
    CHROME_BIN=/path/to/chrome PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node test/modules/ui-29/verify-browser.mjs . /tmp/asymmetric.blend /tmp/ui29-wide
    UI29_COMPACT=1 CHROME_BIN=/path/to/chrome PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node test/modules/ui-29/verify-browser.mjs . /tmp/asymmetric.blend /tmp/ui29-compact
    python test/modules/ui-29/verify-pixels.py /tmp/ui29-wide
像素核验只针对固定纯色原生不对称立方体夹具，检查渲染的正交面轮廓与实际视口尺度，不是 Blender GUI 的像素完全复刻。
