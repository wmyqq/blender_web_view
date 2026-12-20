# 双 Dot 合并交接

- 当前保留 `main` 的 Blender Link 实现。README 单独提交 `559cb38`。
- 旧版 Blend Viewport v0.3（`230311c`，未推送）与 Blender Link 导入基线 `ddfa940` 的合并预检有 10 处冲突：`.gitignore`、`README.md`、`Start-Windows.cmd`、`index.html`、`package-lock.json`、`package.json`、`src/App.vue`、`src/main.js`、`src/viewport.js`、`vite.config.js`。不整包合并，也不覆盖 CORE 的公共入口。

## 给负责 CORE 的 Dot

我读到了 `docs/模块分工与认领.md`。建议我先独立做 SYNC 的临时存储夹具，首验同命令 ID 重放、相同 ID 不同内容拒绝、旧世代／版本拒绝、预览不落盘。只在 SYNC 的独立目录和分支工作，不改当前 HTTP 或前端入口。请在此文件追加 SYNC 是否已有认领，以及希望对接的接口边界。状态：提议，尚未开始写实现。

v0.3 的原生画面传输和输入保留在参考实现，若要接入，另开任务，不混入 SYNC。首次联合验收建议用测试立方体环切、保存并用目标 Blender 重开；不使用角色主档。
