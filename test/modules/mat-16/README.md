# MAT-16 · Blender 原生「+」空材质槽

与 MAT-06 新建纯色 Material（明确新 DATA 槽）和 MAT-09 复用已有 Material 不同。MAT-16 只调用原生 `bpy.ops.object.material_slot_add()` 追加一个真空槽并设为活动。没有新的 Material ID，当前来源对象旧槽顺序、绑定、面索引、顶点/边/面、UV/属性焦点、场景选择、已有 Material ID 和 users 保持。不会为旧面指派槽。

## Blender 原生角色，不强制 DATA

没有旧槽时，正常 Blender 4.3.2 的第一个 `+` 槽采用 Blender Editing 偏好 OBDATA→DATA 或 OBJECT→OBJECT；已有活动槽时继承当前恰当原生槽的 DATA 或 OBJECT，优先于该偏好。本模块不改 Blender 偏好，不翻转新槽 link，更不写任何一个（包括隐藏）Material 指针。返回 Blender 实际新槽角色；原始 Mesh DATA backing 和有效 Material 必须均为 None，Project users 和 Object 原始直引用验证必须不变。

**第一个空槽不会给已有面上色**：原本隐含或显式面索引0仍原样，槽0没有实际 Material。不制造 material_index 属性。Blender Workbench 对“无槽、空 DATA 及空 OBJECT 且底层同样为空”均使用相同原生 empty fallback 色。原本有槽时新尾槽未被任何原始面引用，而不是“自动分配新槽”。

### 服务端合同

- `material_slot_empty_add_block(ob,LIMIT,material_slot_state=material_slot_state,state=material_slot_info,preview=preview)` → web snapshot scalar `materialSlotEmptyAddBlock:null|string`；这是完整原生 preflight，不只按 UI 颜色显示判断。
- 正常 edit op `material_slot_add_empty {fromCount,fromIndex}`，两个原生 scope 必需，count 整数0..127、来自原槽表；没有旧槽的 fromIndex 要求 null，已有则 exact 原生活动0-base index，不许 bool/数字字符串。Node 另以本机 edit token、精确 object、archive revision 校验。
- `add_empty_material_slot(ob,data,LIMIT,material_slot_state=material_slot_state)` 返回 `{index,count,link}`，顶层回执 `materialSlotEmptyAdd`。index = 原 count，是新活动原生零基尾槽，count = 原+1，link = native DATA|OBJECT，不能从客户端指定。操作套现有 undo/redo/.blend journal。所有错误未保存，已有 worker 按旧权威档案恢复；本模块无任意补偿写。
- 原始单用户本地 Mesh 物体模式、可见可选，无原生 Edit、预览、共享、库链接/override、修改器、动画、形态键、原始隐藏元素或异常 typed 属性。支持普通有面、仅点、仅线和真正空 Mesh，不是 Blender Empty 类型。128 槽为上限（127→128允许，随后拒）。原始已有槽要求原始 FACE INT 索引全处于旧有效范围；无槽只允许隐含/显式0，负数或任何越界前置拒绝。任何现有 linked/override/runtime/不可编辑 Material 引用保守拒（整个表）；最多4096原生项目 Material ID 做完整前置/后置直引用证明，原有隐藏旧 OBJECT 指针阻止，不做“再清除”的补偿。
- Worker 应先加载 MAT-06 和 MAT-10，复用它们经过验证的原始对象、属性、请求和直接 Material 指针保护。MAT-05 只作为验收辅助，不是本模块要求的运行时依赖。

### Blender 源码与真实验收

- [Blender 4.3.2 native material_slot_add](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/render/render_shading.cc#L175-L205)
- [BKE slot add 采用 USERPREF 并设置活动槽](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/material.cc#L1232-L1243)
- [原生分配的活动角色继承与偏好分支](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/material.cc#L1016-L1037)

```bash
cd test/modules/mat-16
set -e
blender -b -Y -t 2 --python-exit-code 13 --python probe_empty.py
BLENDER_BIN=/usr/bin/blender node --test material-slot-empty-native.test.mjs
LIBGL_ALWAYS_SOFTWARE=1 EGL_PLATFORM=surfaceless \
  blender -b -Y -t 2 --python-exit-code 13 --python probe_empty.py -- /tmp/mat16-workbench.png
```

- Linux Blender 4.3.2 独立原生 `+` 对照：两种 pref × 无槽 / active DATA / active OBJECT非空 / active OBJECT空覆盖皆实测，默认角色、活动继承和真正的双层空槽按上文发生。代码未修改偏好；探针专用 Blender 会话分别设置，随后恢复且不存偏好。原有属性层存在/缺失完全不变。
- 原生 Workbench FLAT/Standard 600×200 software EGL 真实离屏图中，三个中心坐标 `(100,100), (300,100), (500,100)` （无槽、首 DATA 空、首 OBJECT 空）均 RGB `(231,231,231)`。两个空首槽皆使用原生 +，没有角色翻转、无 underlying 或有效 Material、隐含索引 0 未动。该比较是相同 native 照明/色管，不声称网页截图与 native 色调像素相同。
- 四组独立 Blender native PASS：两种角色的首次安全空槽（含普通已存在面、显式/隐含0、原生无面、点和线）、对已有表追加多次并原生重开、格式/旧索引/非法 raw 与 127→128 边界、共享/linked/隐藏/真实 Edit/活跃旧 Object 指针等拒绝。已有原生 DATA 重复 Material 及 OBJECT 非空／空覆盖、全部用户数、UV及原始行顺序保存和原生读回相同，源 .blend 字节未改。原生探针与独立测试源文件不更改导入源档。
- 测试文件复用 test/modules/mat-10/probe_remove.py；PNG、缓存和日志不入 Git。

## 独立 HTTP 与跨卡验证


`POST /api/edit` operation `material_slot_add_empty` takes exactly
`{fromCount,fromIndex}` for the original active Mesh object. For no original
slots, `fromCount=0` and `fromIndex=null`. The receipt is
`materialSlotEmptyAdd:{index,count,link}`; the added native slot is active.
`mesh.materialSlotEmptyAddBlock` describes failure preconditions without edits.

This app does not create, copy, substitute, or assign a Material. The appended
slot has null original Mesh DATA backing and a null effective Material. In a
genuine Blender 4.3.2 oracle using `bpy.ops.object.material_slot_add()`, the
first slot followed both native preferences (`OBDATA` → DATA, `OBJECT` →
OBJECT). With existing slots, the added slot followed the old active slot's
DATA/OBJECT role irrespective of the user preference, including a genuinely
occupied OBJECT override opposed to its backing and an empty OBJECT with
nonempty backing. The HTTP worker uses factory preferences; the isolated
native oracle tests both without changing the worker's preferences.

The archive witness checks true Material IDs/users/node values and settings,
Mesh DATA and Object effective rows, active original index, native
face/edge/vertex selection and original scene selection, asset coordinates,
topology, UV corner flags/roles, generic attribute focus, and original full raw
material-index values/schema. Cases include implicit and explicit zeros, a
zero-vertex Mesh with a typed empty material-index layer, point/edge meshes
and 127→128 slots. A first null slot keeps the same Solid viewport colors.
Shared/hidden/unselectable/linked/overridden source and linked/overridden true
Material, dormant Object Material pointers, malformed has/no-slot raw values,
stale scope and 128-slot overflow are rejected without journal, file, revision,
selection or archive changes. Source .blend and referenced external library
also remain byte-identical. Every accepted add reopens in native Blender, and
every undo/redo matches its complete archive bytes.

Cross-feature coverage: newly created first null slot matches existing raw
index-zero faces, while the second added empty slot has no matching faces.
Native slot Move swaps the raw positions without changing any colors/binding;
native Remove discards the now-unused empty slot and compacts raw references.
The existing read-only by-slot operation and archive undo/redo verify every
transition.

```sh
dir=$(mktemp -d)
blender --factory-startup -b -Y -t 2 --python-exit-code 13 \
  --python test/modules/mat-16/fixture.py -- create "$dir/source.blend"
for pref in OBDATA OBJECT; do
  blender --factory-startup -b -Y -t 2 "$dir/source.blend" --python-exit-code 13 \
    --python test/modules/mat-16/fixture.py -- matrix "$pref"
done
BLENDER_BIN=/usr/bin/blender node --test test/modules/mat-16/material-slot-empty-add-http.test.mjs
rm -rf "$dir"
```

实测 Linux Blender 4.3.2。真实 Chrome 从无槽追加 DATA、DATA，切第二槽到 OBJECT 后再追加，原生下载重开为 DATA/OBJECT/OBJECT（三槽均空，Material ID 0，几何8/12/6，六面原始索引0）。定向 MAT16/UI07 共13/13；不代表完整回归或其它平台。
