# MESH-47 · Blender 原生网格细分
Issue #305；main base 9541730。叶模块交付，正式共享入口由 CORE 接管，未将公共文件直接改入 main。

## 接入
- 尚未正式接入 UV11–16 时，在本卡叶已存在的 main 使用 `core-integration.patch`（先 `git apply --check`）；已按 UV11 standalone → UV11 U → UV12 after-UV11 → UV13 after-UV12 → UV14 after-UV13 → UV15 after-UV14 → UV16 after-UV15 接线时，改用 `core-integration-after-uv16.patch`，不要双重应用。
- 公共改动仅为 App.vue、server/index.mjs、server/worker.py、现有 ui-edge-menu/edge-menu.mjs（通用细分单独权限，保留 M45 旧窄权限）；接入已含 F3、现有右键网格选区菜单、边 Ctrl+E 等入口。MESH-45 独立裸边原有 op、筛选、预览及 F3 别名保留；默认启用 MESH-47，禁用时边菜单回退已有 MESH-45。
- 实际调用 Blender `bpy.ops.mesh.subdivide('EXEC_DEFAULT', ...)`，以 v/e/f 明确原始笼点、边、面 ID，支持邻面原生传播、连通/分离选择和三角形/四边形/多边形，不使用固定形状白名单。原生无可切边的孤立点单选不是有效拓扑写入。
- data 精确字段：`{mode,ids,cuts,smoothness,ngon,quadcorner,fractal,fractalAlongNormal,seed}`。Blender 4.3.2 RNA 的七项原生参数：number_cuts 1..100, smoothness 0..1000, ngon bool, quadcorner INNERVERT/PATH/STRAIGHT_CUT/FAN, fractal 0..1e6, fractal_along_normal 0..1, seed 0..2147483647；默认值 1、0、true、STRAIGHT_CUT、0、0、0。没有该版本 RNA 不存在的 smooth_falloff 或伪功能。形态键、共享/链接只读网格、原生编辑对称及不可选/隐藏直接选区按数据保护拒绝；镜像和 Skin 修改器保留，已有本地 fake-user 单真实用户后端可验证。默认通用网格预算、合理属性容量和原生工作区限制，不改变合法参数 RNA。
- `/api/preview-subdivide-mesh` POST `{object,revision,sequence,subdivide:data}`，`/api/cancel-subdivide-mesh` POST `{object,revision,sequence,proof}`；专用 `/api/subdivide-mesh` POST `{op:'subdivide_mesh',object,revision,data:{...data,confirm:true,sequence,proof}}`。共用现有本机 origin/token/queue/revision 和 journal；专用接口与预览4MiB，旧 /api/edit 保留64 KiB。native 临时隔离对象真实操作获得结果，proof 绑定 archive entry/revision/object/原始 IDs/参数/结果，确认一次消费；跨工具预览、改物体或版本自动退役。取消、错误和未确认不写入。快照 `subdivideMeshEnabled` 和 `mesh.subdivideMeshBlock`；kill switch `MODELER_DISABLE_SUBDIVIDE_MESH=1`。
- receipt `{object,kind:'SUBDIVIDE_MESH',mode,sourceIds,options,before,after,vertices,edges,faces,selectedDomains,selected,hidden,signature}`；服务签发 proof，浏览器只显示原生预览点/边、严格核验最终同版本存档及 native receipt 并回填当前模式结果选择。原生操作确实改变相邻未选面时遵 Blender 语义，而非假称所有未选拓扑完全不变。原生 generic attribute 活动角色发生储存排序导致改名时，恢复原角色名称，不更改工作网格或 UV 值。
- 参数配置、Esc/取消、调整参数和过期不写；仅显式确认提交。结果不确定则提示检查存档，避免重复写。

## 验证
- Blender Linux4.3.2：独立实际 HTTP 12/12 与 direct native oracle 完全一致，包含三域、多面、非流形、分形、四角类型、100 cuts、属性/UV/pin/材质与顶点组、多图层、对象链接材质、fake-user、负/父级变换、修改器及不可见远面，预览最大位置差0；70项零写检查，12次原生撤销和重做对应原档字节一致，重启、kill switch、与旧M45跨proof退役通过。见 native-http-result.json。
- browser 单元 9/9 + Chromium 独立界面 1/1。完整临时 App 实际网页 F3 序列：wide 面全选两切 8V/12E/6F → 56/108/54；compact 边全选一切→26/48/24。均两次原生预览、Esc退役第一次无存档写、明确一次 commit、Blender 重开、对象变换不变、Ctrl+Z 原档字节恢复、正常焦点恢复。
- 后端额外30组 native preview=apply，含合法隐藏相邻、Skin、自定义法线、字符串/INT8/INT32_2D/QUATERNION/FLOAT4X4 等属性，且孤立无边单点、直接隐藏面拒绝。26项 proof invariants 检查。
- 本卡为功能验证，不声称 Blender5.3.1 像素级或性能测试。

## 复验命令
    CHROME_BIN=/path/to/chrome-headless-shell node --test test/modules/mesh-47/subdivide-ui.test.mjs test/modules/mesh-47/subdivide-browser.test.mjs
    node test/modules/mesh-47/verify_http_subdivide_mesh.mjs --app /path/to/integrated/app
在已接线且 `npm run build` 的副本根目录复制 `probe-browser.mjs.txt` 为 `mesh47-browser-probe.mjs`，运行：
    node mesh47-browser-probe.mjs --app . --source /path/to/uv-mapped-cube.blend --layout wide --mode f --cuts 2
    node mesh47-browser-probe.mjs --app . --source /path/to/uv-mapped-cube.blend --layout compact --mode e --cuts 1

最终验证补充：
- standalone wide 点模式一切完整真实 F3+取消+确认→26/48/24，原生重开/焦点/字节级 Undo 通过；compact 实际 Ctrl+E→细分（修复旧 edge menu 自身裸边 gate，保留 M45 独立兼容）一切同值，取消、重开、Undo 通过。
- 既有 UV11-16 七段补丁 + 本卡 after-uv16 增量补丁：apply/check、Vite、compact 面模式完整细分→26/48/24，原生重开及 Undo；真实 compact UV16 point G snap [0.4,0.2] 仍可正确选角点并仅一次专用 UV POST，最大差0、选区/焦点保留、Ctrl+Z 字节级撤销。
- 可复验叶补充：`node --test test/modules/mesh-47/subdivide-proof.test.mjs` 26/26；`blender -b -t 1 --python-exit-code 1 --python test/modules/mesh-47/subdivide-backend-smoke.py` 30+2。Node 默认发现保护核验通过（含 browser/main.mjs 与 integration CLI）。
- Ctrl+E 可用 `--layout compact --mode e --cuts 1 --entry edge-menu` 重放。
