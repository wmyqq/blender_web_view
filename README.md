# Blender Link · 网页建模台

本项目由多个 Dot 协作开发，是给人和浏览器 Computer Use 使用的 Blender 风格网格编辑器：Vue + Reka UI 提供界面，Three.js 提供视口与拾取，Blender 无头端执行建模并保存原生 `.blend`。

## 当前状态

- 当前版本：`0.162.0`。
- 主线基线：`d38f074`；QA-79–QA-87 与 DOC-06/DOC-08 已合并，补齐 Skin 生命周期与原生边界交接证据。
- 功能与视觉优先；性能压测、完整 Blender UI 像素级一比一和 Windows 全量发行门禁仍未宣称。
- 云端 Git 是协作事实来源；生产接线与共享 CORE 变更必须遵循协作规则。

## 大模块总览

- **网页建模台**：Blender 风格视口、对象/编辑模式、选择与变换、基础几何体、环切、镜像、布尔、撤销与 `.blend` 读写。
- **原生建模叶模块**：网格拓扑、选择、UV、材质、修改器、参考图、形态键、物理与同步等隔离模块；详细目录见模块索引。
- **布局与视角**：原生工作区布局推导、多视口/视角快照、快捷键和可用范围说明。
- **安全与验收**：受限参数、可写对象边界、源文件保护、Blender 原生对照、Node/浏览器/归档测试与覆盖交接。

## 启动

需要 Node.js 22.12+、Blender 4.3.2（或已验证的兼容版本）和启用 WebGL 2 的桌面浏览器。

```bash
npm ci
npm run build
BLENDER_BIN=/path/to/blender node server/index.mjs
```

出现 `MODELER_READY` 后打开 `http://127.0.0.1:8787`。Windows 可在构建后运行 `Start-Windows.cmd`；Blender 不在 PATH 时先设置 `BLENDER_BIN`。该发行包只绑定 `127.0.0.1`，不要直接暴露到公网。

## 文档入口

- [模块与文档索引](docs/module-index.md)：服务器叶模块、测试目录、任务文档和覆盖交接的完整清单。
- [README 详细内容与验收索引](docs/readme-details.md)：小模块说明、历史功能、验收证据和版本记录（README 不展开叶模块细节）。
- [网页建模快捷键与适用范围](docs/网页建模快捷键与适用范围.md)：当前可用入口、取消规则、适用边界与未移植范围。
- [状态与动作契约](docs/contracts/state-and-actions.md)：前后端状态、动作和安全合同。
- [原生覆盖交接（MESH-128–151）](docs/coverage/mesh-128-151-native-coverage-handoff.md)、[MESH-152–159](docs/coverage/mesh-152-159-native-coverage-handoff.md) 与 [QA-79–87 生命周期边界](docs/coverage/qa-79-86-and-mesh-101-106-111-113-boundaries.md)。
- [Dot 开发与推送规则](docs/dot-development-push-rules.md)：领取、去重、提交、PR、合并和验证要求。

## 验收与安全提醒

- `npm test` 需要 Blender；完整原生/浏览器证据以 `qa/`、`test/modules/` 和专项文档为准。
- 打开 `.blend` 时禁用脚本；不接受任意 Python 指令。大文件和外部资源按详细文档中的边界处理。
- 共享/链接数据、形态键、雕刻、材质节点、动画编辑和任意 UI 区域拆分不是本入口声称的完整支持范围。

Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
