# MESH-51 · 原生 Grid Fill 广义化

- 任务卡：[Issue #373](https://github.com/wmyqq/blender_web_view/issues/373)
- 基准 main：`7cb9344be805674c459751ae87334d07660d96ab`
- 工作分支：`work/mesh-51-native-grid-fill`
- Dot-ID：`f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`

本目录只保存 Grid Fill 广义化的独立原生 oracle 与 HTTP 回归，不改变 CORE 公共入口。

## 验收范围

以 Blender 原生 `bpy.ops.mesh.fill_grid` 为 oracle，覆盖：

- 凹边界闭环；
- 非共面/非平面闭环；
- 原始边界、UV/材质等数据不被改写；
- 取消、保存、重开、Undo/Redo；
- 非法参数和零写入拒绝。

原生是否支持多环/孔洞不由本卡假设，只有独立 oracle 明确通过时才可纳入。

## 运行

```bash
BLENDER_BIN=blender node --test test/modules/mesh-51/native-grid-fill-http.test.mjs
blender -b --factory-startup -Y -t 2 --python-exit-code 13 \
  --python test/modules/mesh-51/native-grid-fill-generalized.py -- create /tmp/grid-fill-generalized.blend
```

这是 Blender 4.3.2 Linux 云端证据；未声称 Windows 或 Blender 5.3.1 像素一致性。
