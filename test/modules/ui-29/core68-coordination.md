# UI-29 / CORE68 并发接线协调

- 本卡：Issue #317 · Dot-A；认领基线 `4124299d86f50bff4509eef942399e64ed4a4450`。认领凭证：https://github.com/wmyqq/blender_web_view/issues/317#issuecomment-8110277126
- CORE65 `a47164b` 接线测试与后续 CORE68 `7a38544` 合入之间发生同卡功能并发。**不覆盖、不删除 CORE68 的现有实现或公共入口**；先保留两套独立实现和验收记录，统一接线须另行协调。
- 唯一同路径 add/add 是 `src/modules/ui-29/quad-view.css`。本卡 CSS 改名为 `quad-view-controller.css`（内容不变），并同步变更本卡独立布局测试及三份历史接线补丁中的 import；主分支现有 `quad-view.css` 路径继续保留。此前原生/真实浏览器证据是在旧文件名下生成，CSS 字节完全相同。文件名变更后亦重新执行最小布局验收。
- CORE68 的 `quad-view.mjs`、`quad-view-state.mjs` 使用同一实际 WebGL renderer 的分区 scissor 渲染和导航 overlay；主动阻断编辑，当前公开 App 入口明确标为「四视图 · 仅导航」。原生坐标轴、中心与缩放同步、退出单视口以及原生参考图像相关测试已经由 CORE68 提供，予以保留。
- 本卡 `quad-view-controller.mjs` + `quad-view-layout.mjs` 使用四个真实 viewport 实例，共享经 Blender 确认的 mesh/state/reference，活动窗发起既有编辑命令、被动窗只读，普通顶点与矩阵草稿跨窗显示；可显式解除正交侧窗旋转锁，中心联动仅共享可见公共坐标轴且保持各窗独立缩放；每窗六轴可操作方向 Gizmo。退出保留主 renderer 并销毁另外三个。取舍：CORE68 单 renderer 复用资源且导航范围清晰；本方案增加可编辑交互和独立相机/渲染状态，未做性能比较，不作资源效率胜负判断。
- `core-integration.patch`、`core-integration-after-core63.patch`、`core-integration-after-core65.patch` 是对应历史基线的接线证明，**不应直接覆盖 CORE68 已经改变的 App.vue、viewport.js**。下一步先以 CORE68 之后的最新 main 为基线对照两个方案的 renderer 生命周期、活动窗焦点、原生投影、UV30 互斥、参考图像显隐/选择、编辑/取消/单次写入/撤销；协商唯一公开入口后逐段合并，或保留经明确区分的导航/编辑模式。独立回归通过后再 PR，不强推，不删除同伴模块。
