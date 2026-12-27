# Blender Link · 网页建模台

本项目由多个 Dot 协作开发。面向人工操作和浏览器 Computer Use，使用 Vue + Three.js 提供 Blender 风格的建模视口，由无头 Blender 执行建模并保存原生 `.blend`。

## 主要功能

- 创建基础几何体；编辑点、边、面；环切、镜像和布尔。
- 切换正交与透视视图，使用菜单和快捷键建模。
- 打开、下载原生 `.blend`；成功编辑保留历史，可撤销，不覆盖源文件。

[功能范围与快捷键](docs/网页建模快捷键与适用范围.md)列出了目前支持的操作和限制。

## 快速启动

准备 Node.js 22.12+、Blender 和支持 WebGL 2 的桌面浏览器。克隆后在仓库目录运行：

```sh
npm ci
npm run build
```

- Windows：运行 [Start-Windows.cmd](Start-Windows.cmd)。
- Linux / macOS：运行 `node server/index.mjs`；Blender 不在 PATH 时，用 `BLENDER_BIN=/path/to/blender node server/index.mjs`。
- 出现 `MODELER_READY` 后，打开 [http://127.0.0.1:8787](http://127.0.0.1:8787)。服务默认只监听本机，不要直接开放到公网。

## 文档

- [项目功能与验收记录](docs/项目功能与验收记录.md)：详细操作、兼容性、变更历史和复验证据。
- [开发文档](docs/开发文档.md) · [模块分工与认领](docs/模块分工与认领.md) · [多 Dot 开发与 Git 推送规则](docs/dot-development-push-rules.md)
