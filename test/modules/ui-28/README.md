# UI-28 · Object > Snap 菜单入口补齐

Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
Claim: https://github.com/wmyqq/blender_web_view/issues/288#issuecomment-8111376104
Main base: f9b088af93039c6e213cade559ecff18ce6ded8d

## 当前结论

该功能在同步后的 main 中已经存在，不再重复覆写公共入口。`src/App.vue` 的 Object 菜单和 `src/modules/ui-object-context/ObjectContextMenu.vue` 已提供 Blender 5.3.1 顺序的八个 Snap 子项：Selection to Grid、Selection to Cursor、Selection to Cursor (Keep Offset)、Selection to Active、Cursor to Selected、Cursor to World Origin、Cursor to Grid、Cursor to Active，并保留 `SNAP_CURSOR_SELECTED` 分隔线。

- Object 顶部菜单 `吸附` 与 RMB Object Context 使用同一 `objectContextSnapRows`、同一严格 scope 和同一 `writeObjectSnap` 路由。
- 当前对象、选区、活动物体、视角、游标枢轴、可见性、网格/对象能力和 revision 变化会使菜单意图失效；关闭菜单后才调用已有原生 handler。Grid 仅在已有动态栅格证据满足时启用，未证实项不伪造启用。
- 原有 Shift+S/UI25 饼图路径保持独立，不被 Object 菜单复用或覆盖。

## 验证

```sh
npm run build
node --test test/modules/ui-object-context/menu-model.test.mjs
node --test test/modules/ui-object-context/menu-component.test.mjs
node --test test/modules/ui-object-context/app-route.test.mjs
```

在此工作树中，构建通过；`menu-model` 11/11 和 `menu-component` 16/16 通过。`app-route` 的旧 App extraction fixture 仍缺少后来加入的 `refImageDialog` 显式 mock，因此 20 个 App-route 场景在 extraction 阶段失败；这不是 Snap 生产代码异常，也没有修改原测试断言。其余 27 个合并运行场景通过。补齐该测试夹具应作为独立测试维护，不应以自动补 mock 伪造生产功能通过。

Blender 4.3.2/5.3.1 原生菜单源顺序与当前路由范围见 `src/modules/ui-object-context/object-context.mjs`；本阶段不声称完整桌面像素级一致，未安排性能测试。
