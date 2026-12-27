# VIEW-04 Core handoff

本卡新增 `src/modules/view-04/pose-contract.mjs`，只提供视角快照的独立 schema 与回放验证，不接公共 API。

## 已验证

- 透视/正交 pose JSON round-trip 字节稳定。
- 六个基准方向旋转均可验证、可确定性序列化。
- 负缩放父矩阵以 16 元素矩阵原样保留，不做有损 TRS 分解。
- 零四元数、非法投影、无效距离/裁剪范围、旧 schema 版本、未知字段和坏矩阵均在持久化前拒绝。
- 反序列化结果冻结，避免调用方在回放期间悄然修改快照。

## 命令

```bash
node --test test/modules/view-04/pose-contract.test.mjs
npm run build
```

公共 `viewport_pose` 接线、真实 Blender 往返和 5.3.1 像素对照仍由 CORE 负责。
