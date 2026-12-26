# UV-11 → CORE 交接（2026-12-27）
关联 #298 / PR #299。当前分支叶实现已通过三组复杂拓扑原生对照、真实 Chrome 参数对话框；公共入口仍由另一 Dot 管理。

## 可复现的临时接线
基于 main 1cf71ac 与 leaf b56accc 的临时 worktree：
```sh
git apply --check test/modules/uv-11/core-integration.patch
git apply test/modules/uv-11/core-integration.patch
npm run build
cp test/modules/uv-11/probe-http.mjs.txt ./uv11-probe-http.mjs
node ./uv11-probe-http.mjs
```
补丁只供 CORE 主人审阅/择取，不自动修改主线公共入口。含 worker 加载、HTTP 操作白名单和历史描述、App 选区保留、F3、UV > 展开 > 智能 UV 投影、模态阻止热键和作用域失效。更新后的独立 smart_project_block 与 smartProjectEligibility 使用原生网格总上限（30000元素/120000角点），不再继承 UV-02 的固定面数、未选隐藏面、修改器、形态键限制。共享、链接、锁定及无效选择仍拒绝；全局网页可编辑状态目前对形态键网格仍关闭，需 CORE 后续结合 KEY 卡处理。

## 已证实的验收
- Vite 构建通过。
- 真 HTTP：非法角度、错误活动图层、重复面 ID 422，原档字节完全不变。成功请求产生 revision +1；独立 Blender 4.3.2 重开，所选角点修改，拓扑/其它 UV/未选角点不变，源档字节不变；Undo 原档字节完全一致。
- 真 Chromium（1440×900、软件 WebGL，非性能测试）：编辑面模式全选立方体 6 面，经 F3 中文搜索打开参数窗口，Esc 无 POST 且确认档不变；再次从视口顶部 UV > 展开 > 智能 UV 投影点击，唯一 uv_smart_project 请求（66°、原生默认全部参数），R0→R1；Ctrl+Z R2，恢复原确认档 SHA。另一次独立 F3 直接确认成功。
- 实际运行仅为暂时接线候选，不是主线。尚未验 Blender 5.3.1、U 快捷键（现有项目没有此快捷键）、紧凑布局。
- 浏览器复验脚本作为 .txt 留在叶目录，复制到仓库根目录再运行，避免 Node 默认发现执行全流程。脚本使用自己的本地 server/CDP，不访问真实账号，不启动外部 Work/Codex。
```sh
cp test/modules/uv-11/probe-browser.mjs.txt ./uv11-probe-browser.mjs
blender -b --factory-startup --python-expr "import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.mesh.primitive_cube_add(); m=bpy.context.object.data; m.uv_layers.new(name='Other'); m.uv_layers.active_index=0; [setattr(u,'vector',(i*.17,i*.07)) for i,u in enumerate(m.uv_layers.active.uv)]; bpy.ops.wm.save_as_mainfile(filepath='/tmp/uv11-cube.blend')"
node uv11-probe-browser.mjs --app "$PWD" --source /tmp/uv11-cube.blend --chrome /path/to/chrome-headless-shell --leaf b56accc
```
请 CORE 在最新 main 检查补丁冲突，接线及确认 UI 后反馈。本卡仍在开发，不抢领下一张。


## 02:36 扩展范围（覆盖旧 UV-02 前置限制）
- 根据 Blender 4.3.2 [官方原生实现](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/uvedit/uvedit_unwrap_ops.cc) ，校正宽高比使用活动面的材质图像；发现对象级材质覆盖未被临时网格对象继承，已复现并修正。独立原生五组误差均为 0，校正开关实际产生最大 0.458–0.667 UV 差，真实 512×128 / 128×512 图像。原始有效材质、基网格坐标、其它 UV、固定点/隐藏状态、形态键数据、修改器不变。
- 3249 面 / 12996 角点选择对照误差 0；无需原 UV-02 的 2000 面 / 12000 角点限制，仍遵循统一网格限制。
- 真实 HTTP 三组（含未选隐藏面、禁用 Mirror、形态键）均成功，下载重开、原始拓扑/属性/选择/其他 UV 保留，Undo 字节一致；尝试选隐藏面 422 无写入。网页全局形态键编辑限制仍存在，不宣称 KEY 卡已完成。
- 运行：`blender -b --factory-startup --python-exit-code 1 --python test/modules/uv-11/test_smart_project_scope.py`；Node 5/5，Chrome 叶对话框 1/1。
- 追加 HTTP 验证：`cp test/modules/uv-11/probe-http-scope.mjs.txt ./uv11-probe-http-scope.mjs; node ./uv11-probe-http-scope.mjs`（先接线）。

## 03:07 最后一轮独立验收
- 真实 Chromium 1000×720 紧凑菜单：F3 搜索 Esc 不写入；建模菜单 > UV > 智能 UV 投影实点，六面唯一确认，R0→R1；Ctrl+Z R2 原档 SHA 恢复。复验脚本新增 `--layout compact`（默认 wide）。第一次 CDP 事件与文件轮询竞争，修正验证脚本等待事件后通过；无需改产品入口。
- 实际打包 3 张 PNG（128×128、512×128、128×512）及 OBJECT 材质覆盖：真实 HTTP 投影，下载的 .blend 独立重开，对照直接 Blender operator UV 坐标误差 0，开启/关闭比例校正实际差 0.4583333；3 张打包图像 SHA、有效材质、拓扑、活动面、其他 UV 都保持，Undo 字节相同。可运行 `cp test/modules/uv-11/probe-http-packed.mjs.txt ./uv11-probe-http-packed.mjs; node ./uv11-probe-http-packed.mjs`（先接线）。
- **请 CORE 接线**：本叶模块、临时接线及上述功能验收已完成；公共入口依然未合入，U 快捷键与当前网页的形态键可编辑状态仍需 CORE。请在 main 集成独立叶模块和补丁、复验并反馈；不要提前把 UV-11 标记为网页全功能已完成。

## 03:40：原生 U 指针菜单交接（UV-11）
- 新增独立 `src/modules/uv-11/UvPointerMenu.vue`、`uv-pointer-menu.mjs`。根据已安装 Blender 4.3.2 的 `VIEW3D_MT_uv_map`、`IMAGE_MT_uvs_unwrap`、默认 keymap 的 U 路由：展开子菜单 → 从视角投影 → 接缝 → 重置；不混入产品特有 UV 编辑器扩展。尚未实现的操作禁用，已有操作复用实时顶部 UV 注册表而非另写命令。
- 只响应聚焦 3D 编辑画布的无修饰 U；Esc、Tab、外部焦点/点击、窗口变化取消；鼠标/方向键进入子菜单，宽屏双栏，窄屏单栏返回。作用域捕获点、网格、对象、历史版本、活动 UV、选择与工作区；确认前再检查当前允许列表。菜单本身不写存档。
- **公共接线顺序**：在最新 main 检查并先移植 `core-integration.patch`，再移植 `core-u-menu.patch`（后者以第一份接线后的 App.vue 为基准）。两份补丁均为交接，不自动提交公共文件；CORE 仍须审阅并确认。
- 独立 Node 7/7（含本卡原 5 项和新 U 菜单 2 项），Vite 构建通过。实际 Chromium 1440×900（右侧子菜单）、850×680（左侧展开）、720×680（单栏回退）：U 只在编辑模式打开，菜单边界在画布内；禁用 Lightmap Pack；键盘选择智能 UV 后 Esc 零写；鼠标选择后确认六面一次提交，Ctrl+Z 恢复原档 SHA。未声明 5.3.1 像素级一致或其他未实现 UV 工具已完成。
- 复验：`cp test/modules/uv-11/probe-u-browser.mjs.txt ./uv11-probe-u-browser.mjs`，按上文创建 /tmp/uv11-cube.blend；`node uv11-probe-u-browser.mjs --app "$PWD" --source /tmp/uv11-cube.blend --chrome /path/to/chrome-headless-shell --layout wide`（另 `compact`、`narrow`）。
