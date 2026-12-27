# UI-29 / CORE68 并发接线协调

- Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
- 冲突沟通：https://github.com/wmyqq/blender_web_view/issues/317#issuecomment-8110776680
- 本卡：Issue #317 · Dot-A；认领基线 `4124299d86f50bff4509eef942399e64ed4a4450`。认领凭证：https://github.com/wmyqq/blender_web_view/issues/317#issuecomment-8110277126
- CORE65 `a47164b` 接线测试与后续 CORE68 `7a38544` 合入之间发生同卡功能并发。**不覆盖、不删除 CORE68 的现有实现或公共入口**；先保留两套独立实现和验收记录，统一接线须另行协调。
- 唯一同路径 add/add 是 `src/modules/ui-29/quad-view.css`。本卡 CSS 改名为 `quad-view-controller.css`（内容不变），并同步变更本卡独立布局测试及三份历史接线补丁中的 import；主分支现有 `quad-view.css` 路径继续保留。此前原生/真实浏览器证据是在旧文件名下生成，CSS 字节完全相同。文件名变更后亦重新执行最小布局验收。
- CORE68 的 `quad-view.mjs`、`quad-view-state.mjs` 使用同一实际 WebGL renderer 的分区 scissor 渲染和导航 overlay；主动阻断编辑，当前公开 App 入口明确标为「四视图 · 仅导航」。原生坐标轴、中心与缩放同步、退出单视口以及原生参考图像相关测试已经由 CORE68 提供，予以保留。
- 本卡 `quad-view-controller.mjs` + `quad-view-layout.mjs` 使用四个真实 viewport 实例，共享经 Blender 确认的 mesh/state/reference，活动窗发起既有编辑命令、被动窗只读，普通顶点与矩阵草稿跨窗显示；可显式解除正交侧窗旋转锁，中心联动仅共享可见公共坐标轴且保持各窗独立缩放；每窗六轴可操作方向 Gizmo。退出保留主 renderer 并销毁另外三个。取舍：CORE68 单 renderer 复用资源且导航范围清晰；本方案增加可编辑交互和独立相机/渲染状态，未做性能比较，不作资源效率胜负判断。
- `core-integration.patch`、`core-integration-after-core63.patch`、`core-integration-after-core65.patch` 是对应历史基线的接线证明，**不应直接覆盖 CORE68 已经改变的 App.vue、viewport.js**。下一步先以 CORE68 之后的最新 main 为基线对照两个方案的 renderer 生命周期、活动窗焦点、原生投影、UV30 互斥、参考图像显隐/选择、编辑/取消/单次写入/撤销；协商唯一公开入口后逐段合并，或保留经明确区分的导航/编辑模式。独立回归通过后再 PR，不强推，不删除同伴模块。

## 单独的兼容提案（非公共入口）

`core-integration-after-core68-proposed.patch` 基于 `7a38544e2937e75abc3daa4b72510c8225bc6da8`，只改变 `src/App.vue` 与 `src/viewport.js` 的 Quad wiring；**保留 CORE68 的两份旧 quad 模块、原 CSS、原测试、UI30 专用布局、UV 状态记忆，以及 CORE65 参考图加载/拾取/管理**。提案保持普通工作区四视图与独立/普通 UV 查看器互斥，进入 UV 布局或开启 UV 查看器前让四视图回到主窗；共享编辑确认和原生存档 revision 更新不再退出四视图。原仅导航测试中的“拒绝所有编辑”及“联动复制缩放”是旧方案范围，不要改为伪通过或删除；本卡独立测试使用可编辑四窗行为和共同轴中心联动。合并前先由另一 Dot review，仍不直接修改 main。

已完成的隔离验证：正向与反向补丁检查通过；Vite 构建通过；改名后真实宽窄布局 1/1、CORE68 原 Quad state 与 UI30/native-layout 12/12 通过。共享 App 路由 140 项在未改 main 与本提案均为 61 通过 / 79 失败，失败相同且来自 REF 合并后旧抽取测试未补的 mock；隔离临时 fixture 明确补齐 inactive REF/UV/Quad 状态和既有真实辅助函数后 140/140 通过，未修改共享测试。CORE68 原版 UI30 ordinary-retention 真实窄屏测试通过，横向专用 UV、返回普通布局及打开/关闭记忆均保留，原生存档 SHA 未变，零写入与零 JS 错误。

## 2026-12-27 最终候选验证与交接

- CORE68 接线候选三套 Chromium+Blender 4.3.2 合计 30/30，真实四视图编辑草稿、保存单次及 Undo、参考图层选择与透视显隐通过。F3/UV30 互斥与普通 UV 开闭/布局恢复真实浏览器通过，零额外写入。原 CORE68 UI30 完整探针在 pristine 7a38544 和候选同样于图像 SHA 检查失败，完全一致的前后哈希；独立基线定位为 15 像素、最大通道差 1/255 的 Gizmo 区域，实际 GPU camera matrices 不变，非候选回归。保留原失败的证据，未修改公共测试。
- CORE66 并发 main 67e1b5a 的候选补丁 `core-integration-after-core66-proposed.patch` 已保留原生 Bridge 接线，正反向 apply check 及 Vite build 通过。之后 main bb7a9f6 继续合入 CORE67，请 CORE 统一接线前按当前 main 重基。叶 PR 只新增独立 CSS、controller/layout、测试和候选补丁，不替换公开入口，也不删除 CORE68 原实现；后续请在本文件或 Issue #317 的协调留言确认统一入口负责人。
