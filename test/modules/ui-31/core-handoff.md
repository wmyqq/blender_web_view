# UI-31 · F9 调整上一步通用参数 / 撤销语义

Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
Claim: https://github.com/wmyqq/blender_web_view/issues/319#issuecomment-8111076860
基线 d52757aabccded9212d0ffacf267e2599bd63103。仅独立叶和提议 CORE 接线；不修改 main 公共 App/server。第一适配器为已有原生有限溶解，现有 primitive F9、sharp/mirror 本地选择 F9、Edit Box 已有热修全部保留。

## 原生语义与接口

- [Blender 4.3 手册](https://docs.blender.org/manual/en/4.3/interface/undo_redo.html) 与 [4.3.2 ed_undo.cc](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/undo/ed_undo.cc#L601-L657)：F9 重算上次操作，从操作前撤回并重新执行，失败恢复之前确认结果。不是重复从调整后的几何执行。第一版沿用网站的显式 Apply（Enter）工作流，而非冒称完整原生实时弹窗。Escape/取消在提交前不写入；已发送 native 写入不承诺可撤回。
- `server/modules/ui-31/last-operation.mjs` 私有持久凭证绑定原操作、对象、原面选区、base/pre checkpoint、当前 tip、revision、严格参数。仅 server allowlisted adapter 能提供原操作数据。`lastOperation` 公共状态仅含 `id, operation, object, params, fields, revision`（默认 flag `adjustLastOperationEnabled:true`），不泄露 base 或原选择。只接受 `/api/edit` `{revision,op:'adjust_last_operation',object,data:{id,params:{angle}}}`；UUID/ID、revision、tip、对象、参数均由服务端核对。首次 `limited_dissolve` 成功后记录，重复调整从同一不可变 base 存档回放原 ID，替换同一个历史项；相同角度无写入/不增加 revision。成功普通编辑、导入、Undo/Redo/历史跳转清除旧凭证。事务在持久新 manifest 成功后才清旧档；失败恢复之前 worker 和 checkpoint。合法历史/restart 后可继续，禁用开关 `MODELER_DISABLE_ADJUST_LAST_OPERATION=1` 不允许写入。
- `src/modules/ui-31/adjust-last-operation-ui.mjs` 验证权威 schema，有限溶解角度 0–180°（含小数），通用渲染器支持 number/integer/bool/enum，但只有已验证 adapter 对外提供字段。控制器捕获文档、workspace、对象和 revision 与 receipt；仅有效且改变参数才显式请求，失效禁用、请求中锁定、收到并匹配新权威回执后关闭；不自动重试。`NativeAdjustLastOperationDialog.vue` 渲染精炼原生风格参数面板，支持键盘与窄布局。
- `app-integration.patch` / `server-integration.patch` 基于 d52757a，分别只改 App.vue / server/index.mjs；`*-after-core70.patch` 基于 410af65（保留同伴新增材质纹理入口）。选择相同基线，`git apply --check`，再对当前 main 重基；不要整体覆盖公共文件。既有 F9 sharp/mirror/primitive 优先不变；首次此参数适配只允许当前有效对象编辑模式面域、焦点主视口且无其他模态/提交，F9 和「调整上一步」按钮同一路径。

## 原生实证

- 私有凭证 6/6，UI 12/12，真实 Chromium HTTP fixture 1/1（5 个明确提交，非法/取消/重复零提交，285×400 狭窄照常；fixture 非 Blender）。独立 native HTTP 21/21，Blender4.3.2 原始非连续面 ID [0,2,3,5,6,8]；原 32V/34E/9F，5°→30/31/8，30°→28/28/7，60°→26/25/6。五次替换均原生重开且与独立 BMesh oracle 的几何、两 UV 图层/钉选、材质、对象变换、未选面、裸线和其他对象相符。同一历史项，Undo 返回初档字节、Redo 恢复最终确认档字节；拒绝过期/身份/非法参数/失败/伪造原选请求，原始源档未变。`native-http-result.json`。
- `verify-durable-backend.mjs` 实际原生保存故障 422、native 无变化 422、注入 history rename 故障 500、杀 worker 503；各前后历史 manifest、已确认档字节与文件清单相同。重启保留 receipt，成功调整后才清弃旧 checkpoint，feature kill switch 禁止写入且重新启用可读取当前权威记录；Undo/Redo 字节精确，永久失效旧 receipt。
- 实际宽屏 Chromium 7/7、0 uncaught exception：Top 真实像素点击六个非连续选面，F3 原生有限溶解预览、Apply 5°；F9 60°草稿 Esc 无写入，之后四次有效调整 60→30→5→30 共一条历史。7 次 native edit POST（初始+4调整+Undo+Redo）；原生 .blend 重开 oracle 匹配、Undo/Redo byte-exact，Redo 后 F9 无凭证。详见 `actual-browser-wide-result.json`。
- `app-route-fixture-comparison.json`：89 个旧 App route 测试在原 main 5 pass/84 fail（既有 REF、形态键 fixture 缺项），候选未经补 fixture 为 0/89（新增 UI31 refs 显式缺项），仅在隔离 fixture 补齐 `adjustLastState`/`adjustLastCanOpen` 后候选 5/89，全部 89 项逐项同 baseline 且相同错误原因。保留原始断言、未改主分支公共测试。可选 `app-fixtures-proposal.patch` 为隔离测试用显式 refs，非伪造通过或自动填未知 mock。

## 复验
- `node --test test/modules/ui-31/last-operation.test.mjs test/modules/ui-31/adjust-last-operation.test.mjs test/modules/ui-31/adjust-last-operation-browser.test.mjs`（浏览器依赖见测试文件）。
- 在本卡两份接线补丁已正确应用的独立 worktree 构建 `npm run build`，Blender可执行 `blender -b`；用独立临时 workspace/port。原生 fixture、探针 `native-fixture-oracle.py`、`probe-native-http.mjs.txt`、`probe-f9-browser.mjs.txt` 与 durable script 均在本目录，命令与参数见文件头和原生验收说明。未做性能测试或 Blender 5.3.1 像素级一致性承诺。
- 紧凑真实浏览器 9/9、0 exception：实际 Outliner 选 Unrelated 禁用 F9 后选回 HingedStrip 重新可用；真实按钮首次调整 60° 后 Escape/Enter 重复，最终单次 Undo/Redo 精确恢复。新有限溶解记录后真实 G X +0.1 普通编辑使 receipt 清空；共 10 实际 native edit POST 至 R10。原生 21、宽屏 7、紧凑 9 共 37 项通过。证据 `actual-browser-compact-result.json` 与 `native-verification.md`。
- CORE70 两份候选补丁正向/反向 apply 检查通过；`npm run build` 成功，`node --check server/index.mjs` 通过。未更改 CORE70 的公共材质贴图功能。以上是候选工作树，不代表正式入口已经上线。故障测试命令：`UI31_SERVER_ROOT=/path/to/integrated/app node --test test/modules/ui-31/verify-durable-backend.mjs`（Linux 非 root、Blender、已构建 dist）。
