"""Bind an existing local Material into the active empty DATA slot."""
from array import array
import math

import bpy

MAX_PROJECT_MATERIALS = 4_096
MAX_PROJECT_COLLECTION_ITEMS = 8_192
MAX_LIBRARY_ENTRIES = 128
MAX_MATERIAL_SLOTS = 128
_FIELDS = {"index","fromCount","name"}


def _require(ok,message):
    if not ok:
        raise ValueError(message)


def _exact_text(value,*,allow_empty=False):
    if type(value) is not str or (not value and not allow_empty) or len(value) > 63 or "\x00" in value:
        return False
    try:
        return len(value.encode("utf-8")) <= 63
    except UnicodeEncodeError:
        return False


def _usable_material(m):
    # Mesh Material selector's native poll excludes Grease Pencil material
    # data. A temporary extra user changes Blender's us_plus semantics.
    return (m is not None and m.library is None and m.override_library is None
            and m.is_editable and not m.is_evaluated and not m.is_missing and not m.is_runtime_data
            and not m.is_embedded_data and not m.is_grease_pencil and not m.use_extra_user and _exact_text(m.name))


def _scope(obj,limit):
    if obj is None or obj.type != "MESH" or obj.is_evaluated:
        return "当前没有可绑定已有材质的原始网格对象"
    mesh=obj.data
    if mesh is None or mesh.is_evaluated:
        return "当前没有可绑定已有材质的原始网格对象"
    if obj.mode != "OBJECT" or mesh.is_editmode:
        return "对象或共享网格处于 Blender 原生编辑模式，不能绑定已有材质"
    if (not obj.is_editable or not mesh.is_editable or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or mesh.users != 1 or mesh.shape_keys is not None or len(obj.modifiers)
            or obj.animation_data is not None or mesh.animation_data is not None):
        return "绑定已有材质仅支持单用户、无修改器、动画和形态键的可编辑本地网格"
    if not obj.visible_get() or obj.hide_select or obj not in bpy.context.selectable_objects:
        return "当前网格对象隐藏或不可选，不能绑定已有材质"
    if (max(len(mesh.vertices),len(mesh.edges),len(mesh.polygons)) > limit
            or len(mesh.loops) > 4*limit):
        return "网格超过绑定已有材质的编辑上限"
    for key,dom,length in ((".hide_vert","POINT",len(mesh.vertices)),
                           (".hide_edge","EDGE",len(mesh.edges)),
                           (".hide_poly","FACE",len(mesh.polygons))):
        a=mesh.attributes.get(key)
        if a is not None and (a.domain != dom or a.data_type != "BOOLEAN"
                              or len(a.data) != length or any(x.value for x in a.data)):
            return "原始网格含隐藏元素或隐藏标记异常，不能绑定已有材质"
    if len(bpy.data.materials) > MAX_PROJECT_MATERIALS:
        return "项目材质数量超过 4096 个扫描上限，不能绑定已有材质"
    return None


def _state_block(obj,info):
    if info["block"] is not None:
        return info["block"]
    slots=info["slots"]
    active=info["activeIndex"]
    if type(active) is not int or not 0 <= active < len(slots):
        return "没有有效的原生活动材质槽"
    row=slots[active]
    if row["index"] != active or row["link"] != "DATA":
        return "只能绑定到当前活动的空 DATA 材质槽，不能绑定 OBJECT 槽"
    if row["material"] is not None or row["dataMaterialName"] is not None or obj.data.materials[active] is not None:
        return "活动 DATA 材质槽并非空槽，不允许替换已有材质"
    if any(r["link"] == "OBJECT" and r["material"] is not None for r in slots):
        return "对象已有非空 OBJECT 材质覆盖，不能绑定已有材质"
    if any(m is not None and (m.library is not None or m.override_library is not None)
           for m in obj.data.materials):
        return "原始材质槽已有链接或库覆盖材质，不能绑定已有材质"
    return None


def _face_indices(mesh):
    attr=mesh.attributes.get("material_index")
    if attr is None:
        return None
    _require(attr.domain == "FACE" and attr.data_type == "INT" and len(attr.data) == len(mesh.polygons),
             "原生面材质索引属性无效，不能绑定已有材质")
    raw=array("i",[0])*len(mesh.polygons)
    if raw:
        attr.data.foreach_get("value",raw)
    return raw


def _valid_raw(mesh,count):
    raw=_face_indices(mesh)
    _require(raw is None or all(0 <= x < count for x in raw),
             "原始面含越界或负数材质索引，绑定可能改变隐含材质，未绑定")
    return raw


def _direct_owners(obj,materials):
    count=0
    for prop in bpy.data.bl_rna.properties:
        if prop.type == "COLLECTION":
            count += len(getattr(bpy.data,prop.identifier))
            _require(count <= MAX_PROJECT_COLLECTION_ITEMS,
                     "工程数据项超过 8192 项引用核查上限，未绑定材质")
    _require(not any(obj.user_of_id(m) for m in materials),
             "对象仍直接引用材质，可能有未显示的 OBJECT 覆盖，未绑定材质")
    mesh=obj.data
    refs=bpy.data.user_map(subset={obj,mesh})
    _require(refs.get(mesh) == {obj} and obj in refs
             and all(isinstance(x,(bpy.types.Scene,bpy.types.Collection)) for x in refs[obj]),
             "原始对象或网格被项目其他数据直接引用，未绑定材质")


def material_slot_bind_block(obj,limit,*,material_slot_state,state=None,preview=False,full=False):
    """Describe eligibility; full mode also proves raw indices and native ownership."""
    if preview:
        return "预览帧不可绑定已有材质"
    try:
        reason=_scope(obj,limit)
        if reason is not None:
            return reason
        info=material_slot_state(obj) if state is None else state
        reason=_state_block(obj,info)
        if reason is not None:
            return reason
        if full:
            _valid_raw(obj.data,len(info["slots"]))
            _direct_owners(obj,tuple(bpy.data.materials))
    except ValueError as error:
        return str(error)
    except (AttributeError,TypeError,IndexError,OverflowError,ReferenceError,RuntimeError):
        return "无法核查原生材质槽或项目引用，不能绑定已有材质"
    return None


def _catalog(q,materials):
    result={}
    for m in materials:
        name=m.name
        if q not in name:
            continue
        # All loaded Material IDs participate in exact-name ambiguity,
        # including unselectable linked and library-override IDs.
        result[name]=None if name in result else m
    return result


def bind_material_library_entries(obj,q,limit,*,material_slot_state,preview=False):
    """Bounded MAT-17 read, independent from the MAT-09 append predicate."""
    _require(_exact_text(q,allow_empty=True),"材质库搜索要求不超过 63 UTF-8 字节的原文")
    reason=material_slot_bind_block(obj,limit,material_slot_state=material_slot_state,preview=preview,full=True)
    if reason is not None:
        return {"materials":[],"truncated":False,"block":reason}
    try:
        native_materials=tuple(bpy.data.materials)
        _require(len(native_materials) <= MAX_PROJECT_MATERIALS,"项目材质超过 4096 个扫描上限，未读取材质库")
        names=sorted(n for n,m in _catalog(q,native_materials).items() if _usable_material(m))
    except (ValueError,TypeError,AttributeError,ReferenceError,RuntimeError) as err:
        return {"materials":[],"truncated":False,
                "block":str(err) if type(err) is ValueError else "无法安全读取项目本地材质库"}
    return {"materials":[{"name":n} for n in names[:MAX_LIBRARY_ENTRIES]],
            "truncated":len(names)>MAX_LIBRARY_ENTRIES,"block":None}


def _target_material(name,materials):
    found=[m for m in materials if m.name == name]
    _require(len(found) <= 1,"项目存在同名材质，不能唯一定位，未绑定")
    _require(len(found) == 1 and _usable_material(found[0]),
             "找不到可唯一绑定的现有本地网格材质，未绑定")
    return found[0]


def _mesh_meta(mesh):
    active=mesh.attributes.active
    colors=mesh.color_attributes
    active_color=colors.active_color
    return (tuple((a.name,a.domain,a.data_type) for a in mesh.attributes),
            tuple((u.name,u.active,u.active_render,u.active_clone) for u in mesh.uv_layers),
            None if active is None else active.name,mesh.attributes.active_index,
            None if active_color is None else active_color.name,colors.active_color_index,
            colors.render_color_index,colors.default_color_name)


def _row(m,index):
    color=list(m.diffuse_color)
    if len(color) != 4 or not all(math.isfinite(x) for x in color):
        color=None
    return {"index":index,"link":"DATA","dataMaterialName":m.name,
            "material":{"name":m.name,"diffuseColor":color,"useNodes":bool(m.use_nodes),"origin":"LOCAL"}}


def _set_slot(obj,index,material):
    # Same BKE_MAT_ASSIGN_EXISTING path as Blender's active Material selector,
    # but use the explicit verified RNA row rather than an implicit context.
    obj.material_slots[index].material=material


def bind_material_slot(obj,data,limit,*,material_slot_state):
    """Fill one already-existing empty DATA slot; never append or replace."""
    _require(type(data) is dict and set(data) == _FIELDS and _exact_text(data["name"])
             and type(data["index"]) is int and type(data["fromCount"]) is int
             and 0 <= data["index"] < data["fromCount"] <= MAX_MATERIAL_SLOTS,
             "绑定已有材质参数无效；需要原始槽号、数量与现有精确名称")
    reason=_scope(obj,limit)
    _require(reason is None,reason)
    info=material_slot_state(obj)
    block=_state_block(obj,info)
    _require(block is None,block)
    count=len(info["slots"])
    index,name=data["index"],data["name"]
    _require(data["fromCount"] == count and index == info["activeIndex"] == obj.active_material_index,
             "原始材质槽数量或活动索引已变化，未绑定")
    mesh=obj.data
    _require(obj.material_slots[index].link == "DATA" and mesh.materials[index] is None
             and not obj.material_slots[index].is_property_readonly("material"),
             "当前原生材质槽不是可写的空 DATA 槽，未绑定")
    raw,meta=_valid_raw(mesh,count),_mesh_meta(mesh)
    all_materials=tuple(bpy.data.materials)
    _direct_owners(obj,all_materials)
    material=_target_material(name,all_materials)
    before=tuple(mesh.materials)
    backing=list(before)
    backing[index]=material
    after=tuple(backing)
    rows=list(info["slots"])
    rows[index]=_row(material,index)
    state_after={**info,"slots":rows}
    users={m:m.users for m in all_materials}
    users_after={**users,material:users[material]+1}
    material_identity=(material.name,material.use_fake_user,material.node_tree)

    def untouched_original():
        return (obj.data == mesh and len(obj.material_slots) == len(mesh.materials) == count
                and obj.active_material_index == index and obj.material_slots[index].link == "DATA"
                and _face_indices(mesh) == raw and _mesh_meta(mesh) == meta
                and (material.name,material.use_fake_user,material.node_tree) == material_identity
                and not any(obj.user_of_id(m) for m in all_materials))

    try:
        _set_slot(obj,index,material)
        _require(untouched_original() and tuple(mesh.materials) == after
                 and obj.material_slots[index].material == material
                 and {m:m.users for m in bpy.data.materials} == users_after
                 and material_slot_state(obj) == state_after,
                 "Blender 未只绑定预期的已有材质，未保存")
    except Exception:
        # Restore the exact known empty pointer, not the slot table. This
        # never deletes the Material even when it was previously unused.
        if untouched_original() and tuple(mesh.materials) == after:
            obj.material_slots[index].material=None
        _require(untouched_original() and tuple(mesh.materials) == before
                 and {m:m.users for m in bpy.data.materials} == users
                 and material_slot_state(obj) == info,
                 "已有材质绑定回滚未恢复原始状态，未保存")
        raise
    return {"index":index,"name":name}
