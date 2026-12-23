# MAT-18: create a native pure-color Material inside the active empty DATA slot

Native implementation verified on Linux Blender 4.3.2. No existing checkout or remote changes.

- Candidate command: `material_slot_create_bind {index,fromCount,name,color:[r,g,b]}`.
  Response `materialSlotCreateBind:{index,name,diffuseColor:[r,g,b,1]}`; snapshot
  `materialSlotCreateBindBlock`. There is no new GET. Index is zero-based and
  must still be native active; fromCount must still equal the original count.
- Unlike MAT-06 there is no new slot. Unlike MAT-17 a new Material ID is
  allocated. Native null DATA pointer only; no replacement, link change,
  reordering, active-index change or face assignment. An already-full 128-slot
  table can be filled. References already using the slot intentionally display
  the new color. No changes to original geometry, selections, raw material
  indices, UV/flags, or original Material content. An absent raw index layer
  is not created. Also supports an existing empty slot on a mesh without faces.
- Exact new name follows MAT-06: 1–63 UTF-8 bytes, no edge whitespace, control
  characters, or invalid Unicode; no trimming, normalization or suffixing.
  Existing names may legitimately contain imported whitespace. Exact duplicate
  rejection includes **all** loaded Material IDs (local, linked and overridden).
- Fixed RNA Graph follows MAT-06: a new local Material with native Principled
  connected to Material Output; uniform finite [0,1] linear RGB is written to
  both Base Color and Viewport Display. Stored float32 RGBA returned exactly,
  Alpha=1, native defaults unchanged (tested Roughness .5, Metallic 0, IOR 1.5,
  and Specular IOR Level .5). Do not claim a distinct surface render mode
  called Opaque: the default reported by Blender 4.3.2 is DITHERED.
- Same ownership bounds as MAT-17: visible, selectable local original Object
  and exclusive local Mesh, no linked or override mesh/object/data backing,
  modifiers, animation, shape keys, hidden native mesh elements, external
  Object/Mesh owners, or visible/latent Object Material pointers. A different
  empty OBJECT row with local DATA backing is possible; its binding is kept
  exactly. All original raw face indices must be legal for the original table.
  Creation reserves one ID in the existing 4096-Material and 8192-project-data
  verification budgets. The embedded default node tree is not an additional
  `BlendData` collection item; tested full (4095→4096, 8191→8192) boundaries.
- `create_bind_material_slot(obj,data,limit,*,material_slot_state)` and
  `material_slot_create_bind_block(obj,limit,*,material_slot_state,state=None,preview=False,full=False)`.
  Import after MAT-06 and MAT-17 just as their sibling features load audited
  primitives. Use full eligibility for snapshot if it is not already proved
  in the same synchronous snapshot; explicit write always independently repeats
  validation. Native worker performs snapshot after view update and saves only
  on success, restoring the authoritative previous archive on error.
- A new Material starts at users=0; the DATA setter makes it users=1 owned
  by the original Mesh. On a known failure, the exact pointer created by this
  transaction is restored to null, then only the new ID is removed after
  confirming users=0 and no native owner, using `do_unlink=False`. If uncertain,
  fail without saving and let the existing transaction restore the original
  archive. Does not pop/remove/rebuild a slot, delete any prior Material,
  unlink unknown references, or restore selection by guessing.

Release-fixed source: [Material Properties selector](https://github.com/blender/blender/blob/v4.3.2/scripts/startup/bl_ui/properties_material.py#L120-L127) uses `Object.active_material`. [Object active RNA](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_object.cc#L1059-L1069) and [indexed MaterialSlot RNA](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_object.cc#L1278-L1302) both use the native existing-assignment path. [Native DATA/OBJECT assignment](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/material.cc#L1015-L1063) updates the user reference. [Native datablock allocation](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_main_api.cc#L237-L246) and [datablock removal](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_main_api.cc#L107-L136) support explicit creation and no-unlink cleanup.

在项目根执行：

    BLENDER_BIN=/usr/bin/blender node --test --test-concurrency=1 test/modules/mat-18/*.test.mjs


Native archive tests compare an independently built source, exact native reopening,
and unchanged source bytes. Runtime tests exercise the actual UI-equivalent active
Material assignment, C-defined user counts, source content, exact name conflicts,
full and implicit-slot cases, 128 slots with one active empty DATA row, both total budget
boundaries, and precise fault preparations (allocate/write/cleanup) including
an injected exception after actually binding the new Material.

# MAT-18 frontend acceptance

Copy both test files to test/modules/mat-18 and run from the project checkout:

```sh
node --test test/modules/mat-18/material-slot-create-bind.test.mjs test/modules/mat-18/material-create-bind-app.test.mjs
```

The suite uses the checkout's actual Vue components and App setup code. It checks exact Unicode name and linear color validation, active empty DATA slot scope (including the 128th slot), older append/bind controls, IME, cancellation, scope ABA, serialized explicit confirmation, receipt/readback checks and focus return. The HTTP/edit test doubles are deliberately deterministic; native Blender, live HTTP and browser acceptance are separate.

# MAT-18 independent native create-and-bind acceptance

`material_slot_create_bind {index,fromCount,name,color:[linear R,G,B]}`
allocates exactly one new opaque native pure-color Material into the current
empty DATA row. It does not add slots or assign any original face. The
original active index, DATA/OBJECT linkage, Material IDs, raw indices
(including the implicit zero state), geometry, Mesh UV corner flags/roles,
generic attribute focus and Blender selection remain unchanged. Only the
faces already referring to that slot show the new color. The new registry
entry has exactly one original Mesh user and a genuine two-node
Principled → Material Output setup, with diffuse and unlinked Base Color
equal in binary32 and alpha set to one.

The archive witness uses independent Blender RNA (`materials.new`, native
standard nodes, and object's `active_material`) without application leaf
helpers. It covers a mixed local slot table with an empty OBJECT row and
nonempty backing, access to no-slot models via MAT-16, slots numbering 128
with a valid empty active row, original empty/point/line meshes and
distinct Unicode normalization forms and a 63-byte name.
Existing local/linked/overridden Material names, malformed names/colors,
stale count/index/revision, nonempty or OBJECT target, shared/hidden/linked
original data, hidden Object references or direct external owners, and bad
original indices reject without modifying history. MAT-08 original face IDs,
MAT-05 original per-face color resolution, source library contents and native
undo/redo bytes are verified.

An actual 4095 Material source can create one ID and reach 4096. A
different eligible empty target at 4096 is blocked, with no new entry; undo
frees the one project budget slot and redo exactly restores the 4096-ID
archive. A test-only hook in an auto-deleted application copy throws **after**
the real Blender setter wrote the Material pointer. In-process cleanup is
asserted before the server can reload its old archive; the independently
checked HTTP failure preserves archive/history/files, and a successful
subsequent edit proves the failed new ID did not linger. There is no hook in
the actual candidate or real repository.


真实 Chrome：原有深黑蓝壳、供体沙黄，活动槽#1为空；创建 #38A9B5（青蓝 · 新建盖板）直接填入而未追加。原生下载重开材质总2→3、各 users1，原两 DATA 位置保持、raw[0,0,0,0,0,1]和8/12/6不变，Principled与diffuse线性Float32相同。
