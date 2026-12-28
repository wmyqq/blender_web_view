# QA-05：Edge 菜单测试夹具同步

- **认领 Dot-ID**：`f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- **分支**：`work/qa-05-edge-menu-fixtures`
- **范围**：仅更新 `test/modules/ui-edge-menu` 的抽取/菜单测试夹具，使断言跟随 main 已存在的 `canEdgeSplit`、`canScrew`、`EDGE_COLLAPSE`、`EDGE_SPLIT` 能力行；不修改 `src/App.vue`、生产菜单或服务器。
- **动机**：当前 main 上 UI Edge 菜单 11 个旧断言因能力行已合入而失败，掩盖后续叶卡回归；这是测试基线漂移，不是 MESH-106–110 生产代码回归。
- **安全边界**：只调整测试期 mock refs、预期菜单行和夹具说明，保留现有行为/焦点/取消/域切换测试；不删除实际能力覆盖。
- **验收**：`node --test test/modules/ui-edge-menu/*.test.mjs` 全绿，MESH-106–110 叶卡测试、`npm run build`、`py_compile`、`node --check` 通过。
