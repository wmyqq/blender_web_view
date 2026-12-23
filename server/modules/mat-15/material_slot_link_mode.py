"""Draft: toggle native DATA/OBJECT slot mode only when all Object material pointers are null."""
from array import array
import math

import bpy

MAX_PROJECT_MATERIALS = 4_096
MAX_PROJECT_COLLECTION_ITEMS = 8_192
_LINKS = ("DATA","OBJECT")
_FIELDS = {"index","fromLink","link"}


def _require(ok,message):
    if not ok:
        raise ValueError(message)


def _scope(obj,limit):
    if obj is None or obj.type != "MESH" or obj.is_evaluated:
        return "当前没有可切换链接模式的原始网格对象"
    mesh=obj.data
    if mesh is None or mesh.is_evaluated:
        return "当前没有可切换链接模式的原始网格对象"
    if obj.mode != "OBJECT" or mesh.is_editmode:
        return "对象或共享网格处于 Blender 原生编辑模式，不能切换材质链接"
    if (not obj.is_editable or not mesh.is_editable
            or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or mesh.users != 1 or mesh.shape_keys is not None
            or obj.animation_data is not None or mesh.animation_data is not None
            or len(obj.modifiers)):
        return "切换材质链接仅支持单用户、无修改器、动画和形态键的可编辑本地网格"
    if not obj.visible_get() or obj.hide_select or obj not in bpy.context.selectable_objects:
        return "当前网格对象隐藏或不可选，不能切换材质链接"
    if (max(len(mesh.vertices),len(mesh.edges),len(mesh.polygons)) > limit
            or len(mesh.loops) > 4*limit):
        return "网格超过切换材质链接的编辑上限"
    for key,dom,length in ((".hide_vert","POINT",len(mesh.vertices)),
                           (".hide_edge","EDGE",len(mesh.edges)),
                           (".hide_poly","FACE",len(mesh.polygons))):
        attr=mesh.attributes.get(key)
        if attr is not None and (attr.domain != dom or attr.data_type != "BOOLEAN"
                                 or len(attr.data) != length or any(v.value for v in attr.data)):
            return "原始网格含隐藏元素或隐藏标记异常，不能切换材质链接"
    if len(bpy.data.materials) > MAX_PROJECT_MATERIALS:
        return "项目材质数量超过 4096 个引用核查上限，未切换"
    return None


def _state_block(info):
    if info["block"] is not None:
        return info["block"]
    slots=info["slots"]
    active=info["activeIndex"]
    if type(active) is not int or not 0 <= active < len(slots):
        return "没有有效的原生活动材质槽"
    if slots[active]["index"] != active or slots[active]["link"] not in _LINKS:
        return "原生活动材质槽链接数据异常，未切换"
    if any(row["link"] == "OBJECT" and row["material"] is not None for row in slots):
        return "对象已有非空 OBJECT 材质覆盖，不能切换链接模式"
    return None


def material_slot_link_mode_block(obj,limit,*,material_slot_state,state=None,full=False):
    """Snapshot eligibility; full mode checks dormant pointers, external owners and raw ids."""
    try:
        reason=_scope(obj,limit)
        if reason is not None:
            return reason
        info=material_slot_state(obj) if state is None else state
        reason=_state_block(info)
        if reason is not None:
            return reason
        if full:
            mesh=obj.data
            _valid_face_indices(mesh,len(info["slots"]))
            _direct_owners(obj,mesh,tuple(bpy.data.materials))
    except ValueError as error:
        return str(error)
    except (AttributeError, TypeError, IndexError, OverflowError, ReferenceError, RuntimeError):
        return "无法核查原生材质引用或面索引，不能切换链接模式"
    return None


def _project_budget():
    # user_map(subset=...) still visits project IDs. Count collection lengths
    # first, without reading names, shaders or other ID properties. Duplicate
    # RNA collection aliases, if any, are conservatively counted twice.
    count=0
    for prop in bpy.data.bl_rna.properties:
        if prop.type == "COLLECTION":
            count += len(getattr(bpy.data,prop.identifier))
            _require(count <= MAX_PROJECT_COLLECTION_ITEMS,
                     "工程数据项超过 8192 项引用核查上限，未切换材质链接")


def _direct_owners(obj,mesh,materials):
    _project_budget()
    # Unlike slot.material in DATA mode, this also reports Object.mat's
    # dormant pointers. Mesh DATA pointers aren't recursive Object owners.
    _require(not any(obj.user_of_id(m) for m in materials),
             "对象仍直接引用材质，可能有未显示的 OBJECT 覆盖，不能切换链接模式")
    refs=bpy.data.user_map(subset={obj,mesh})
    _require(refs.get(mesh) == {obj} and obj in refs
             and all(isinstance(o,(bpy.types.Scene,bpy.types.Collection)) for o in refs[obj]),
             "原始对象或网格被项目其他数据直接引用，未切换材质链接")


def _face_indices(mesh):
    attr=mesh.attributes.get("material_index")
    if attr is None:
        return None
    _require(attr.domain == "FACE" and attr.data_type == "INT" and len(attr.data) == len(mesh.polygons),
             "原生面材质索引属性无效，不能切换链接")
    raw=array("i",[0])*len(mesh.polygons)
    if raw:
        attr.data.foreach_get("value",raw)
    return raw


def _valid_face_indices(mesh,count):
    raw=_face_indices(mesh)
    _require(raw is None or all(0 <= x < count for x in raw),
             "原始面含越界或负数材质索引，不能切换链接")
    return raw


def _mesh_meta(mesh):
    active=mesh.attributes.active
    colors=mesh.color_attributes
    active_color=colors.active_color
    return (tuple((a.name,a.domain,a.data_type) for a in mesh.attributes),
            tuple((u.name,bool(u.active),bool(u.active_render),bool(u.active_clone)) for u in mesh.uv_layers),
            None if active is None else active.name,mesh.attributes.active_index,
            None if active_color is None else active_color.name,colors.active_color_index,
            colors.render_color_index,colors.default_color_name)


def _describe_backing(m):
    if m is None:
        return None
    rgba=[float(c) for c in m.diffuse_color]
    if len(rgba) != 4 or not all(math.isfinite(c) for c in rgba):
        rgba=None
    return {"name":m.name,"diffuseColor":rgba,"useNodes":bool(m.use_nodes),
            "origin":"OVERRIDE" if m.override_library is not None else "LINKED" if m.library is not None else "LOCAL"}


def _set_link(obj,index,mode):
    # Exactly the Blender Properties UI's RNA property; do not assign any
    # material, do not copy the DATA pointer and do not clear a hidden one.
    obj.material_slots[index].link=mode


def set_material_slot_link_mode(obj,data,limit,*,material_slot_state):
    """Write one native linkage bit, preserving every DATA and Object material pointer."""
    _require(isinstance(data,dict) and set(data) == _FIELDS and type(data["index"]) is int
             and data["fromLink"] in _LINKS and data["link"] in _LINKS,
             "材质链接参数无效，仅支持 DATA 或 OBJECT")
    reason=_scope(obj,limit)
    _require(reason is None,reason)
    info=material_slot_state(obj)
    block=_state_block(info)
    _require(block is None,block)
    i,old,new=data["index"],data["fromLink"],data["link"]
    _require(i == info["activeIndex"] == obj.active_material_index
             and old == info["slots"][i]["link"] == obj.material_slots[i].link,
             "原生活动材质槽或链接模式已变化，未切换")
    _require(new != old,"材质槽已经是这个链接模式，未切换")
    _require(not obj.material_slots[i].is_property_readonly("link"), "原生材质槽链接不可写")
    mesh=obj.data
    backing=tuple(mesh.materials)
    count=len(backing)
    raw,meta=_valid_face_indices(mesh,count),_mesh_meta(mesh)
    users={m:m.users for m in bpy.data.materials}
    _direct_owners(obj,mesh,users)
    rows=list(info["slots"])
    rows[i]={**rows[i],"link":new,"material":None if new == "OBJECT" else _describe_backing(backing[i])}
    expected={**info,"slots":rows}

    def still_same_original():
        return (obj.data == mesh and len(obj.material_slots) == len(mesh.materials) == count
                and tuple(mesh.materials) == backing and _face_indices(mesh) == raw
                and _mesh_meta(mesh) == meta and {m:m.users for m in bpy.data.materials} == users
                and not any(obj.user_of_id(m) for m in users))

    try:
        _set_link(obj,i,new)
        _require(still_same_original() and obj.material_slots[i].link == new
                 and obj.material_slots[i].material == (None if new == "OBJECT" else backing[i])
                 and material_slot_state(obj) == expected,
                 "Blender 未只切换预期的原生材质链接位，未保存")
    except Exception:
        # Only revert the verified one bit. Never try to repair pointers or
        # rebind any material after an unknown result; the worker reloads.
        if still_same_original() and obj.material_slots[i].link != old:
            obj.material_slots[i].link=old
        _require(still_same_original() and material_slot_state(obj) == info,
                 "材质链接回滚未恢复原始状态，未保存")
        raise
    return {"index":i,"fromLink":old,"link":new}
