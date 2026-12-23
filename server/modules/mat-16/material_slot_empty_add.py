"""MAT-16: append one native empty material slot, with Blender's actual link role."""

import bpy

# Worker imports MAT-06 and MAT-10 first, for audited mesh and pointer guards.
import material_slot_create as create_guard
import material_slot_remove as remove_guard

MAX_MESH_ELEMENTS = 30_000
MAX_SLOTS = 128
_FIELDS = {"fromCount","fromIndex"}


def _require(ok,reason):
    if not ok:
        raise ValueError(reason)


def _empty_reason(message):
    if message is None:
        return None
    return (message.replace("新建材质","添加空材质槽")
            .replace("未新建","未添加").replace("未删除","未添加"))


def _scope(obj,limit):
    if type(limit) is not int or limit<1:
        return "添加空材质槽的读取上限无效"
    return _empty_reason(create_guard._scope(obj,min(limit,MAX_MESH_ELEMENTS)))


def _plan(obj,limit,*,material_slot_state,state=None):
    scope=_scope(obj,limit)
    _require(scope is None,scope)
    info=material_slot_state(obj) if state is None else state
    _require(info["block"] is None,info["block"])
    count=len(info["slots"])
    active=info["activeIndex"]
    _require(0<=count<MAX_SLOTS,"原始材质槽已达到 128 个上限")
    _require((active is None and obj.active_material_index==0) if not count else
             (type(active) is int and 0<=active<count and active==obj.active_material_index),
             "原生活动材质槽索引无效，未添加")
    mesh=obj.data
    raw=create_guard._indices(mesh)
    if raw:
        _require(min(raw)>=0 and max(raw)<max(1,count),
                 "原始面含负数或越界材质索引，未添加空槽")
    old=create_guard._bindings(obj)
    _require(len(old)==count and all(row[0]==i and row[1] in {"DATA","OBJECT"}
                                    for i,row in enumerate(old)),
             "原始材质槽索引或链接无效，未添加")
    ids={m for _,_,data,effective in old for m in (data,effective) if m is not None}
    _require(not any(m.library or m.override_library or m.is_evaluated or m.is_runtime_data
                     or not m.is_editable for m in ids),
             "添加空槽仅支持没有链接或库覆盖材质的本地槽表")
    project=remove_guard._project()
    remove_guard._prove_no_hidden_object_refs(obj,old,project)
    return info,old,raw,project


def material_slot_empty_add_block(obj,limit,*,material_slot_state,state=None,preview=False):
    """Complete preflight for the browser (including direct Object references)."""
    if preview:
        return "预览帧不可添加空材质槽"
    try:
        _plan(obj,limit,material_slot_state=material_slot_state,state=state)
        return None
    except ValueError as e:
        return _empty_reason(str(e))
    except (AttributeError,IndexError,OverflowError,TypeError,ReferenceError,RuntimeError):
        return "无法安全核对空材质槽添加条件，未添加"


def _check(data):
    _require(type(data) is dict and set(data)==_FIELDS,
             "添加空材质槽需要原生槽数和活动索引")
    count,active=data["fromCount"],data["fromIndex"]
    _require(type(count) is int and 0<=count<MAX_SLOTS
             and ((count==0 and active is None) or (count>0 and type(active) is int and 0<=active<count)),
             "添加空材质槽需要有效的原生槽数和活动索引")


def _add_native(obj):
    with bpy.context.temp_override(object=obj,active_object=obj):
        return (bpy.ops.object.material_slot_add.poll()
                and bpy.ops.object.material_slot_add()=={"FINISHED"})


def add_empty_material_slot(obj,data,limit,*,material_slot_state):
    """Use Blender native +; never allocate or reassign a Material/fill a slot."""
    _check(data)
    try:
        info,old,raw,project=_plan(obj,limit,material_slot_state=material_slot_state)
    except ValueError as error:
        raise ValueError(_empty_reason(str(error))) from error
    count=len(old)
    active=info["activeIndex"]
    _require(data["fromCount"]==count and data["fromIndex"]==active,
             "原始材质槽数量或活动索引已变化，未添加")
    mesh=obj.data
    meta=create_guard._mesh_meta(mesh)
    shape=(len(mesh.vertices),len(mesh.edges),len(mesh.polygons),len(mesh.loops))
    users={m:m.users for m in project}
    selected,global_active=obj.select_get(),bpy.context.view_layer.objects.active
    pref=bpy.context.preferences.edit.material_link
    _require(_add_native(obj),"Blender 未完成添加空材质槽，未保存")
    after=create_guard._bindings(obj)
    _require(len(after)==count+1 and after[:-1]==old,
             "Blender 未仅追加一个空材质槽，未保存")
    ordinal,role,underlying,effective=after[-1]
    _require(ordinal==count and role in {"DATA","OBJECT"}
             and underlying is None and effective is None
             and (not count or role==old[active][1]),
             "Blender 新增槽没有保持真实空材质或原生链接规则，未保存")
    expected={"index":count,"link":role,"dataMaterialName":None,"material":None}
    _require(obj.data==mesh and _unchanged_project(users)
             and create_guard._unchanged_mesh(mesh,raw,meta)
             and (len(mesh.vertices),len(mesh.edges),len(mesh.polygons),len(mesh.loops))==shape
             and material_slot_state(obj)=={**info,"slots":[*info["slots"],expected],"activeIndex":count}
             and obj.active_material_index==count and obj.select_get()==selected
             and bpy.context.view_layer.objects.active==global_active
             and bpy.context.preferences.edit.material_link==pref,
             "Blender 添加空槽改变了原始材质、几何、选择或偏好，未保存")
    # New DATA row could conceivably conceal a non-null stale Object pointer;
    # prove exact direct Object references again, not just effective null.
    try:
        remove_guard._prove_no_hidden_object_refs(obj,after,project)
    except ValueError:
        raise ValueError("Blender 新增槽产生无法核对的对象材质引用，未保存")
    # No compensating mutations: the existing worker reloads its authoritative
    # old archive on a raised post-condition and does not commit the result.
    return {"index":count,"count":count+1,"link":role}


def _unchanged_project(users):
    return set(bpy.data.materials)==set(users) and all(m.users==n for m,n in users.items())
