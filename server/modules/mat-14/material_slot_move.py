"""MAT-14: Blender native adjacent move, preserving original slot assignments."""

from array import array
import bpy

# The worker must import the audited MAT-03/06/10 leaves first.
import material_slot_assign as assign_guard
import material_slot_create as create_guard
import material_slot_remove as remove_guard

LIMIT=30_000
MAX_SLOTS=128
_FIELDS={"index","fromCount","direction"}
_DIRECTIONS={"UP":-1,"DOWN":1}
_INDEX_FIELD=("material_index","FACE","INT")


def _require(ok,reason):
    if not ok:
        raise ValueError(reason)


def _move_reason(reason):
    if reason is None:
        return None
    return reason.replace("新建材质","移动材质槽").replace("未新建","未移动").replace("未删除","未移动")


def _scope(obj,limit):
    if type(limit) is not int or limit<1:
        return "移动材质槽的网格读取上限无效"
    return _move_reason(create_guard._scope(obj,min(limit,LIMIT)))


def _plan(obj, limit, *, material_slot_state, state=None):
    scope=_scope(obj,limit)
    _require(scope is None,scope)
    info=material_slot_state(obj) if state is None else state
    _require(info["block"] is None,info["block"])
    count=len(info["slots"])
    index=info["activeIndex"]
    _require(2<=count<=MAX_SLOTS,"原始网格没有足够的已有材质槽可以重排")
    _require(type(index) is int and 0<=index<count and index==obj.active_material_index,
             "原生活动材质槽索引无效，未移动")
    raw=create_guard._indices(obj.data)
    # In Blender's native C remap, n lower than range is used as remap[n].
    # Never call the operator for negative/out-of-range archived raw values.
    _require(raw is None or not raw or (min(raw)>=0 and max(raw)<count),
             "原始面含负数或越界材质槽索引，未移动")
    bindings=create_guard._bindings(obj)
    _require(len(bindings)==count and all(row[0]==i and row[1] in {"DATA","OBJECT"}
                                          for i,row in enumerate(bindings)),
             "原始材质槽索引或链接数据不一致，未移动")
    known={m for _,_,data,effective in bindings for m in (data,effective) if m is not None}
    _require(not any(m.library or m.override_library or m.is_evaluated or m.is_runtime_data
                     or not m.is_editable for m in known),
             "重排仅支持没有链接或库覆盖材质的本地槽表")
    project=remove_guard._project()
    # Also prove the original DATA rows do not contain unreported pointers to
    # old OBJECT materials. Reject before any change, not by speculative repair.
    remove_guard._prove_no_hidden_object_refs(obj,bindings,project)
    return info,bindings,index,count,raw,project


def material_slot_move_block(obj,limit,*,material_slot_state,state=None,preview=False):
    """Direction-independent, authoritative native snapshot availability."""
    if preview:
        return "预览帧不可重排原生材质槽"
    try:
        _plan(obj,limit,material_slot_state=material_slot_state,state=state)
        return None
    except ValueError as e:
        return _move_reason(str(e))
    except (AttributeError,IndexError,OverflowError,TypeError,ReferenceError,RuntimeError):
        return "无法安全核对原生材质槽，未移动"


def _check(data):
    _require(type(data) is dict and set(data)==_FIELDS and type(data["index"]) is int
             and type(data["fromCount"]) is int and 2<=data["fromCount"]<=MAX_SLOTS
             and 0<=data["index"]<data["fromCount"] and type(data["direction"]) is str
             and data["direction"] in _DIRECTIONS,
             "重排材质槽要求原生活动槽号、原槽数以及 UP 或 DOWN")


def _permute(values,i,j):
    after=list(values)
    after[i],after[j]=after[j],after[i]
    return after


def _expected_raw(raw,face_count,old_index,new_index):
    if raw is None:
        remap0=new_index if old_index==0 else old_index if new_index==0 else 0
        return array("i",[remap0])*face_count, face_count if remap0 else 0
    shifted=array("i",(new_index if v==old_index else old_index if v==new_index else v for v in raw))
    return shifted,raw.count(old_index)+raw.count(new_index)


def _move_native(obj,direction):
    with bpy.context.temp_override(object=obj,active_object=obj):
        return (bpy.ops.object.material_slot_move.poll()
                and bpy.ops.object.material_slot_move(direction=direction)=={"FINISHED"})


def move_material_slot(obj,data,limit,*,material_slot_state):
    """Move just the exact active slot, preserving every face's old slot identity."""
    _check(data)
    try:
        info,old,index,count,raw,project=_plan(obj,limit,material_slot_state=material_slot_state)
    except ValueError as e:
        raise ValueError(_move_reason(str(e))) from e
    _require(data["fromCount"]==count and data["index"]==index,
             "原生活动材质槽或数量已变化，未移动")
    direction=data["direction"]
    target=index+_DIRECTIONS[direction]
    _require(0<=target<count,"活动材质槽已到对应边界，未移动")
    mesh=obj.data
    n_faces=len(mesh.polygons)
    expect_raw,remapped=_expected_raw(raw,n_faces,index,target)
    expect_bindings=tuple((i,*r[1:]) for i,r in enumerate(_permute(old,index,target)))
    expect_slots=[{**r,"index":i} for i,r in enumerate(_permute(info["slots"],index,target))]
    attr_schema, uv_roles, focus=create_guard._mesh_meta(mesh)
    face_related_shape=(len(mesh.vertices),len(mesh.edges),n_faces,len(mesh.loops))
    users={m:m.users for m in project}
    selected,global_active=obj.select_get(),bpy.context.view_layer.objects.active
    _require(_move_native(obj,direction),"Blender 未完成移动活动材质槽，未保存")
    act_schema, act_uv_roles, act_focus=create_guard._mesh_meta(mesh)
    if raw is None:
        # Native material_slot_move legitimately materializes FACE/INT even
        # if the implicit slot 0 did not move or if there are zero faces.
        valid_schema=(act_schema.count(_INDEX_FIELD)==1
                      and tuple(row for row in act_schema if row[0]!="material_index")==attr_schema)
    else:
        valid_schema=act_schema==attr_schema
    _require(obj.data==mesh and valid_schema and act_uv_roles==uv_roles
             and act_focus[2:]==focus[2:]
             and create_guard._indices(mesh)==expect_raw and create_guard._bindings(obj)==expect_bindings
             and material_slot_state(obj)=={**info,"slots":expect_slots,"activeIndex":target}
             and obj.active_material_index==target
             and (len(mesh.vertices),len(mesh.edges),len(mesh.polygons),len(mesh.loops))==face_related_shape
             and set(bpy.data.materials)==set(users) and all(m.users==before for m,before in users.items())
             and obj.select_get()==selected and bpy.context.view_layer.objects.active==global_active,
             "原生重排未保持原面绑定、几何属性或全部材质引用，未保存")
    if raw is None:
        # Original generic focus is logical attr identity, not list position.
        # Reuse the MAT-03 verified exact-name (or None) restoration only
        # following a verified native new attribute; no other repairs.
        assign_guard._restore_focus(mesh,focus[0])
        new_focus=create_guard._mesh_focus(mesh)
        _require(new_focus[0]==focus[0] and new_focus[2:]==focus[2:]
                 and (focus[0] is not None or new_focus[1]==focus[1])
                 and create_guard._mesh_meta(mesh)[:2]==(act_schema,act_uv_roles),
                 "无法保留原生活动属性或颜色焦点，未保存")
    else:
        _require(act_focus==focus,"无法保持原生活动属性焦点，未保存")
    # Any failure above is caught by the worker's authoritative transaction
    # reload before save; there is intentionally no guessed compensating write.
    return {"index":index,"fromCount":count,"direction":direction,
            "activeIndex":target,"remappedFaces":remapped}
