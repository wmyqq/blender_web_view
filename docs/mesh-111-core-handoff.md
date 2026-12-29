# MESH-111 · Blender 原生流形区域挤出叶适配器

Dot-ID: `083958448a01130d6f38c4b018114dbb5d120984fb34468e1857d4979d98f01a~6b23c40e0f0083eabf43ddb50139c524`
Issue: #419
Main-Base: `02b6fce26f5589e44ea2151e2c5b5e62120ac652`
Branch: `work/mesh-111-native-extrude-manifold`

## 首小节 S0 限定
`server/modules/mesh-111/native_extrude_manifold.py` 建立 Blender 4.3.2 factory 隔离场景、单个可见本地 Mesh 目标与独立工作副本，在 Face/Edit 域调用 `bpy.ops.mesh.extrude_manifold`。本卡是验证型叶模块，不接生产 API/UI。

最新 probe 修正（commit `595d9d2daa208f3412c3799f35a981d6065f7ddb`）包含显式平移输入、geometry-only digest（selection 独立记录）、单可见目标约束与 `finally` 清理；空选修正（commit `9ab2c80cbdd6f0d0dcb609d21c7592931623d6e6`）清除顶点/边/面选择后再验证 zero-write；基础 probe commit 为 `87dfe81c9b26cd51e12b2e27ab2d3da8d08eb54b`。

## 证据字段
probe JSON 记录 `poll`、`operatorResult`、`operatorError`、`workingBefore/After`、`sourceUnchanged`、`geometryChanged`、`invalid.zeroWrite`、`cancelled.zeroWrite`、`budgetWithinLimit` 与 `pass`。空选非法路径保持完整 digest 不变；取消路径是 guard-level no-op，不能冒充真实交互取消。

## 复现命令
```sh
BLENDER_BIN=blender node --test test/modules/mesh-111/native-extrude-manifold.test.mjs
python3 -m py_compile server/modules/mesh-111/native_extrude_manifold.py
node --check test/modules/mesh-111/native-extrude-manifold.test.mjs
git diff --check
```

## 当前状态
runner commit `29ad87de76db4b421c751fd0f82078ccaadc2fb4`、handoff 初版 `ce43c35984beb00629a63e0770d076b7aa26381c`、同步文档 `29a98d7243cd27ce107b523b9f3261ed39d2be7b` 已推送。云端 Blender 4.3.2 实测已执行：`py_compile=PASS`、`node --check=PASS`、`node --test=1/1 PASS`、`git diff --check=PASS`；探针输出 `MESH111_NATIVE_PASS`，包含 `geometryChanged=true`、`sourceUnchanged=true`、空选 `zeroWrite=true`。本状态仍是 S0 探针证据，不宣称生产 API/UI 已接入。

## 边界
只新增 `server/modules/mesh-111/`、`test/modules/mesh-111/` 和本 handoff；不修改 App、viewport、worker、公共 API 或 UI。
