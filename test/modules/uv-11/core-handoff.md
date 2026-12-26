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
补丁只供 CORE 主人审阅/择取，不自动修改主线公共入口。含 worker 加载、HTTP 操作白名单和历史描述、App 选区保留、F3、UV > 展开 > 智能 UV 投影、模态阻止热键和作用域失效。与原 UV-02 的共享网格/修改器/隐藏数据和规模前置限制一致；不能宣称已解除所有原生限制。下一阶段扩大实际使用面、校正贴图宽高比、原生版本一致性。

## 已证实的验收
- Vite 构建通过。
- 真 HTTP：非法角度、错误活动图层、重复面 ID 422，原档字节完全不变。成功请求产生 revision +1；独立 Blender 4.3.2 重开，所选角点修改，拓扑/其它 UV/未选角点不变，源档字节不变；Undo 原档字节完全一致。
- 真 Chromium（1440×900、软件 WebGL，非性能测试）：编辑面模式全选立方体 6 面，经 F3 中文搜索打开参数窗口，Esc 无 POST 且确认档不变；再次从视口顶部 UV > 展开 > 智能 UV 投影点击，唯一 uv_smart_project 请求（66°、原生默认全部参数），R0→R1；Ctrl+Z R2，恢复原确认档 SHA。另一次独立 F3 直接确认成功。
- 实际运行仅为暂时接线候选，不是主线。尚未验 Blender 5.3.1、非方图贴图校正、U 快捷键（现有项目没有此快捷键）、紧凑布局。
- 浏览器复验脚本作为 .txt 留在叶目录，复制到仓库根目录再运行，避免 Node 默认发现执行全流程。脚本使用自己的本地 server/CDP，不访问真实账号，不启动外部 Work/Codex。
```sh
cp test/modules/uv-11/probe-browser.mjs.txt ./uv11-probe-browser.mjs
blender -b --factory-startup --python-expr "import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.mesh.primitive_cube_add(); m=bpy.context.object.data; m.uv_layers.new(name='Other'); m.uv_layers.active_index=0; [setattr(u,'vector',(i*.17,i*.07)) for i,u in enumerate(m.uv_layers.active.uv)]; bpy.ops.wm.save_as_mainfile(filepath='/tmp/uv11-cube.blend')"
node uv11-probe-browser.mjs --app "$PWD" --source /tmp/uv11-cube.blend --chrome /path/to/chrome-headless-shell --leaf b56accc
```
请 CORE 在最新 main 检查补丁冲突，接线及确认 UI 后反馈。本卡仍在开发，不抢领下一张。
