# QA-01 原生截图采集

本轮状态：**未验原生像素**。本云机无独立 GUI 会话；本地 Unix 套接字无法创建，Xorg dummy 也未能打开 local/unix 监听器。已用后台进程读取到 Blender 4.3.2，发行包未报告可识别构建哈希。仓库的 `docs/baseline-5.3.1.json` 是目标构建 `6dba84d904e6` 的无头布局记录，不是原生位图。此次没有位图、同场景浏览器配对、原生 GPU 后端、物理尺寸或缩放的实测结果，见 `native-status.json`。

## 复测：先建立独立窗口，再捕获原始物理像素

- 在有图形会话的**测试环境**使用可信的 Blender 5.3.1 可执行文件。先核对实际的 `--version` 和哈希，不把未知、不同构建、软件 OpenGL 或其他平台的结果混成目标实测。使用工厂默认场景即可；若捕获另一个用例，仅用可信合成 `.blend`，在原生命令的 `--python` 前加入该输入，且 `--disable-autoexec` 必须在载入文件前。
- 单独启动一个 Blender 窗口，不接入用户日常桌面，不使用已有主题或配置。用相同工作区、模型、显示模式、主题、语言、平台、分辨率、DPI 与缩放重现候选。先确认该环境的实际显示缩放；传入的 `--display-scale` 是**操作者实测或受控配置**，不是从 `--window-geometry` 推断。以下示例要求 X11 独立虚拟屏以 1× 显示配置运行。若需软件 OpenGL，先在测试环境显式选择并记录版本，不宣称硬件路径。
- 试行命令如下；本机没有通过 GUI 执行这一分支。PNG 原样保存，不包含 X 根屏或用户桌面。应人工检查 PNG 没有启动浮层、对话框、临时提示或其他场景污染；脚本不会凭区域几何判断画面内容。若 1920×1080 的**窗口请求参数**没有形成同尺寸的**原始客户区 PNG**，脚本明确拒绝该对照，不缩放或裁切冒充。

```sh
export BLENDER_BIN=/path/to/verified/blender
"$BLENDER_BIN" --version
WORK="$(mktemp -d)"
mkdir -p "$WORK/config" "$WORK/cache"
env -u DISPLAY -u WAYLAND_DISPLAY \
  BLENDER_USER_CONFIG="$WORK/config" XDG_CACHE_HOME="$WORK/cache" \
  xvfb-run -a -s '-screen 0 1920x1080x24 -dpi 96 -nolisten tcp' \
  "$BLENDER_BIN" --factory-startup --disable-autoexec --window-geometry 0 0 1920 1080 \
  --python-exit-code 1 --python qa/modules/qa-01/capture_native.py -- \
  --png "$WORK/native.png" --metadata "$WORK/native.json" \
  --workspace Layout --case factory-default --display-scale 1 --client-px 1920 1080 --delay 5 --quit
```

使用 1366×768 或 Modeling 时同时替换虚屏参数、客户区尺寸和工作区名，使用新的输出路径。所有输出采用独占创建，不覆盖旧文件。没有独立 GUI 时，可从后台收集构建信息：

```sh
"$BLENDER_BIN" --background --factory-startup --disable-autoexec --python-exit-code 1 \
  --python qa/modules/qa-01/capture_native.py -- --probe-only --metadata "$WORK/headless-probe.json"
```

## 输出含义与配对

- GUI 成功会生成 `captureKind: "native-gui"` 和 `status: "captured-not-compared"`。还没有任何像素一致结论；必须有独立的同构建浏览器候选。后台探针或 GUI 失败只生成 `status: "unverified"`，不是有效参考侧车文件。
- 客户区尺寸取原始 PNG IHDR，设备像素比取 PNG 尺寸相对 Blender Window 坐标的等比关系，DPI、UI 缩放取 Blender 活跃偏好；另记录显示缩放、显卡后端、主题、工作区、屏幕、场景与模式。原生没有浏览器缩放，字段 `browserZoom: 1` 是中性的配对约定。DPI 是 Blender 报告值，不是推测出的显示器物理点距。PNG SHA-256 仅将侧车元数据与未改动的位图绑定。
- Blender Area/Region 坐标由客户区左下角转换为左上角、物理像素、半开矩形。不混用外窗框、根屏或 CSS 像素。区域根据空间位置、编辑器/区域类型和同类型序号标识，例如 `area:VIEW_3D:0/region:WINDOW:0`。Blender API 当前能枚举实际 Screen Area 与 Region；全局栏、分隔条与其他不能枚举的绘制仍在 PNG 内，但不伪造它们的 RNA 矩形。
- 未知或不同 build 不能证明目标构建的 1:1。不要使用合成、元数据截图、不同缩放、不同工作区或不同渲染后端的结果来替代目标像素采集。
