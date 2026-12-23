"""MAT-10: Blender native removal of a provably unused exact active slot."""

from array import array
from collections import Counter

import bpy

# Worker must load MAT-06 first. Reuse its audited source cage, identity,
# generic attribute focus, native material_index layer, and slot bindings.
import material_slot_create as create_guard

MAX_MESH_ELEMENTS = 30_000
MAX_PROJECT_MATERIALS = 4096
MAX_SLOTS = 128
_FIELDS = {"index","fromCount"}


def _require(ok,message):
    if not ok:
        raise ValueError(message)


def _remove_text(reason):
    if reason is None:
        return None
    return reason.replace("新建材质","删除活动材质槽").replace("未新建","未删除")


def _scope(obj,limit):
    if type(limit) is not int or limit<1:
        return "删除活动材质槽的网格读取上限无效"
    return _remove_text(create_guard._scope(obj,min(limit,MAX_MESH_ELEMENTS)))


def _eligible_slots(obj, info):
    if info["block"] is not None:
        return info["block"]
    count=len(info["slots"])
    index=info["activeIndex"]
    if count==0:
        return "对象没有已有的材质槽"
    if (count>MAX_SLOTS or type(index) is not int or not 0<=index<count
        or obj.active_material_index!=index):
        return "原生活动材质槽索引或数量无效，未删除"
    return None


def _raw_plan(mesh, index, count, make_mapping):
    raw=create_guard._indices(mesh)
    if raw is None:
        _require(index!=0 or not len(mesh.polygons),
                 "当前槽仍被原始面引用，未删除")
        return raw,None,0
    _require(not raw or (min(raw)>=0 and max(raw)<count),
             "原始面含负数或越界材质索引，未删除")
    _require(index not in raw,"当前槽仍被原始面引用，未删除")
    if not make_mapping:
        return raw,None,0
    return raw,array("i",(v-1 if v>index else v for v in raw)),sum(v>index for v in raw)


def _target_binding(obj,index,count):
    slots,materials=obj.material_slots,obj.data.materials
    _require(len(slots)==len(materials)==count, "对象与网格材质槽数量变化，未删除")
    slot=slots[index]
    link=slot.link
    _require(slot.slot_index==index and link in {"DATA","OBJECT"},
             "原始材质槽信息发生变化，未删除")
    data=materials[index]
    return (index,link,data,data if link=="DATA" else slot.material)


def _expected_drops(binding):
    _,link,data,material=binding
    expected=Counter()
    if data is not None:
        expected[data]+=1
    if link=="OBJECT" and material is not None:
        expected[material]+=1
    for m,delta in expected.items():
        _require(not (m.library or m.override_library or m.is_evaluated or m.is_runtime_data),
                 "仅支持删除不涉及链接或覆盖材质的活动槽")
        _require(m.users>delta,"删除将让原材质失去最后一个使用者，未删除")
    return expected


def _prove_no_hidden_object_refs(obj,bindings,project):
    # MaterialSlot.material reads effective DATA when linked to DATA; a
    # previous OBJECT pointer can survive invisibly. Blender slot_remove frees
    # that raw pointer irrespective of matbits. Compare all direct reference
    # counts with exactly the visible OBJECT pointer references BEFORE write.
    declared=Counter(m for _,link,_,m in bindings if link=="OBJECT" and m is not None)
    _require(all(obj.user_of_id(m)==declared.get(m,0) for m in project),
             "检测到无法核对的对象材质引用（可能是旧覆盖），未删除")


def _project():
    _require(len(bpy.data.materials)<=MAX_PROJECT_MATERIALS,
             "项目材质超过 4096 个核对上限，未删除")
    return tuple(bpy.data.materials)


def _common_plan(obj,limit,material_slot_state,state=None,make_mapping=False,full=False):
    scope=_scope(obj,limit)
    _require(scope is None,scope)
    info=material_slot_state(obj) if state is None else state
    block=_eligible_slots(obj,info)
    _require(block is None,block)
    count=len(info["slots"])
    index=info["activeIndex"]
    raw,after_raw,remapped=_raw_plan(obj.data,index,count,make_mapping)
    _require(len(bpy.data.materials)<=MAX_PROJECT_MATERIALS,
             "项目材质超过 4096 个核对上限，未删除")
    if full:
        bindings=create_guard._bindings(obj)
        _require(len(bindings)==count
                 and all(row[0]==i and row[1] in {"DATA","OBJECT"} for i,row in enumerate(bindings)),
                 "原始材质槽信息发生变化，未删除")
        selected_binding=bindings[index]
    else:
        bindings=None
        selected_binding=_target_binding(obj,index,count)
    drops=_expected_drops(selected_binding)
    return info,bindings,raw,after_raw,remapped,drops


def material_slot_remove_block(obj,limit,*,material_slot_state,state=None,preview=False,full=True):
    """Authoritative snapshot block by default; full=False is only a cheap hint."""
    if preview:
        return "预览帧不可删除活动材质槽"
    try:
        _,bindings,*_=_common_plan(obj,limit,material_slot_state,state,full=full)
        if full:
            _prove_no_hidden_object_refs(obj,bindings,_project())
        return None
    except ValueError as error:
        return _remove_text(str(error))
    except (AttributeError,IndexError,OverflowError,TypeError,ReferenceError,RuntimeError):
        return "无法安全读取当前活动材质槽，未删除"


def _remove_native(obj):
    with bpy.context.temp_override(object=obj,active_object=obj):
        return (bpy.ops.object.material_slot_remove.poll()
                and bpy.ops.object.material_slot_remove()=={"FINISHED"})


def remove_material_slot(obj,data,limit,*,material_slot_state):
    """Remove exact active unused slot; on failed native postcondition do not save."""
    _require(type(data) is dict and set(data)==_FIELDS and type(data["index"]) is int
             and type(data["fromCount"]) is int and 1<=data["fromCount"]<=MAX_SLOTS
             and 0<=data["index"]<data["fromCount"],
             "删除活动材质槽要求有效的原生槽数和零基索引")
    info,old,_,after_raw,remapped,drops = _common_plan(obj,limit,material_slot_state,make_mapping=True,full=True)
    count=len(old)
    index=info["activeIndex"]
    _require(data["fromCount"]==count and data["index"]==index,
             "原生活动材质槽或数量已变化，未删除")
    project=_project()
    _prove_no_hidden_object_refs(obj,old,project)
    old_users={m:m.users for m in project}
    old_ids=set(project)
    expect_users={m:n-drops.get(m,0) for m,n in old_users.items()}
    expect_bindings=tuple((i,*row[1:]) for i,row in enumerate(old[:index]+old[index+1:]))
    expect_slots=[{**row,"index":i} for i,row in enumerate(info["slots"][:index]+info["slots"][index+1:])]
    remain=count-1
    active=min(index,remain-1) if remain else None
    mesh=obj.data
    meta=create_guard._mesh_meta(mesh)
    shape=(len(mesh.vertices),len(mesh.edges),len(mesh.polygons),len(mesh.loops))
    selected,obj_active=obj.select_get(),bpy.context.view_layer.objects.active
    _require(_remove_native(obj),"Blender 未完成删除活动材质槽，未保存")
    # Do not attempt a reconstructive rollback or manually remap anything.
    # Existing worker transaction reloads its authoritative prior .blend on
    # failure. The invalid state will never be saved as a new revision.
    _require(obj.data==mesh and set(bpy.data.materials)==old_ids
             and all(m.users==expect_users[m] for m in project)
             and create_guard._bindings(obj)==expect_bindings
             and create_guard._mesh_meta(mesh)==meta
             and create_guard._indices(mesh)==after_raw
             and (len(mesh.vertices),len(mesh.edges),len(mesh.polygons),len(mesh.loops))==shape
             and obj.active_material_index==(0 if active is None else active)
             and material_slot_state(obj)=={**info,"activeIndex":active,"slots":expect_slots}
             and obj.select_get()==selected and bpy.context.view_layer.objects.active==obj_active,
             "Blender 删除结果未保持原始面绑定、材质引用或属性，未保存")
    return {"index":index,"remainingCount":remain,"activeIndex":active,"remappedFaces":remapped}
