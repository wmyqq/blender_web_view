# MESH-32 平分 Bisect

编辑面模式，单一凸平面闭合流形网格的所有面全选后，F3「平分网格」或「网格 → 平分网格」。选局部 X/Y/Z 切面位置，保留两侧或清除一侧；清除一侧可选封盖。真实编辑由 Blender `bpy.ops.mesh.bisect` 完成，不是 Three.js 切割或视图预览。局部切面转为原生操作所需世界点和逆转置法线；核验后才写入原生 .blend。

首版至多 128 顶点／384 边／128 面，非退化、无隐藏、无修改器、无自定义角法线／自定义属性。支持最多两层普通 UV、原生面材质／着色与边接缝锐边。严格内切，避开原始顶点；不支持任意斜平面、凹壳、开放网格、正负双清除、保留两侧同时填充，也不支持交互拖拽预览。封盖采用 Blender 自身 UV、材质及法线，不保证可直接使用的展开。成功选中真实切环边；失效回执不得重复提交。

验收：`npm run build`，`BLENDER_BIN=blender node --test test/modules/mesh-32/*.test.mjs`。HTTP 使用真实 Blender 4.3.2，对照独立原生操作、拓扑、UV、面材质和边标记；覆盖对象旋转及非均匀缩放、切环、拒绝无效参数、过期版本、来源不符、逐次撤销字节不变。

## Verified Blender 5.3.1 schema boundary

In the official Linux 5.3.1 executable the native edge seam attribute is `uv_seam` (EDGE BOOLEAN); 4.3.2 retains `.uv_seam`. Blender 5.x also shares UV selection across UV maps, rather than having independent selections per map. The candidate checks exact native field names, domains/types and domain lengths both before and after 5.3.1 bisect. Source shared UV selection may be absent or the complete, all-false native trio (`.uv_select_vert`, `.uv_select_edge` on corners; `.uv_select_face` on faces). Any nonempty, partial or malformed authored selection is rejected before mutation, not cleared or reconstructed. Native output must contain the complete all-false group with UV, and no shared selection attributes without UV. Unexpected attributes are rejected; no new blanket allowlist. UV readback uses the real typed generic FLOAT2 attribute on 5.3.1. The existing geometric, winding, material, original seam/sharp, role, edge selection and UV interpolation proofs remain.

Targeted real 5.3.1 verification includes both-side, negative/positive caps, open cut, source UV without shared fields, source without UV, native reopen and exact byte undo. Authored true and partial UV selection refuse without writing; twelve independent real-Mesh schema fault-injection cases cover missing/nonempty/wrong-shape or foreign fields. The 4.3.2 path keeps its previous source constraints and native semantics. No full 5.3.1 regression or Windows/Chrome acceptance is claimed.
