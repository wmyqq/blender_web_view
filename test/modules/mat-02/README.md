# MAT-02 candidate: existing active material slot

Independent candidate, verified with Linux Blender 4.3.2. No repository writes.

- `material_slot_activate {index, fromIndex}` accepts the zero-based native target slot and the expected old active slot (integers only, both required). Returns those two indices on success. It only sets `Object.active_material_index`; it does **not** assign faces, activate or select an object in the scene, change shading or colors, add/remove/reorder slots, or cause any extra saves. A genuine empty DATA or empty OBJECT slot remains a selectable existing slot even when its material is null; selection does not create or resolve a fallback.
- The snapshot can display `materialSlotActivateBlock` from `material_slot_activate_block(obj, *, material_slot_state, state=None)`. The integration may pass its already computed MAT-01 `materialSlotInfo` as `state`. The operation re-reads authoritative original MAT-01 state and uses its cap 128, exact object/data slot count checks and true active index. Missing slots, invalid/stale index or same-index requests reject without writes.
- Only an original visible selectable editable local Object is eligible. Transform locks are unrelated; actual object/collection select restrictions are honored. Directly linked or library override **Objects** are blocked. A local Object using an original shared or linked **Mesh**, bound linked/override Materials, and ordinary modifiers or unrelated animation can use this object-local focus.
- Crucial native edit boundary: reject both `obj.mode != "OBJECT"` and `obj.data.is_editmode`. In Blender 4.3.2 the setter also writes `BMEditMesh.mat_nr` when the Mesh is in Edit Mode. In the native witness, changing an **OBJECT**-mode alias B's slot to 2 while its shared mesh is edited by A leaves A's own active index at 0 but changes the material index of A's next F-created face to 2. The product never invokes this side effect.
- The native slot index property is not animatable. Ordinary keyframe/driver insertion rejects it, and manually authored RNA FCurves/drivers targeting that property are ignored on actual evaluations. Thus unrelated animation does not need to block this operation. Native RNA can clamp invalid caller values or temporarily write a linked object's in-memory slot; the product rejects those requests. A native archive reopen proves a local Object's selected slot on linked Mesh data persists and leaves the linked source archive byte-for-byte unchanged, unlike a direct attempted linked-Object in-memory write.
- The original scene selection, raw face material indices, other Objects sharing the Mesh, UV roles and values, object material bindings and the Mesh/Material datablocks are preserved. Failure attempts reverse only a known original Object-Mode index change; the enclosing command must not archive an unverified result.

Source: [active index getter/setter and BMesh side effect](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_object.cc#L1023-L1043), [active property flags](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_object.cc#L2809-L2818), [RNA animation path eligibility](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/anim_sys.cc#L327-L352).

## Native tests

```sh
for case in object edit linked animation; do
  MAT_ACTIVATE_PROBE=$case blender -b --factory-startup --threads 2 --python-exit-code 1 \
    --python recovery/mat02-draft/native/probe_activate.py || exit
done
for case in native invalid edit linked; do
  MAT_ACTIVATE_TEST=$case blender -b --factory-startup --threads 2 --python-exit-code 1 \
    --python recovery/mat02-draft/native/test_material_slot_activate.py || exit
done
```


# MAT-02 original active material-slot selector: independent draft

The fixture opens binary Blender witnesses using actual Blender, reads the exact native slots/materials/UVs/face assignment/selection and uses only the native property obj.active_material_index for the oracle. The web operation is material_slot_activate with {index,fromIndex}, exact chosen object/current revision, and two strict zero-based integer indexes. Matching material identity, links, color, or text is not a substitute for a slot index.

Measured under Linux Blender 4.3.2:
* A target goes from slot 1 (OBJECT blue) to 4 (DATA pointing at the same blue ID), then 3 (OBJECT empty with nonempty DATA backing), then 2 (DATA empty), then 0. Another object sharing the same Mesh retains its independent active index/material. The original data slots, object-specific slot roles, empty override, faces and raw material_index values including 32767, original hidden/selected states, UV coordinates/roles/pins, topology, generic attribute, and active/selected objects are unchanged.
* Native RNA silently clamps out-of-range 999 to 4 and -900 to 0, so protocol requests must reject invalid indexes instead of directly trusting Blender. Activating exact 127, an existing empty slot at total 128, is valid; 129 slots is the independent MAT-01 inspection/write cap.
* A local object can activate a slot holding a linked Material or backed by a truly linked Mesh. This does not make the Mesh/Material editable or modify the source library. Linked/override Object and actual invisible or unselectable objects are read-only. A normal existing modifier and ordinary location animation remain intact; the native active index itself is non-animatable under 4.3.2 (keyframe_insert/driver_add reject it; a force-created FCurve does not evaluate, a direct invalid driver reports invalid/no change). Actual curve keys/handles/endpoints must remain identical through activation and history.
* A mesh still in native Edit Mode is denied even if the requested alias Object reports OBJECT; separate native direct probe (../native/probe_activate.py) establishes the shared BMesh effect. Public /api/import and worker load normalize Edit Mode back to Object Mode, so the HTTP fixture does not pretend to reproduce edit mode through archive import.

Aggregate includes full payload shape, no-op/current revision with wrong fromIndex, stale revision, excluded objects, independent active object, preview state, authoritative native reopening after every accepted operation and all undo/redo archive bytes. No new material, assignment operation, or rendering is involved.

# MAT-02 实现：单击已有材质槽成为原生活动槽

基于 [Blender 4.3.2 Material Properties 官方实现](https://github.com/blender/blender/blob/v4.3.2/scripts/startup/bl_ui/properties_material.py) 的原生列表：选择一行实质改变 `Object.active_material_index`。网页也只在可写状态让该行成为显式动作，无额外弹窗、无假本地「活动」；只有原生保存回读会改变高亮和活动槽详情。没有建槽、创建材质、改变链接/颜色/面分配、切材质到网格或修改材质预览。

## 原生合同

- POST `op:"material_slot_activate", data:{index,fromIndex}`，两个字段均为严格零基整数、必须在真实已有范围内、不同；同一材质在多槽仍分别可选。可设原生空槽为活动，Object override 空材质不改/不回退。同一共享原始网格上的对象可分别选择活动槽，linked 材质也仍可读/可切槽（不去编辑其材质）。
- 只允许 Object mode 的可见、可选、合法本地 Object；拒 linked/override Object、编辑中的共享网格（即使请求对象自身报告 OBJECT，低层 setter 会触及共享编辑运行态）、预览/只读/多选、未准备好或 `fromIndex` 不符。`mesh.materialSlotActivateBlock` 为空语义必须显式 null，拒绝由 native snapshot 说明；MAT01 读已存在材质槽不依赖该写权限。App 模式也须是物体模式。
- 已知后端摘要同形 `{index,fromIndex}`；网页不使用摘要猜测原生焦点，必须待原生 snapshot 返回。

## App/wiring

`MaterialSlotsPanel` 保留 MAT01 的 `info`，另加 `activation`（`{scope,reason}` 或 null）和可选 `pendingIndex`，发 `activate(intent)`，不自行请求。列表只有 MAT02 后端已接时呈现行按钮；当前活动、忙、非物体/只读时 `aria-disabled`、不进 Tab，文字仍清晰可读。保留相同 button DOM，不因等待状态替换焦点；等待只用状态文字，仍由 `info.activeIndex` 标原生活动。

`state` 建议 `{info,activateBlock,enabled,disabledReason,display,epoch,revision,object}`；源为当前精确对象、document epoch/archive revision/原生 slot info/原生 block。`enabled` 来自单一已选活动对象且该操作原生允许（不要使用用于编辑几何的 writable/mesh.editable/mesh.tooLarge，普通共享 Mesh 有意允许）并且 online / !busy / !preview / !inCamera / !local / !变换/抓取 / !锁等（不让 onclick 仅凭 UI disabled 授权）。`materialSlotActivationEligibility(state,readMaterialSlots)` 一次构造有界签名，不每行 O(N²) 扫槽；用户点击捕获已渲染 scope 与源/目标索引及签名；App 事件同步调用 `materialSlotActivationCommand(intent,liveState,readMaterialSlots)`。相同对象/修订/epoch/源与目标签名且再次 eligible 才写，按钮旧快照、第二次快速点击和源槽已变均拒绝。App 设置 pending 仅辅助显示，不能乐观选中；失败释放，成功以回包归档状态更新。通过正常 edit/撤销链；保留浏览器现有3D物体/网格选择和历史（参考非拓扑 UV 写的两份 preserve 列表）。同一有效对象下 R+1之外的结果不得伪装焦点更新。


## 集成核验

在独立 Chrome 共享 Mesh 的两个对象，A #2切换为空槽#3，B #1 OBJECT空覆盖不变；R1 archive重开仅A活动索引变化，面slot仍[0,1,2,0,1,2]；Undo/Redo逐字节恢复。Node HTTP原生九组归档与undo/redo独立对照，运行 node --test test/modules/mat-02/*.test.mjs。
