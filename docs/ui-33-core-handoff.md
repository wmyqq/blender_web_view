# UI-33 Core handoff

本卡仅覆盖 `src/modules/ui-02/` 控件契约与独立回归，不修改公共入口。

## 已验证

- 数值解析支持空格、十进制、指数和 `-0`，拒绝空值、逗号、十六进制、无穷和越界。
- 整数模式单独拒绝小数；拖动计算保持十进制精度并按边界夹紧。
- NumberField 保留 IME 组合输入、Escape 取消、Enter/F2 编辑、方向键微调和错误可访问性。
- FieldSelect / SegmentedChoice 隔离建模快捷键，禁用控件与禁用选项不派发更新。

## 命令

```bash
node --test test/modules/ui-33/field-contract.test.mjs
npm run build
```

真实浏览器焦点顺序、产品接线和 Blender 5.3.1 像素对照仍由 CORE 负责。
