# UI-30 · UV Editing 原生布局对照与 CORE 接线交接

- 任务：[UI-30 #318](https://github.com/wmyqq/blender_web_view/issues/318)，依赖现有 UV-01 查看/缩放与 UI-01 工作区 AreaDock。本卡是独立网页布局叶模块及验收：UV 左、3D 右的中央编辑区、独立区域尺寸/焦点/视位。不修改公共 App、viewport、worker 或全局 UI 规则，不代替已有 UV 编辑/选区 broker。
- 本卡适配 Blender 原生 UV Workspace 的布局比例和区域职责，不声称 5.3.1 原生实时 UI、完整 Blender 操作/主题像素一致。以下 CORE 接线是提案，不是当前已开放的正式入口。

## 原生 Blender 4.3.2 工厂启动区域实测

独立运行当前云机安装的真实 Blender：
~~~sh
blender -b --factory-startup -t 2 --python-expr '<只读 bpy.data.workspaces["UV Editing"].screens、area 和 region 几何>'
~~~

实际 `bpy.app.version_string=4.3.2`，`build_hash=Unknown`（此安装包未报告提交 hash）。原生 UV Editing screen 保存的 area 数据（x/y 为 Blender screen 坐标，Y 向上）：

| Area | ui_type | x | y | w | h |
| --- | --- | ---: | ---: | ---: | ---: |
| IMAGE_EDITOR | UV | 0 | 20 | 802 | 1034 |
| VIEW_3D | VIEW_3D | 803 | 20 | 783 | 1034 |
| OUTLINER | OUTLINER | 1587 | 872 | 333 | 182 |
| PROPERTIES | PROPERTIES | 1587 | 20 | 333 | 851 |

中央 UV/3D 等高、左 UV 右 3D，有 1 px 间隙。左区占可分配净宽 `802/(802+783)=0.505993690851735`。右侧 Outliner/Properties 属于独立外层 dock，不能计入中央分屏比值。UV、3D 的 HEADER 和 TOOL_HEADER 均为 26 px，两个 editor toolbar 可见。

另一独立只读启动探针：SpaceImageEditor.mode=UV，image=null，zoom=[1,1]，toolbar=true、sidebar=false、header=true；VIEW_3D lens=50，view_distance≈14.988801，PERSP。后台 context window 为 0×0，**这是原生 startup 保存的区域和视位默认值，不是实时 Blender 窗口**。没有原生 GUI 焦点/滚轮/DPR、5.3.1 原生或像素证据，不能把上述数字当作浏览器实际缩放的固定值。

## 独立叶层接口

- `src/modules/ui-30/uv-workspace-layout.mjs`：导出 `NATIVE_UV_WORKSPACE`、`DEFAULT_UV_RATIO`、`UV_STACK_BREAKPOINT=550`、`arrangeUvWorkspace(width,height,ratio,open)` 和 `resizeUvWorkspace(layout,pixels)`。使用 CSS client 整数尺寸，关闭时 viewport 填满中央容器。宽度 >550 为 x 轴左右；≤550 为 y 轴上下（UV 在上、3D 在下），这是响应式网页适配，不是 Blender 原生布局结论。常规最小尺寸 x 轴 UV 220px、3D 300px，y 轴 UV 120px、3D 160px；受限空间按比例缩减最低需求，极小区域允许零尺寸，无越界。1px separator 占独立布局空间，实际可操作 hit area 为 9px overlay，不改变真实净宽。布局返回各区域 rect、axis、实际/可调整尺寸边界及 preferred ratio，区分临时受限位置与用户设定比值。
- `src/modules/ui-30/UvWorkspace.vue`：独立 adapter，props `open/workspaceKey/canChange/initialRatio`，named slots `uv` 和 `viewport`，事件 `ratio-change {workspaceKey,axis,ratio}`、`focus-region`，暴露 `reset()` 当前工作区与 `resetDocument()` 全部局部状态重置。不创建 3D renderer、UV renderer、全局键盘代理、UV 选区或编辑协议。
- 保存值以 workspaceKey + x/y axis 分开记忆（当前组件/文档本地），不互相污染。UV 关闭后重开恢复分屏比例；UV slot 本身随 open 挂载/卸载，不承诺已有 UV 自定义 zoom 跨关闭保留；3D slot 始终稳定挂载，不因 UV 开关/比例改变重建真实 canvas。窄屏变化保留宽屏独立比值。
- separator 支持 pointer-capture 暂态拖动，只有合法、仍同 scope 的结束才提交比例事件；禁用、尺寸/工作区变化、取消/capture 丢失退出并丢弃 stale draft。正交方向箭头每次 8px、Shift 32px，Home/End 到当前可行边界，Esc 取消拖动；其键盘和滚轮不得泄漏为 UV/3D 编辑命令。ARIA separator 暴露 orientation/当前/边界/禁用状态。
- UV 与 3D wrappers 分别标识实际区域 `uv-plane` 与 `viewport`，focus-in 只通知 region；separator 为独立 `uv-layout-separator` control。UV 的 key/wheel 本地 child 处理后停止向上冒泡（不能阻止 document capture-phase 的已有监听，CORE 须继续 honor region 和控件语义）。关闭时仅 UV/分隔条消失的焦点回到 3D slot 中的明确 `[data-ui30-return-focus]`、实际可聚焦 canvas 或 viewport fallback；不夺取其他控件/弹窗 focus，不凭鼠标 hover 猜测 ownership。
- UI 不发布任何 Blender 写入、命令、UV 选区、更改 scene revision、撤销/保存或全局焦点路由。允许调整 split 不意味着授权 UV 编辑。

## CORE 公共接线边界

当前主干事实：

- `server/worker.py ui_layout()` 已读取各种原生 workspace screen 的 areas `{kind,ui,x,y,w,h}` 和 VIEW_3D 视位。现行 `src/native-layout.js derivePanels()` 只接受 VIEW_3D、OUTLINER、PROPERTIES 和可选 TIMELINE；遇到额外 IMAGE_EDITOR 会回退既有 defaultPanels。不可仅从单一 VIEW_3D 宽度推算 UV Editing 中央比例。
- `src/App.vue` 当前 workspace 列表为 layout/model/inspect，活动 native layout 只映射 Modeling/Layout。UV 经 `uvOpen/uvVisible` 单独打开；现有 .uv-split 左列 .85fr、右列 1fr、1px gap，宽度 ≤550 上下堆叠。**正式原生 UV Editing 工作区尚未接线**。
- UV-01 `src/modules/uv-01/UvViewer.vue` 自带 ResizeObserver → measure()、fitUv/panUv/zoomUv、独立 canvas/overlay。自定义视位在 resize 时维持中心与相对 fitScale 比例，不等于绝对像素 zoom 固定。滚轮在自身 surface 缩放、不消费 Ctrl/Meta，UV 中键拖动与 Home/+/- 在原组件本地处理。viewKey（对象/图层 scope）变化会 fit；关闭 v-if 可卸载 UV 查看器。比例持久与 UV 视位跨关闭持久不可混为一谈。
- `AreaDock` 外层保存右栏/底栏/大纲局部布局，使用 v-show 稳定保留 viewport slot；`canChangeDock()` 拒绝 busy/数值变换/当前拖动等禁止状态。UV adapter 仅是中央 viewport slot 子区域，不接管外层区域树或分隔逻辑。
- UI-03 `getKeyboardContext()` 通过 actual event.composedPath/focused element 解析 region/text/control/popup；现有 App.keyboard() 对 UV-plane、文本/控件/弹窗早退出，3D 关键快捷键额外要求真实 3D canvas focus。UV-01 本身已有 data-ui-region="uv-plane"；App.closeUv() nextTick 聚焦 3D canvas。不要重建全局 router，也不要叠加无条件抢焦点的监听。

推荐 CORE 接线：

1. 在确切 native workspace（如 UV Editing）获得经过验证的唯一 IMAGE_EDITOR/ui=UV、唯一 VIEW_3D 同一屏幕且等高相邻的中央 pair；从两区净宽推导初始 ratio，外层 AreaDock 则使用联合 extent 与真实 sidebar；原生缺失、自定义复杂布局或无法证明 pair 时明确网页回退/禁用，不伪造原生几何。保留 Layout/Modeling/Inspect、timeline 的既有路径。
2. 在现有 AreaDock 的 viewport named slot 内使用本组件替换局部 .uv-split。将现有 UvViewer + UVEditCanvas 完整放入 uv slot，现有唯一 .viewport-panel/.view host 放入 viewport slot；保持真实 3D component/canvas key 不变。UV 已有 revision、对象/图层、显示及操作手势 guard 必须保留；不得用 ratio/focus 事件自动执行 UV 命令或同步选区。
3. workspace tab、native referenceSpace、外层 panels 联合 extent、当前文档 overrides/resetDocument、关闭 UV/全屏/恢复由 CORE 明确接入；新文档使旧工作区 ratio 和异步 UV 请求失效。若同名/同 key 的原生 area baseline 在外部变化，应切换带 screen/layout identity 的 workspaceKey 或在修改 initialRatio 之前 resetDocument/cancel（当前叶组件不把同 key 的 initialRatio 变化当独立文档切换信号）。使用 canChange 回调对 pointer/keyboard 实时限制，禁止 stale 手势重放。reset 当前 workspace 与 resetDocument 全部局部状态须调用相应方法。
4. 真实事件的 region 继续由实际目标和 UI-03 决定。separator 作为本地 control，不能将其 Arrow/Home/End 当成 UV 选择、原生 3D 视图或全局命令。保留 UV/3D 独立轮滚/中键及局部焦点。拖动尺寸仅触发各自已有 resize，不将 pane ratio 写入 UV wheel scale 或 3D camera；关闭时让 adapter/现有 closeUv 的焦点回退协调，**不要叠加对外部弹窗/输入的无条件抢焦点**。
5. 区分 UV area 与 UV 选区：本卡不实现 UV/3D 互选、同步 broker、选区命令编辑、原生工作区保存或跨文档视位持久。不得修改 `uvMap`、对象/原始索引、scene revision、UV/3D selection、历史或源 .blend。接线后回归其他 workspace、Solid/Wireframe、选区以及 UV 编辑。
6. 正式入口须在真实产品验证 workspace tab 切换、原生布局映射、3D canvas identity、UV/3D resize/zoom 独立、拖动/键盘焦点、窄屏、禁止状态、resetDocument、UV 操作及 UI-03 shortcut router。叶层 fixture 通过不代表以上生产完整验收。

## 验收矩阵

| 层次 | 目标 | 状态 |
| --- | --- | --- |
| 原生 startup | 真实 Blender 4.3.2 工厂 UV Editing screen 中央两区尺寸、比例、独立侧栏 | 已如上只读验证；不是实时 Blender 窗口 |
| 独立布局/DOM | 宽/窄区域边界与比例、pointer/键盘/取消/禁用、工作区比值恢复/reset/关闭、slot identity 与焦点 | 通过下述独立布局与浏览器实测范围 |
| 独立浏览器 | 真实 Chrome 编辑器 slot fixture，观察 CSS 区域、实际 pointer/keyboard、UV/3D 焦点和局部 zoom 行为，3D slot 保持 | 通过下述实际 Chrome 独立 fixture；非生产 App |
| CORE 生产入口 | 真实 App workspace tab/native outer layout、UV 及 3D 的实际操作和焦点/缩放、UI03 其他快捷命令及工作区回归 | 待 CORE 公共接线和全产品验收 |

不将后台 Blender startup 比例、模拟控件或局部 DOM 测试宣传为完整 Blender UV 工作区的实时原生焦点/缩放或像素级一致。

### 最终独立验收记录

- 真实 Blender 4.3.2 启动原生探针与 Node 布局/Chrome fixture 全部 6/6 通过，零失败/跳过。固定独立 Chrome for Testing 159.0.8154.112 的正常浏览器沙箱复测：`CHROME_BIN=/absolute/path/to/chrome-headless-shell node --test test/modules/ui-30/*.test.mjs`。测试目录 `test/modules/ui-30/`：`native-uv-workspace.test.mjs`、`probe_native_uv_workspace.py`、`uv-workspace-layout.test.mjs`、`uv-workspace-browser.test.mjs`、`browser/index.html`、`browser/main.mjs`。
- 最终受测文件：`src/modules/ui-30/UvWorkspace.vue` SHA256 `ba46edaba4f00f3f988968188e2de988ebf7466b173e4579ad2c7b2ce7ddb5d1`；`uv-workspace-layout.mjs` SHA256 `eafa5ec71807f223988c1542e6174514b51c690d6c7c56c78c60d3738fb47802`。独立 Vue/Chrome 真实 fixture 使用现有实际 UV-01 UvViewer 2D canvas；另一侧是独立 Three.js WebGL camera 测试 slot，而非生产 App.vue 的真实 3D viewport。
- 真实浏览器 host 1586×1034：左 UV 802×1034，右 3D 783×1034，中间实际 1px，separator hit 9px，ARIA vertical=51%。真实 pointer 拖动 +95px，UV=897，一次 commit；键盘 8/Shift32，Esc 恢复 873，Home UV 最小 220、End 3D 最小 300，reset=802。已验证非响应式外部 grab 禁止时，即使 ARIA 缓存仍 enable，也阻止 pointer/keyboard 写比例。
- 真实 UV01 wheel 与键盘缩放使 UV 相对 fit 比从 1 变为 1.7916617682，独立 3D camera zoom 单独从 1 到 1.16183424。互相操作不改变对方 zoom，正确区域 focus，UV 键盘/wheel 不泄漏到测试外层冒泡监听。resize/宽窄切换时已挂载 UV 相对 zoom 保持；宽 UV 565、窄叠放 UV 311，各 axis 比值独立恢复，活动拖动因容器 resize 取消、无额外 commit。
- workspace 切换保留已提交比值，关闭时 UV/分隔条失去的焦点正确返回 3D，对外部控件焦点不夺取。经过 3 次 UV 关闭，3D mount=1/unmount=0；最终卸载 UV mount/unmount=4/4、3D=1/1。证明真实独立 Vue slot 的生命周期，不声称正式 App 3D Viewport/全部 native 操作已通过。
- 仅独立的 native startup、CPU layout 和真实浏览器 fixture 验收。5.3.1 原生、实际 Blender GUI 屏幕 focus/zoom、正式 App UV workspace tab/outer dock/native 3D 操作、现有选区 broker 及核心全量回归均不可提前宣称通过。
