# MAT-01 original material slot inspection: independent acceptance

Fixture and test are independent of the material-slot implementation. `fixture.py` creates a binary Blender fixture and two real library .blend files, then independently reopens them in Blender 4.3.2 and inspects RNA values. It distinguishes:

- Original mesh DATA array `[red,red,blue,null,green]` from the same mesh used by two objects: A resolves `[red,blue,blue,null,null]`, B resolves `[red,red,blue,green,green]`. A's OBJECT-linked empty slot retains its green DATA backing, but the actual resolved material is empty, never a fallback. Multiple indexes may resolve to the same Material, and object-specific native active indices differ.
- Having no slots (Blender's default raw active index 0 is invalid, transport active=null), having valid empty slots (active index 1 is meaningful), and having slots on a mesh without faces. Raw per-face `material_index` still exists and may be out of bounds; it is not encoded as a guessed resolved material.
- Original hidden/sparse face IDs, imported selected faces, independent top-level/native selection, a modifier with two original quad faces but four evaluated triangles, collection-restricted/directly restricted/hidden objects, shared and linked mesh. All are read from the original mesh; explicit frame preview gets a blocked empty summary instead of claiming evaluated slot metadata.
- True locally used LINKED Material and real local library OVERRIDE, in addition to LOCAL. Two genuinely different linked materials with the same exact ID name still have separate native RGBA/slot rows. The linked fixtures are in temporary isolated .blend files; the read response does not expose library paths/pointers/shader graph/texture metadata.
- Diffuse RGBA and Principled BSDF color set deliberately different; RGBA is metadata, not shader preview; finite native HDR components are not clamped by the API. A native persisted NaN becomes a single unavailable swatch, not failure for the object or snapshot. Exact slot limit 128 is full while 129 must block rather than truncate.

A single HTTP aggregate reads every explicit object, changes viewed objects without changing any native selection, tests native DATA-based legacy Select Similar unchanged (red faces 0/5, not OBJECT-blue face 2; hidden face 1 filtered), checks preview isolation, compares revision/history and the exact .blend bytes before/after, and reopens the download independently to inspect all original slot/material/face data again. No write API is added by this draft. Keep local temporary ports and data separate from the running preview.

# MAT-01 独立候选：原始材质槽只读检查

## 布局依据

Blender 4.3.2 的 Material Properties 将 `Object.material_slots` / `active_material_index` 列表放在上方，活动槽材质及 `slot.link` 控件在列表下方。官方的 Viewport Display 中 `diffuse_color` 是单独的颜色属性，不是材质球预览或节点的 Base Color。候选用 Vue 实现同一顺序：材质槽列表 → 原生活动槽详情 → 可折叠视口颜色。没有复制第三方页面代码，也没复制 Blender 写操作控件。

- [Blender 4.3.2 Properties 布局](https://github.com/blender/blender/blob/v4.3.2/scripts/startup/bl_ui/properties_material.py)
- [Blender 4.3 Material Slots 手册](https://docs.blender.org/manual/en/4.3/render/materials/assignment.html)
- [Blender 4.3.2 Material RNA 颜色字段](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_material.cc)

## 前后端合同

- `mesh.materialSlotInfo`: `{slots:[{index,link,material,dataMaterialName}],activeIndex,block}`；原生0基索引，不按材质名去重/排序、不改原生活动索引；列表上限暂定128，超限只说明不显示部分槽。合法无槽为 `slots:[],activeIndex:null,block:null`，区别无对象、旧快照或 native block。每槽 `link` 为原生 `DATA|OBJECT`，精确UTF8名字（包括已有空格、特殊符号）。`material:null` 表示有效材质为空，不从 `dataMaterialName` 回退，连对象覆盖空槽但 DATA 非空也按这个规则显示。`dataMaterialName` 在 DATA 等于有效材质名（或均为空），OBJECT 仅作为另列参考。
- `material` 为 `{name,diffuseColor,useNodes,origin}`；来源固定 `LOCAL|LINKED|OVERRIDE`，不展示底层连接库路径；`diffuseColor` 是原生有限RGBA（不能读置null，不生成灰色假值）。色块对 RGB 作线性→sRGB，alpha 对棋盘透明度只作CSS边界裁剪；控件详情始终可复制原始数值，不把浏览器色块宣称与工作室灯光/色调映射像素一致。零alpha色仍显示棋盘，和无色属性、空槽不同。
- 无面用量/每面槽索引/写操作。现有 `faceMaterialKeys` 仅服务「按相同材质选面」并按原生 DATA material 合并，不能推测 effective slot（尤其 OBJECT overrides/空槽/重复材质）。后续若用户需要用量，独立只读请求按 revision/对象/范围统计原始面，不让每个快照遍历全部面。


## 验收

正式验证：node --test test/modules/mat-01/*.test.mjs；额外 Blender background 运行 test_material_slots.py 与 Python test_material_slots_guards.py。面板只读取原生 DATA/OBJECT 槽、原生 RGBA（非着色器）。Chrome 共享网格两对象分别显示活动 #2 半透明与 #1 空 OBJECT 覆盖，保留底层沙黄色但不回退。单独下载与唯一 R0 archive SHA256 一致，原生 4.3.2 重开一致。
