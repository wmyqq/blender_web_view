# MESH-49 · 广义 Blender 原生 Bridge Edge Loops

Issue #307，基线 `a936b8ce51b7ff948f1b5347c22755211b72c2c8`；正式公共入口由 CORE 接管。本卡交付叶模块、独立测试和公共接线补丁，不覆盖其他 Dot 正在开发的公共文件。

Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
Claim: https://github.com/wmyqq/blender_web_view/issues/307#issuecomment-8109280112

## 接入

- 未接入之前的 UV11–16、MESH47、REF01–03 时，用 `core-integration.patch`。若已按前置卡的 11 个补丁顺序应用并保留 CORE57 / KEY01 的现有改动，则使用 `core-integration-after-ref03-combined.patch`。二者选一，不双重应用；先 `git apply --check`。
- 公共改动仅涉及 `server/index.mjs`、`server/worker.py`、`src/App.vue`。F3、网格上下文菜单、顶栏及边模式 Ctrl+E 接入；窄版旧 `bridge_rims` 仍保留为独立边界环工具与禁用时回退路径。新功能不以“两组等顶点裸边”白名单限制。
- `bpy.ops.mesh.bridge_edge_loops('EXEC_DEFAULT', ...)` 计算原生点/边/面选区。支持连接环 SINGLE/CLOSED/PAIRS、Merge、Merge Factor 0..1、Twist Offset −1000..1000、Number of Cuts 0..1000、Interpolation LINEAR/PATH/SURFACE、Smoothness 0..1000、Profile Factor −1000..1000、Profile Shape SMOOTH/SPHERE/ROOT/INVERSE_SQUARE/SHARP/LINEAR（Blender 4.3.2 RNA）。
- 真实 Blender 失败语义：单一闭环、单选面片等可能返回 FINISHED 甚至先删除面片，再报告无法桥接。隔离预览先过原生 BMesh 边界/桥接检查，再执行原生高层算子；无有效桥接时不允许写档。正常合并、面片替换可能减少点/边/面数，此为合法行为。原生形态键、共享网格、编辑对称、不可见直接选区及只读数据保护仍存在；普通修改器与未应用镜像保留。不声称任意选择都可以桥接。
- 预览 POST `/api/preview-bridge-edge-loops`，body `{object,revision,sequence,bridge:{mode,ids,type,useMerge,mergeFactor,twistOffset,numberCuts,interpolation,smoothness,profileShapeFactor,profileShape}}`；取消 POST `/api/cancel-bridge-edge-loops` `{object,revision,sequence,proof}`；确认 POST `/api/bridge-edge-loops`，`{op:'bridge_edge_loops_native',object,revision,data:{...bridge,confirm:true,sequence,proof}}`。预览和专用确认 4MiB，旧 edit 64KiB。所有请求共用现有本机 origin/token/queue/version；跨工具预览或档案变化退役旧 proof。独立 Worker 私有一次性证据随重启失效。默认启用；`MODELER_DISABLE_BRIDGE_EDGE_LOOPS=1` 关闭；snapshot `bridgeEdgeLoopsEnabled` 和 `mesh.bridgeEdgeLoopsBlock`。
- 原生 receipt `{object,kind:'BRIDGE_EDGE_LOOPS',mode,sourceIds,options,before,after,vertices,edges,faces,selectedDomains,selected,hidden,signature}`；提交仅在 Worker 确认完整几何、属性、定向面和角关联（包括 native 新元素重排）与已签发预览语义相同后增加 `previewSignature`。浏览器核对原预览签名和最终真实快照的几何/选择/隐藏数据，不强制重排后仍使用预览索引。相邻未选几何的原生影响按 Blender 语义。取消和调整参数无写入，必须明确确认才提交。
- Blender 源码产生的某些 CLOSED/PAIRS 多环切分新元素顺序随 native hash 遍历变化；语义比较持久化原生结果，不强制重编号。所测最大坐标差约 1.91e-6；无声称跨所有输入绝对像素或数值一致。

## 验证

- 两次真实 HTTP Blender Linux 4.3.2（独立 oracle 完全不导入 worker）：各 11 个有效原生写入和重开，73 项未写入检查、11 次 Undo + 11 次 Redo 逐字节还原、重启/禁用通过；顶点/边/面、开闭环、不等长环、闭合/成对环、面片内边、合并、全部插值/轮廓、1000 cuts、非线性 UV/pin/颜色/属性/材质、父级变换、未修改对象均验收。见 `native-http-result.json`、`native-verification.md`。额外后端 16 有效 + 3 无效独立 native 检查。
- 28/28 proof tests；10/10 UI tests + 真实 Chromium 窄/宽 fixture 1/1。完整临时 App 多条真实路径（真正 Blender 写档、浏览器操作）：F3 边 4+6 不等长环有一切→20V/40E/20F，F3 顶点同样→20/40/20，F3 面两端 4/6 顶点→10/20/12。各两次预览、Esc 证明退役无写、一次确定提交、原生重开、Ctrl+Z 逐字节回档，顶点/面浏览器 R1/R2 状态确认。组合 11 个前置补丁+本卡后 compact Ctrl+E 同样 20/40/20、原生重开、Undo 实测。standalone 与 combined Vite build 通过。
- 本卡只验证功能和交互，不承诺 Blender 5.3.1 视觉像素一致或性能指标。README 不加入冗长细节。

## 复验

```sh
CHROME_BIN=/path/to/chrome-headless-shell node --test test/modules/mesh-49/bridge-edge-loops-proof.test.mjs test/modules/mesh-49/bridge-edge-loops-ui.test.mjs test/modules/mesh-49/bridge-edge-loops-browser.test.mjs
node test/modules/mesh-49/verify_http_bridge_edge_loops.mjs --app /path/to/integrated/app --evidence /tmp/mesh49-evidence
```

在已接线并构建的副本根目录，先生成两个原生夹具，再执行真实 App CUA 回归：

```sh
blender -b --factory-startup --python test/modules/mesh-49/make-browser-rims.py -- /tmp/rims.blend wire
blender -b --factory-startup --python test/modules/mesh-49/make-browser-rims.py -- /tmp/caps.blend face
cp test/modules/mesh-49/probe-browser.mjs.txt ./mesh49-browser-probe.mjs
node mesh49-browser-probe.mjs --app . --source /tmp/rims.blend --layout wide --mode v --cuts 1 --chrome /path/to/chrome-headless-shell
node mesh49-browser-probe.mjs --app . --source /tmp/rims.blend --layout compact --mode e --cuts 1 --entry edge-menu --chrome /path/to/chrome-headless-shell
node mesh49-browser-probe.mjs --app . --source /tmp/caps.blend --layout compact --mode f --cuts 0 --chrome /path/to/chrome-headless-shell
```

### 补充：不同长度配对环
- PAIRS 四条边环 [4,4,6,6]，Merge OFF 原生 29/28/2 → 29/38/12；Merge ON 原生报告所有选择环必须等长且仍返回 FINISHED，网页拒绝。真实 HTTP 原生重开语义相同，3 项零写与 Undo 字节一致。另见 `mixed-pairs-result.json`。
- `node test/modules/mesh-49/verify_http_bridge_pairs_mixed.mjs --app /path/to/integrated/app`
