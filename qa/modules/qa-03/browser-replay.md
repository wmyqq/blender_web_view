# QA-03 主分支浏览器探索回放

这次回放固定在已认领时的 `main` 提交 `b9a24fdd563ace9f31f7adabb7a1fde89103e416`。UI-03 尚未合并，故即使本次 11 步都实测通过，正式验收仍为 `EXPLORATORY`。没有用未合并分支代替主线，也没有把浏览器行为称为原生 Blender 桌面行为。

## 环境与证据

- Chromium Headless 159.0.8154.112，1440×900 CSS px，DPR 1，WebGL2 ANGLE/Vulkan SwiftShader **软件渲染**；真实无头 Blender 4.3.2 后端。
- 只使用隔离的两套后端工作目录和一次性 Chrome 配置，初始输入是已入库的合成夹具 `qa/core-01/closed-by-mirror-start.blend` 的副本；原始夹具未改动。
- 用 CDP 发送真实键盘和鼠标输入，通过页面和实际下载检查结果。只被动观察页面自己发出的响应中的网格字段，并读取隔离工作区确认存档；没有直接调用编辑接口、注入编辑器内部状态或伪造选区。重开由 Ctrl+O 触发浏览器选择器，CDP 为实际选择器提供本次下载的文件，独立 Blender 再读该导入所落的确认文件。
- 各步骤由 [观察记录](browser-evidence/browser-evidence.json) 链接到对应原始 PNG。[实际 .blend 下载](browser-evidence/downloads/model-r3.blend) 是此合成夹具的环切结果，无用户工程数据、无 Mirror。
- 控制台状态、确认存档及截图一致：Tab 与顶点选择仍为 R0；首次 Ctrl+R 在画布出现黄色环切线，Esc 后同一页面检查区域从 180 个阈值像素降为 0，R0 字节不变。重新预览后确认居中环切至 R1，原始 8/12/5 变为 12/20/9；添加未应用的 X Mirror 为 R2，撤销为 R3，原始网格和 `.blend` 字节均精确回到 R1。Ctrl+S 下载与 R3 字节一致。独立后台的新文档用 Ctrl+O 重开，R0→R1，原始网格 12/20/9，Mirror 未恢复。
- 附带焦点诊断不是正式验收项：焦点在画布而光标移至属性栏时，Tab 仍切换编辑模式；焦点在搜索输入框时，输入 `Open` 正常，光标移回画布再 Tab 只改变网页焦点，不改变建模模式。均未写入存档。

## 复测

需要 Node ≥22.12、仓库锁定依赖、可运行的本机 Chromium/Chrome for Testing、Blender，以及 `PYTHON_BIN`（默认 `python3`）内可用的 Pillow 用于截图中间环线检测。以下命令从含本 QA 脚本的仓库运行；`APP` 是指定历史 `main` 的独立应用检出，且已按锁文件安装和构建。

```sh
git worktree add --detach /tmp/qa03-app b9a24fdd563ace9f31f7adabb7a1fde89103e416
(cd /tmp/qa03-app && npm ci && npm run build)
node qa/modules/qa-03/browser-replay.mjs --app-root /tmp/qa03-app \
  --chrome /path/to/chrome-headless-shell --blender /path/to/blender --software \
  --artifacts /tmp/qa03-new-browser-evidence
python3 qa/modules/qa-03/verify.py /tmp/qa03-new-browser-evidence/browser-evidence.json
```

输出目录不能已存在。脚本只认固定基线和固定客户区坐标；如果渲染或窗口状态不满足，会保留此前证据并明确停止后续步骤，不用直接状态写入补齐失败。当前探索记录的验证器正常返回 2（`EXPLORATORY`），不是正式通过。
