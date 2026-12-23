# MAT-06: create one solid-color material and append one DATA slot

Verified on Linux Blender 4.3.2.

- Command `material_slot_create {name,color:[r,g,b]}`: 1–63 UTF-8 byte exact new name; no boundary whitespace/controls/invalid encoding, no silent trim, no exact duplicate Material ID name (including an existing linked/override ID). Internal spaces remain unchanged. RGB consists of finite linear values in [0,1]. Response `{name,index,diffuseColor:[r,g,b,1]}` with the actual native Float32 RGBA and zero-based new slot index.
- Uses native `bpy.data.materials.new` → default nodes → the new Material's Viewport Display and Principled Base Color → native `mesh.materials.append` → `object.active_material_index`. No existing Material is copied or edited. Blender's direct `bpy.ops.material.new` can instead copy contextual existing material and relies on the Properties UI for binding, so it is purposely not invoked. Default Principled connects to active material output; alpha 1. The tested defaults are Roughness .5, Metallic 0, IOR 1.5, Specular IOR Level .5; all unrelated shader/render settings retain native defaults. In 4.3.2 default surface render mode remains DITHERED; alpha-one diffuse does not require an "OPAQUE" mode override.
- Appends one original **DATA** slot and makes only that new slot active; existing slot IDs, DATA/OBJECT choices and empty or linked material bindings stay unchanged. No geometry, UV, UV flags, scene/mesh selections, or raw face material indices are touched. If there were no original slots and faces had the implicit index zero, those faces naturally resolve to the new first slot. This is effective material binding, not an explicit face assignment. Existing nonzero slot tables must already cover every raw original index. Any negative/out-of-range value is rejected, rather than silently changing the meaning of Blender's legacy rendering clamp. When there are zero slots, only raw zero is accepted. Empty/point/edge-only meshes are allowed.
- Conservative normal write scope: original visible selectable editable local Object and single-user local Mesh in genuine Object Mode, no shared Edit runtime, modifiers, animations or shape keys, no hidden geometry, and existing mesh-size ceilings. Total 128 original slots including the new one. The snapshot helper `material_slot_create_block` may reuse an already computed MAT-01 slot state. Signed original index bounds and project-wide duplicate names are validated only at submit to avoid scanning them on every snapshot.
- A unique 63-byte UTF-8 name persists exactly; a colliding native 63-byte name can be shortened rather than visibly suffixed, and Blender can permit identical names across a local and a linked ID. Explicit global duplicate checks and exact native readback are therefore necessary.
- A failing command only removes an exactly identified just-appended tail slot after verifying shape and old bindings, and only removes its unbound newly allocated Material. Blender 4.3.2's last `mesh.materials.pop` can leave the object with a stale slot count, while clearing all materials can delete pre-existing all-zero face-index storage. The tested native removal command on the exact new occupied tail restores both first-slot and existing-slot cases without changing original face indices or that storage. Uncertain state is never compensated by guesses; the transaction must fail without save and reload its authoritative archive.

Fixed-release source: [native New Material with contextual copies and template binding](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/render/render_shading.cc#L696-L763), [original mesh append and last-pop implementation](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/material.cc#L555-L605), [original material slot setter/native active Object property](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_object.cc#L1023-L1043).

```sh
BLENDER_BIN=blender node --test test/modules/mat-06/*.test.mjs
```

Native witnesses include unique 63-byte Unicode, first slot on no-face and default-index faces, signed invalid raw-index refusals, duplicate local/true-linked names, preserved existing overrides and Material IDs, genuinely empty DATA slots, failure injection immediately after append and activation, and native archive reopen with unchanged underlying library bytes.


# MAT-06 独立实现：新建原生纯色材质 + 追加 DATA 槽

[Blender 4.3.2 Material Properties 的槽列表/新建入口](https://github.com/blender/blender/blob/v4.3.2/scripts/startup/bl_ui/properties_material.py) 提供布局参考。网页在右侧材质标签「材质槽」列表前放『新建纯色材质…』，即使列表真为空也看得到。入口 Reka 确认，MAT01 展示、MAT02 切活动、MAT03 Assign保留，不复制任何第三方页面。

## 建议合同（已与原生负责人对齐字段）

- 'material_slot_create {name,color:[r,g,b]}'，三个数字均为线性RGB [0,1]。由标准 sRGB '#RRGGBB' picker/文本转线性，不发送 hex 或 alpha，原生固定 alpha=1，颜色同时写新材质 diffuse_color 与 Principled 基础色。本操作仅新建一个普通原生材质、追加独立 Data 槽并把它设到 native active。原生摘要 '{name,index,diffuseColor:[r,g,b,1]}'；HTML 色块只用于选择输入，不宣称等于场景渲染。
- 不自动执行 Assign/不修改现有素材或面索引。唯一可见特例：真正零槽且已有面的合法网格，首次槽对应已有默认索引0，Blender按材质显示/渲染时可看到新色，而没有改写原始面材质索引。对话框专门显示真实已有面>0时的这条提醒。零槽无面/点线网格亦可创建，不给虚假非空提示。
- 材质名 UTF-8 最大 63 字节，拒纯空白、首尾空白、C0/C1/DEL、NUL 和不合法代理对；保留内部空格/大小写/Unicode原文，不自动trim/规范化/追加后缀。MAT01本对象所有有效材质和OBJECT底层DATA已知名字可即时拒，项目其它对象、全局未分配/链接/覆盖的 material 名冲突只由native检查；不搜索多余数据以 speculative 地确认唯一。前端没有拿 MAT02 旧名称做“自动同名替换”。
- 仅单一已选原生活动、真正独立可写的物体模式 Mesh，拒共享/链接/只读、归档预览、原始隐藏等。'mesh.materialSlotCreateBlock' 必须显式 null；前端不会模拟 native 校验。模块列表上限沿 MAT01 128 条，正式以 native 操作较细限制为准，保留 metadata reason 的优先级。


## 浏览器集成核验

从无槽立方体建立 #202B38 首槽，默认0面保持0；追加 #C69B60 不改原来任何面色。Tab 编辑后明确选面#5，Assigned后只该原生面材质索引0→1、实际双色实心显示；G/Z拖动颜色同步且Esc取消不写。3个原生下载中源与Principled Base Color均为相同线性RGBA，Alpha=1；尺寸/拓扑8/12/6。