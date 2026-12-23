# MAT-03: assign the active material slot to explicit mesh faces

Tested on Linux Blender 4.3.2.

- `material_slot_assign {mode:'f',ids,index}`: only the current native active, zero-based slot; explicit 1–2000 unique original face IDs from 3D face selection; within editor mesh size budgets. Reply `{index,selectedFaces,changedFaces}`, both counts. The input slot must exist and still be active. A valid empty DATA or empty OBJECT slot can be assigned. Two slots with the same Material are independent indices. The command does not infer slots from material names or the existing Select Similar material grouping.
- Single-mesh Blender Edit Mode `bpy.ops.object.material_slot_assign()` uses the active slot index and writes it to selected BMFace material numbers. The product preserves those semantics with original native `MeshPolygon.material_index` RNA writes in Object Mode instead of round-tripping through BMesh. It never changes native or scene selection. In the real Blender witness, BMesh changes an unrelated unselected raw stored value 42000 into -23536, wraps 2147483647, and removes existing all-false UV flags; the original RNA path does none of that.
- The operation changes only explicit selected face indices that require a change. It never creates/selects/reorders/deletes slots or edits Material datablocks. The first actual assignment may materialize Blender's own existing-by-default FACE/INT `material_index` layer; defaults are implicit zeros when absent. Existing all-zero storage is preserved. An already-matching selection is a no-op and does not materialize the attribute.
- Slot bindings, active slot, meshes' geometry/UV, edit/render/clone roles, face/edge/vertex selection, and unselected raw signed indices are unchanged. A first native FACE INT insert can shift Blender's numeric generic active attribute index; the implementation restores the exact pre-existing generic attribute name or its original no-active state and verifies color focus. A native failed write restores signed archived values through the existing FACE INT attribute (the polygon setter itself clamps negatives) or removes only the new layer when it originally did not exist.
- Eligible mesh: visible selectable original editable local Object and single-user local Mesh in actual Object Mode, no override/shape keys/modifiers/object or mesh animation. An original Object reporting OBJECT while the underlying mesh is being edited by another Object is not eligible. Material datablocks referenced by the slot can be linked because they are not written; object and mesh cannot be linked or overridden.
- Invalid face IDs/indices, mode, duplicate IDs, invalid original face ring, selected hidden face or associated hidden vertex/edge reject the whole action. Unrelated hidden faces, vertices and edges are preserved and do not block a valid request. Existing incompatible topology/flag schema is explicitly rejected (the fixture can create a wrong-type `material_index` collision by renaming a POINT FLOAT attribute). General `material_slot_assign_block` can reuse an already computed MAT-01 slot state; visibility of the explicit selected faces is proven at submit.

Release-fixed source: [native Assign writes selected BMFace index](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/render/render_shading.cc#L265-L342), [native original Polygon RNA getter/setter](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_mesh.cc#L585-L603), [Mesh→BMesh index copy](https://github.com/blender/blender/blob/v4.3.2/source/blender/bmesh/intern/bmesh_mesh_convert.cc#L497-L503), [BMFace uses short material index](https://github.com/blender/blender/blob/v4.3.2/source/blender/bmesh/bmesh_class.hh#L260-L268).

```sh
BLENDER_BIN=blender node --test test/modules/mat-03/*.test.mjs
```

Five groups include independent direct native Edit assignments; same material and empty-slot witnesses; first storage/focus and absent-state no-op; raw signed values and COW isolation; blank material slot, linked and shared state, selection scopes and typed collision; postsetter failure rollback for existing/absent storage; and true linked-material archive reopen with unchanged source bytes. End-to-end native leaf took about 0.055 s for one 2,000-face fixture (local test, not a viewport speed claim).


# MAT-03 assign only the current existing native material slot to explicit original faces

This independent Blender and HTTP witness covers an existing activity workflow, not editing materials. Operation: material_slot_assign with data {mode:'f', ids:[original face IDs], index:exact native active slot}. Strict unique visible original faces, current revision, an eligible local unshared original mesh, selected face/edge/vertex visibility and bounded input. Both existing DATA and OBJECT empty slots are assignable by index; linked/override Object, linked/shared Mesh, collection-restricted/hidden object, modifier/shape/animation and invalid or stale selection are refused. An existing linked Material alone is not a mesh write restriction.

Verified using Blender 4.3.2 background Edit FACE and the real bpy.ops.object.material_slot_assign() operator:
* Slot 0 and slot 1 point at the exact same material, but 0→1 changes the original index. Mixed already-correct/incorrect selected faces edit exactly those with a differing slot. Native FINISHED with no changed face is insufficient for committing a history entry.
* Valid DATA empty index 2 and valid OBJECT empty index 3 both assign their real slot indices. The OBJECT empty case retains its underlying green DATA material and does not install or substitute a material.
* For an originally absent native FACE INT material_index attribute, the first useful nonzero assignment creates only that attribute. A separate direct RNA probe proves that this allocation shifts generic active attribute identity from the inactive UV layer to the previously active UV layer, despite the same raw active attribute index. Persisted archive must preserve the original generic focus and UV roles.
* Native Edit scratch can delete a completely unrelated inactive all-false flag, can remove a previously existing material_index attribute when all indices become zero, and narrows genuinely stored unselected 32-bit old values (2147483647→-1 and 65536→0). A native-selected-face coordinate/reference on a scratch is useful, but its broader changes are not the contract. The persistent result keeps exact source schema except legitimate initial allocation, preserves its 32-bit unselected values, and only changes selected raw FACE INT assignments. It still supports assigning slot 0.
* A hidden unrelated face, edge, or vertex can coexist with assigning visible unrelated faces. A requested face with hidden flag or with an incident hidden edge/vertex denies the entire batch.

HTTP aggregate independently compares native reopened .blend per successful commit, exact undo/redo bytes, input/archive dates/history/revisions and linked source bytes unchanged for all refusals; native selected flags, original active object, object-specific slots, DATA fallback, true UV pins and dormant UV flags, sharp/seam/color/generic attributes, topology and a distinct Mesh ID alias are preserved. Existing legacy native mesh-DATA Material identity keys still operate; MAT-01's read-only slots remain unchanged by face assignment.

    BLENDER_BIN=blender node --test test/modules/mat-03/*.test.mjs

# MAT-03 实现：仅 Assign 到已有原生活动材质槽

[Blender 4.3.2 Material Properties](https://github.com/blender/blender/blob/v4.3.2/scripts/startup/bl_ui/properties_material.py) 原生位置是在槽列表与活动材质详情下方，编辑模式显示 Assign/Select/Deselect。本卡只实现「分配给所选面」，不绘制假 Select/Deselect，不创建材质/槽、改变链接/颜色、修改选择，或把其它槽暗设为活动。显式按钮点击即请求，符合原生列表流，不另加确认模态。MAT02 只在物体模式切槽，当前面编辑里如需换槽先切回物体、设置原生活动槽，再回编辑模式选面。

## 合同

- `material_slot_assign` data `{mode:'f',index,ids:[...完整的有序原始选面]}`，`index` 精确匹配原生 `active_material_index`，不接受当前浏览槽代替目标；`mesh.materialSlotAssignBlock`: null 才可写。原生活动槽必须已存在，允许选择有效的 DATA/OBJECT 空槽；这表示分配到没有材质的槽，不新建材质、不把 OBJECT 空槽偷偷回退 DATA。独立可编辑原始 mesh、不适用共享/只读副本。当前与 native 实现对齐：只拒所选隐藏面或其关联隐藏点/边，无关隐藏保留，明确可见原始面最多 2,000 个，不过滤任何成员；有效 OBJECT 绑定可作为目标但不改绑。网页直接检查已知所选面及其面角顶点；用原始 faces/edges 仅在端点对唯一时确认隐藏关联边。由于快照不带 loop.edge_index，重复边、坏/缺 edge map 时不猜测，由 Blender 原生核实整批且 UI 提示。Blender worker 以对象模式直接写原始 polygon 槽索引，网页仍只能从编辑面模式调用。无变化应后端拒写，前端没有 raw per-face slot 且不能从 MAT01 或 `faceMaterialKeys` 合并序号推断无变化。
- `materialAssignState` 为 `{info,assignBlock,display,mode,enabled,disabledReason,epoch,revision,object,faces,edges,hidden,selectedIds}`。传单选活动、原始可写网格、非 preview/相机/局部/变换/抓取/busy 等真实状态；与 MAT02 不同，本操作修改网格面，此处用几何可写规则合理。显示模式明确 edit/f，`edges:mesh?.edges` 只接受原始 cage，缺/歧义则推迟精确隐藏边检查给 native；完整选面保持顺序（超范围/重复/隐藏的任何成员整批拒绝）。列表与颜色只读不依赖分配权限。
- `materialAssignEligibility(state,readMaterialSlots)` 应由 App computed，只在 `display==="edit"` 给 panel `assignment`（物体模式不显示按钮）；槽 index/name/ID signature/同项目对象修订与精确选区冻结成 scope。App `assign(scope)` 事件同步调用 `materialAssignCommand(scope,currentState,readMaterialSlots)`；scope 与 live 不完全相符则拒，不 silently retarget，也不从旧视口 selection 重新捕获用户未确认的范围。App 用现有 `edit` 的 busy 同步闩，给 panel `assignPending` 提示切勿乐观改变颜色/选择，真实 R+1 后方向由 archive authoritative。这里不存跨交互的本地 modal draft；UI 渲染时获 scope，点击时立即再验证。
- `preserveMeshSelection` 与 `preserveUvPickHistory` 同为非拓扑套用，添加此 op，保持原来脸 ID/active/order；不介入 WEB selection 以外的 Blender native select state，不自动做补偿分配。后端任何拒写原存档不应变化，明示原生错误，不能自动重放。


## 集成验收

真实 Chrome 8V/12E/6F 点选顶面，活动槽#1，R1后同一面选仍1/6。Native reopen只有面5索引 0→1，其他保持0，重复无写入，Undo/Redo byte exact。MAT02→MAT03跨接口4×2字节历史、UV pins不变，HTTP 11×2。
