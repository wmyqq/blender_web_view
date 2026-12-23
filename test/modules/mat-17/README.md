# MAT-17: bind an existing Material into the active empty DATA slot

验收基线为 Linux Blender 4.3.2；不代表 Windows 或其它版本兼容。

- `material_slot_bind {index,fromCount,name}` requires the current zero-based active native slot, its expected original count, and the exact existing Material name. The existing slot must be genuinely empty DATA in both its native effective and Mesh backing pointers. Summary `{index,name}` is returned as `materialSlotBind`. This does not append, replace, or change the active slot. An already full 128-slot table can be filled.
- The dedicated `GET /api/material-library-bind` uses the bounded MAT-09 catalog shape `{materials:[{name}],truncated,block}` with a distinct eligibility gate. Query is an exact Unicode substring (up to 63 UTF-8 bytes), name whitespace and case are preserved, and results are capped at 128 rows. Duplicate exact names, including linked or override IDs in the same namespace, are excluded/refused. Existing original local editable Mesh-compatible Materials are eligible: previously unused, fake user, complex shader, and the same Material already used on other objects or slots are allowed. Linked/override, missing/runtime/embedded, Grease Pencil, and temporary extra-user candidates are excluded.
- Blender's Material Properties selector uses `Object.active_material`; the indexed `MaterialSlot.material` RNA follows the same `BKE_MAT_ASSIGN_EXISTING` path. It adds one reference to the same original Material ID without copying, renaming, changing its shader, or altering any face's raw material index. Existing faces already referencing that slot can immediately adopt the new material appearance. It is not face assignment; original slot number, order, active role, geometry, UVs, selection and stored indices stay intact.
- Support is deliberately narrow: original visible/selectable editable local Object and independent single-user original Mesh in native Object Mode, no modifiers, animations, shape keys or hidden geometry. Canonical face indices must be valid for the existing table (invalid raw values could acquire a different fallback). Existing linked or override backing in any Mesh slot is blocked. A separate empty OBJECT row is safe if there is no actual Object Material reference. Every true visible or dormant Object Material pointer and any direct external Object/Mesh owner blocks. Reference checks are bounded to 4096 project Materials and 8192 project data collection items.
- `materialSlotBindBlock` is obtained from `material_slot_bind_block(obj,limit,*,material_slot_state,state=None,preview=False,full=False)`. Use `full=True` for face-index and native owner verification in the snapshot. The dedicated catalog and write always perform the complete check independently. Frame previews are read-only and do not return this catalog.
- Known failures restore only the one just-bound, previously null DATA pointer; the Material ID is never deleted. Unknown state must fail without save and reload the authoritative archive. A Native `use_extra_user` witness had users 1 before and after assignment (extra use can absorb the new counted reference), so the first version excludes it for exact +1 verification. Persistent fake users are not altered.

Release-fixed source: [Blender Material Properties selector](https://github.com/blender/blender/blob/v4.3.2/scripts/startup/bl_ui/properties_material.py#L120-L127), [Object active selector RNA](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_object.cc#L1059-L1069), [indexed native setter and material type poll](https://github.com/blender/blender/blob/v4.3.2/source/blender/makesrna/intern/rna_object.cc#L1278-L1302), [native existing DATA/OBJECT assignment and user counts](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/material.cc#L1015-L1063).

在项目根执行：

    BLENDER_BIN=/usr/bin/blender node --test --test-concurrency=1 test/modules/mat-17/*.test.mjs


Real witnesses cover the native direct UI path and explicit slot parity, an existing 128-slot table, exact-name search and linked-name ambiguity, shared and duplicate DATA use, fake/extra user differences, old linked and override backing, dormant Object refs, rollback with unused Material survival, and native archive reopen with unchanged original source bytes.


# MAT-17 frontend acceptance

Run from the checkout root:

```sh
node --test test/modules/mat-17/material-slot-bind.test.mjs test/modules/mat-17/material-bind-app.test.mjs
```

The tests read the tested checkout's actual Vue application, Material Properties panel, bind dialog and MAT09/MAT17 logic, not a generated comparison. The dialog and panel compile with the project's Vue toolchain. Vue state/handlers run with deterministic HTTP, edit and timer stubs to check exact lookup, independent append/bind routes, mandatory explicit choice and IME handling, the native active empty DATA guard (including all 128 slots), stale or cancelled requests, write serialization, authoritative readback, and focus return. These tests do not replace real Blender/HTTP or browser acceptance.

# MAT-17 independent empty active DATA-slot binding acceptance

`material_slot_bind {index,fromCount,name}` binds an exact, existing, unique
local non-Grease-Pencil Material ID to one existing, active, empty DATA
slot. Neither the raw face indices, slot count, active index, link role
nor any original Material parameters/ID change. The one Material gains
exactly one Mesh user; any other native instance backed by the same Material
is unaffected. Already-full 128 slot tables are supported because the
operation does not append.

The independent native oracle invokes Blender RNA's actual
`obj.material_slots[index].material = material` in Blender 4.3.2, with no
product code. Native archive tests retain geometry, original selection,
every raw index and its attribute schema, UV maps/corner flags/roles,
generic attribute focus, prior Material IDs/users/shader/color data and
Object-native direct references. Actual .blend history traverses every
archived revision byte-for-byte, including MAT-16 first empty slot → MAT-17
binding and MAT-08 original face lookup before/after. MAT-05 colors change
only on original faces referring to the bound slot; no face is reassigned.

The active target slot cannot already be occupied or be OBJECT-linked, even
if its effective Material looks empty. Other direct/latent Object Material
pointers, linked/override original mesh/object/slot tables, shared targets,
invalid original indexes and stale scope reject without changes. Fixture
uses two different Unicode normalization forms and RGBA values, a 63-byte
name, legitimate fake-user source, a real linked exact-name collision, a
real material library override, and a true Grease Pencil Material. Importably
old linked/override rows can be bound in the Blender oracle but are
intentionally excluded by the initial product policy. An RNA extra-user tag
was verified to be transient across file save/reopen; it belongs in a
direct native runtime test instead of an invented imported fixture.

Separate bounded `GET /api/material-library-bind` coverage verifies exact
scope/search, authorization and stale revision, 128-row truncation,
no Material contents exposed, omission of globally ambiguous names and
ineligible Materials, and no modification to archive or history. An occupied
active slot blocks this read context without affecting the distinct MAT-09
append-material catalog.


真实 Chrome：原始壳体深黑蓝、顶部空 DATA；已有供体沙黄。精确目录/取消未写 R0，后续确认 R1 原生仍2 DATA槽、两个材质，沙黄 users 1→2，原始6面索引[0,0,0,0,0,1]与8/12/6不变，顶面颜色采用原有沙黄。
