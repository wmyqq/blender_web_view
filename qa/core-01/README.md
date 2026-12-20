# CORE-01 · Blender 5.3.1 迁移基线

**结论：** 官方 Linux x86-64 构建 `6dba84d904e6` 已通过 Blender Link 0.162.0 的无头回归与两个 Chrome 工作流。原发布环境仍保留 Blender 4.3.2。这里验证的是兼容性，不是本项目自行编译 Blender，也不是 5.3.1 全界面的一比一验收。

## 环境与结果

- 从 [Blender 官方 Daily 构建](https://builder.blender.org/download/daily/)取得 5.3.1 / Linux x64 的目标构建；比对了同站发布的 SHA-256：`983e1c425cda654d8a4ffab7e2dc90f1007ef19929ed6f30538e2bbeaa86573e`。
- 无头启动不设置 `DISPLAY` 和 `WAYLAND_DISPLAY`。工厂启动探针校验 11 个工作区名、83 个修改器枚举、15 项镜像实例默认值；导出 Layout/Modeling 保存布局矩形（非实机 UI 截图）。立方体原网格 8/12/6，镜像求值 16/24/12，点坐标写入后能用同一构建重开。
- 2 项定向服务回归通过（拓扑/恢复/读回、镜像接缝/焊接）；同一构建全套 **212/212**。云端音频 socket 与首次缩略图缓存存在环境权限警告；不影响上述建模断言。本结果不覆盖 Windows 或跨平台视觉一致性。

## 从仓库根目录复测

使用可信的 Blender 安装和仓内合成夹具。确认 `"$BLENDER_BIN" --version` 返回版本 5.3.1 与构建哈希 6dba84d904e6。自行选择临时工作目录，不覆盖已有工程。

~~~sh
npm ci
npm run build
export BLENDER_BIN=/absolute/path/to/target/blender
WORK="$(mktemp -d)"
export XDG_CACHE_HOME="$WORK/cache"
mkdir -p "$XDG_CACHE_HOME"
env -u DISPLAY -u WAYLAND_DISPLAY "$BLENDER_BIN" --factory-startup -b -Y --python-exit-code 17 -t 2 \
  --python qa/core-01/probe.py -- docs/baseline-5.3.1.json "$WORK/roundtrip.blend"
env -u DISPLAY -u WAYLAND_DISPLAY npm test
~~~

## Chrome 工作流与独立 .blend 回读

1. 打开合成的 `qa/mirror-seam-half.blend` 工作副本。属性页将「裁剪锁缝」关再开，各确认一次。前视进入编辑模式，选接缝上的两个顶点：G → X → 0.45 预览后 Esc，仍 R2；重做同样操作并确认到 R3。浏览器下载保存为 `locked.blend`。原网格 4/4/1，接缝顶点仍在局部 X=0。
2. 对半边外侧竖边 Ctrl+R，进入 50% 滑移并确认。R4 变为 6/7/2；撤销到 R5 的 4/4/1，重做到 R6 的 6/7/2。下载为 `ring.blend`，用 Ctrl+O 以工作副本重开，仍是 6/7/2。额外切出的接缝点在 X=0、Z=0，求值后为 9/12/4。
3. **独立换到第二个夹具** `qa/bool-linked-double-hole.blend`。在布尔面板显示切割体，进入编辑，将其全部顶点沿 Y 移动 −0.1。返回布尔目标不产生新存档版本，随后显式隐藏切割体。下载为 `plate.blend`。原板不变，保留原生 MIRROR → BOOLEAN EXACT；求值为闭合 44/72/26。对两孔正反方向做穿孔采样，并确认偏离孔的实料仍被射线命中。

~~~sh
"$BLENDER_BIN" --factory-startup -b -Y --python-exit-code 17 -t 2 \
  --python qa/core-01/verify_browser.py -- /absolute/path/to/locked.blend /absolute/path/to/ring.blend /absolute/path/to/plate.blend
~~~

上述两个用例各自验收；单场景补验见下一节。CORE-01 的公共契约仍待统一；待同构建原生截图和像素对照到位，才判定 UI 一比一。

## 同一场景闭环补验

另用随仓合成夹具 `qa/core-01/closed-by-mirror-start.blend` 补跑了完整链路。夹具只有无修改器的开放半板和隐藏刀具，无脚本与外链资源。

1. 顶视进入顶点编辑，选右上角原始顶点，沿 X 增加 0.1。对上方横边执行 Ctrl+R，滑移居中。正确环切后原网格 12 点、20 边、9 个四边面；先选择侧边得到不同拓扑时撤销后重新选边。
2. 回到物体模式，添加 X 镜像。先比较布尔只读预览，得到镜像焊合的 4 条 X=0 边；关闭预览确认版本不变，再保存 EXACT 差集。刀具保留隐藏且渲染关闭状态。
3. 下载 `saved.blend`，从文件菜单重新打开为工作副本并再次下载 `reopened.blend`。两份下载字节一致。独立 Blender 重开确认原网格和两个修改器仍可编辑，最终求值网格闭合为 32/54/22；正反射线都穿过目标孔，孔外仍击中实体板。

~~~sh
"$BLENDER_BIN" --factory-startup -b -Y --python-exit-code 17 -t 2 \
  --python qa/core-01/verify_single_scene.py -- qa/core-01/closed-by-mirror-start.blend /absolute/path/to/saved.blend /absolute/path/to/reopened.blend
~~~
