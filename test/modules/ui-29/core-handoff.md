# UI-29 · Quad View 四视图

Issue #317；认领基线 4124299d86f50bff4509eef942399e64ed4a4450。独立叶模块＋ CORE 接线补丁，公开 UI 文件由 CORE 处理，README 保持简短。

Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
Claim: https://github.com/wmyqq/blender_web_view/issues/317#issuecomment-8110277126

## 原生版面和功能

- Blender 4.3.2 官方源码 [screen_ops.cc](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/screen/screen_ops.cc)、[area.cc](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/screen/area.cc)、[view3d_utils.cc](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/space_view3d/view3d_utils.cc) 与[手册](https://docs.blender.org/manual/en/4.3/editors/3dview/navigate/views.html)确认四视口顺序：**左上 Top 正交，右上原用户视角（保留原透视/正交），左下 Front 正交，右下 Right 正交**。通过 View→Area→Toggle Quad View / Ctrl+Alt+Q 进入或返回单视口。不是用一张静态纹理复制四块画面。
- 每窗实际使用已有 viewport Three.js 工厂、独立 WebGL renderer/camera/OrbitControls、共享原生网格/选区/预览。src/modules/ui-29/quad-view-layout.mjs 保持原主 renderer host 贯穿单视口/四视口；固定 CSS grid 区域、活动窗实际 DOM 第一（兼容旧 host canvas query）；鼠标、滚轮、焦点与活动窗切换受操作守卫，关闭销毁三个可变窗，显式释放其 WebGL context，原主 renderer 保留。不会复制 archive、增加历史档或写 native camera。
- quad-view-controller.mjs 以 viewport-compatible facade 转发实际活跃窗的读取/拾取/提交/相机操作；共享 setMesh/setState 及 App 原生探针预览 broadcast；从实际 viewport draft 回调转发局部普通 G / TransformControls 顶点或对象矩阵草稿到其他三窗，取消/提交/authority 变化清理。不存在第二份编辑命令；实际 native preview/save 仍由原 App/worker 接管。
- 每窗方向 Gizmo 使用现有真实 camera 投影的六轴端点，不是生成假方向图；点击时仅激活并更改对应 viewport，守卫拒绝操作期间点击，焦点恢复 canvas，切换后根据 active-only scope 重绘手柄。退出则恢复 App 原单视图 Gizmo。
- 默认锁定三个标准正交视口的旋转（遵 native 默认），可显式解锁以独立旋转、投影及方向导航；解锁自动关闭中心联动，重新锁定复原三个标准正交方向并保留中心/ apparent span。联动正交中心默认关闭（遵 native 默认）。打开时固定侧窗 Top XY/Front XZ/Right YZ 按共同轴同步（Top–Front X、Top–Right Y、Front–Right Z），各自深度/缩放仍独立，右上 User 不跟随。此为卡需求「联动中心、独立导航」；Blender 原生 Sync Zoom/Pan 还会同步 zoom，非完整 native Sync Zoom/Pan 等价。只有锁定标准侧窗时才允许联动；解除锁定仍保留独立导航。
- 普通退出保留 **当前右上 User 相机状态**，即使从 Front/Right/Top 触发（native locked quad exit 行为）；用户未改变 User 时，恢复前后原始姿态相同；内部可显式 quadExit({restoreOriginal:true}) 复原进入前姿态，但 UI 默认不丢弃用户导航改动。原生 unlocked 区域退出可保留不同活动窗，本卡未实现全部 native 锁定属性。文档/工作区切换强制退出不恢复陈旧 pose；场景相机、局部视图、保存原单视角限定先恢复单视口，防止混淆不同相机。
- quadSnapshot() 返回 enabled/activeId/linked/view/projection 及各窗 pose，quadSetRotationLocked(boolean)、quadSetLinked(boolean)、quadSetActive(id)、quadEnter/Exit/Toggle()。App 状态保持本地；viewport.js 增加 quadGetCenter/quadSetCenter/quadBusy/quadDraftPreview 和 observer callback，不涉及 server/worker 或 .blend 文件规则。

## 接入

- core-integration.patch 基于认领时 4124299；core-integration-after-core63.patch 基于另一 Dot 同期合并的 9aee182（UV Transform CORE63），均只涉及 App.vue 与 viewport.js；只选与实际基线匹配的补丁、先 git apply --check，若其他 CORE 公共代码已变须重基，不整块覆盖。初始化以 leaf wrapper 替换现有 viewport factory 调用，同时保留真实 handlers；原 edit API 未改变。
- UI 模态 guard 保留原控制逻辑，Ctrl+Alt+Q 仅活动 3D canvas 在真实焦点且可切换时消费；View→Area 提供同一入口。源档不自动保存四视图分割或相机。

## 复验与限制

- 9/9 leaf controller 单元＋1/1 Chromium layout/gizmo（CORE65 参考图共享新增独立测试；完成样式命名后布局重验），含永久原主视口、创建失败回滚、共享 mesh/state、活动单写、方向点击、共同轴联动、草稿 relays/清理、精确保留当前 User。宽窄实际 DOM 布局、滚轮/焦点守卫、单视口恢复验证。
- 94/94 现有共享 App 路由回归，在认领期和 CORE63 两个接线基线均通过；Vite 构建通过。实际 4.3.2 原生源码对照以及真实应用 WebGL 视图方向/布局检查，详见 native-verification.md。不声称 Blender 5.3.1 原生 GUI 像素级一致；本卡不做性能测试。
- make-quad-fixture.py 与 probe-browser.mjs.txt 是真实本机浏览器功能验收脚本。详见 native-verification.md 的运行命令；用 actual event/CDP 而不是伪造画面。任何复杂变换未能完整即时跨 pane 时，已确认网格仍从真实 native 存档回读全部刷新。
- 最终 CORE63 接线真实 Chromium 宽屏 1440×900 与紧凑 1000×720 各 12 项全通过，零未处理异常。四视图实际 WebGL 矩阵/逐窗拾取/旋转锁及解锁/共同轴联动/独立缩放/保留当前 User/6 个临时 GL context 回收均实测；导航零写入且原生存档字节一致。真实 Top→Front G X +0.25，把 8 个所选网格点同步到四窗草稿（Enter 前无写入），只执行一次 native move，确认回读与 Ctrl+Z 原始 GPU buffer、归档字节精确恢复。两份 JSON 是对应旧基线的原始证据。精确 Top 极点朝极点方向拖动仍受已有 OrbitControls 夹限，不宣称完整 native trackball。

## 并发 CORE65 / CORE68 / CORE66 协调

- CORE65 a47164b：原生打包参考图共享广播、每窗初始化及异步加载权限；同一真实 native 内容读取，所有写操作保持活动窗唯一。CORE65 隔离接线真实 Chromium 6 项通过：三张合成色彩图按原生朝向显示；Top 像素拾取→R1 修改透视显示，仅 User 品红消失；Front 拾取→R2 Undo，原 archive 字节及四窗像素颜色恢复；退出释放三个 GL context，只有修改及 Undo 两个写入。详见 `actual-app-core65-reference-result.json`。CORE65 两个 140 项共享 App 测试各 61 pass / 79 fail（原 main 与候选同样已有 reference 模拟字段缺失）；独立临时 fixture 补齐后 140/140 pass，未改公共测试。
- CORE68 7a38544 在本卡开发中已经合入另一 Dot 的真实 scissor 导航-only 四视图和 UV30 工作区。遵用户要求沟通 [冲突评论](https://github.com/wmyqq/blender_web_view/issues/317#issuecomment-8110776680) 与 `core68-coordination.md`。独立叶 CSS 字节不变，改为 `quad-view-controller.css`，主分支的 `quad-view.css` 及原 Quad 导航模块完整保留。
- `core-integration-after-core68-proposed.patch`（7a38544 基线）是新**候选**：仅接管四视图公共入口并保留 F3/UV30/REF，支持实际跨窗编辑；UV30 已打开时禁止 Quad，打开 UV 面板或切换 workspace 时退出 Quad，保持原 UV 状态及布局。旧导航-only 回归仍作为历史证据保留，不假称其与新编辑能力相同。`core-integration-after-core66-proposed.patch`（67e1b5a）也保留最新 Bridge 原生操作；各补丁须先用对应基线做 apply check。这里仅提供独立实现和接线候选，不在本卡直接覆写主分支公共文件。
- CORE68 候选真实 Chromium 串行复验：宽屏、紧凑各 12/12，无未处理异常。实测草稿 GPU buffer 上传、确认数据上传，唯一 native move，Undo 字节精确、每个布局六个释放的 WebGL contexts。`actual-app-core68-wide-result.json`／`actual-app-core68-compact-result.json` 是 CORE68 接线后的独立原始证据。普通窄布局 UV 保留真实浏览器验收通过（旧普通 UV open/closed 状态与几何恢复、专用 UV 横向布局、归档原字节、零写入）。CORE68 旧共享 App 140 项在未补 fixture 时与原 main 同 61/140；临时 fixture 补齐后 140/140，通过的临时测试不替换公共测试。CORE66 候选保留 Bridge，正反向 apply check、Vite production build 和 viewport 语法通过；不把 CORE68 的浏览器证据冒称为 CORE66 实测。之后的 CORE67 bb7a9f6 已继续修改公共 App，统一入口前须重新同步、检查及验证。

- CORE68 候选：三次独立实际回归合计 30/30（wide 12、compact 12、参考图 6），零未处理异常。F3 搜索/Enter 三次建起真实四窗；进入 UV Workspace 自动退出 Quad，UV workspace（对象/编辑模式）与普通 UV viewer 打开时无法重复进入 Quad，F3 UV Viewer 退出 Quad，关闭 UV 后可以进入，Ctrl+Alt+Q 返回单窗；该联动实际测试归档字节不变、零 POST、零 JS 异常。原始 CORE68 `ui30-browser.mjs.txt` 的 UV wheel 后 3D 截图 SHA 比较，在未改动的 7a38544 与候选中发生完全相同的失败（before `d03e2993f3e47f05668eaa054132905f9d3f05c78f4947450ebe987fa09c4943`，after `770531667e0a4b48dbfa015ebb181ce637f58f2a5b230cf667e003ad310635ce`）；不将该遗留问题记为通过或候选新增回归，保留原测试。
- 遗留 UI30 截图差异定位：未改动 CORE68 的原生视图仅 15/369754 像素有差异（539×686，最大单色通道差 1/255，位于右上 Gizmo），UV 滚轮前后实际 WebGL modelView/projection 相同；真实 3D 滚轮则改变 modelView。独立原始基线诊断的 UV 独立缩放/拖动、焦点、布局、恢复及归档验证均通过。保留原失败断言和独立证据，不把诊断替代原截图验收。见 `actual-app-core68-uv-compatibility-result.json`、`probe-core68-uv-pixel-diagnostic.mjs.txt`、`probe-core68-uv-compatibility.mjs.txt`。
