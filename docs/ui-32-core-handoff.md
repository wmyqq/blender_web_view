# UI-32 Core handoff

本卡仅覆盖 `src/modules/ui-01/` 的 AreaDock 分割树契约与独立回归，不修改公共入口。

## 已验证

- Layout / Modeling 在 1920×1080、1366×768、880×800 可行尺寸下的区域不重叠。
- 分割线始终位于客户区内，左右/上下最小尺寸被夹紧。
- workspaceKey 使用独立模型，时间线可见性不会串到另一工作区。
- 键盘方向键和 Shift 微调可由当前 seam 重新回放。
- 时间线相邻合并只销毁目标分割，不改变其它面板；非法合并被拒绝。
- 小于最小客户区时抛出明确错误，不输出非法矩形。

## 命令

```bash
node --test test/modules/ui-32/area-dock-contract.test.mjs
npm run build
```

公共 `App.vue` 接线、真实浏览器像素对照和 Blender 5.3.1 采集仍由 CORE 负责。
