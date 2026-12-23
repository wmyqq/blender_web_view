"""MAT-18: allocate one native pure-color Material into the active empty DATA slot."""

import bpy

# Like MAT-09, reuse audited primitives rather than replaying Blender's
# context-sensitive UI operator. Load MAT-06 and MAT-17 before this module.
import material_slot_create as create_guard
import material_slot_bind as bind_guard

_FIELDS = {"index", "fromCount", "name", "color"}
_UNVERIFIED = object()


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _create_reason(reason):
    if reason is None:
        return None
    return (reason.replace("绑定已有材质", "在空槽新建材质")
            .replace("不能绑定材质", "不能在空槽新建材质")
            .replace("未绑定材质", "未新建材质")
            .replace("未绑定", "未新建"))


def _reserve_id():
    # Leave the project within MAT-17's scan limits after allocating one ID.
    # The embedded Material node tree does not add a BlendData collection item.
    _require(len(bpy.data.materials) < bind_guard.MAX_PROJECT_MATERIALS,
             "项目材质已达 4096 个核查上限，不能再新建材质")
    count=0
    for prop in bpy.data.bl_rna.properties:
        if prop.type == "COLLECTION":
            count += len(getattr(bpy.data,prop.identifier))
            _require(count < bind_guard.MAX_PROJECT_COLLECTION_ITEMS,
                     "项目数据项已达 8192 个核查上限，不能再新建材质")


def _preflight(obj, limit, *, material_slot_state, state=None):
    scope=bind_guard._scope(obj,limit)
    _require(scope is None,_create_reason(scope))
    info=material_slot_state(obj) if state is None else state
    scope=bind_guard._state_block(obj,info)
    _require(scope is None,_create_reason(scope))
    index=info["activeIndex"]
    _require(index == obj.active_material_index
             and obj.material_slots[index].link == "DATA"
             and not obj.material_slots[index].is_property_readonly("material"),
             "当前原生材质槽不是可写的活动空 DATA 槽，未新建")
    return info


def material_slot_create_bind_block(obj, limit, *, material_slot_state, state=None, preview=False, full=False,
                                    verified_bind_block=_UNVERIFIED):
    """Read-only eligibility: optionally reuse MAT-17's same-snapshot full proof.

    A supplied None means that the server itself has just completed a full
    MAT-17 preflight for this exact obj/state with no intervening mutation.
    It is never accepted by the command or populated from caller payload.
    """
    if preview:
        return "预览帧不可在空槽新建材质"
    if full and verified_bind_block is not _UNVERIFIED and verified_bind_block is not None:
        return _create_reason(verified_bind_block)
    try:
        info=_preflight(obj,limit,material_slot_state=material_slot_state,state=state)
        if full:
            _reserve_id()
            if verified_bind_block is _UNVERIFIED:
                bind_guard._valid_raw(obj.data,len(info["slots"]))
                bind_guard._direct_owners(obj,tuple(bpy.data.materials))
    except ValueError as error:
        return _create_reason(str(error))
    except (AttributeError,IndexError,OverflowError,TypeError,ReferenceError,RuntimeError):
        return "无法核查原生材质槽或项目引用，不能在空槽新建材质"
    return None


def _registry():
    return {m:m.users for m in bpy.data.materials}


def _new_id(material, original):
    return (material is not None and material not in original
            and material in bpy.data.materials.values()
            and bind_guard._usable_material(material) and not material.use_fake_user)


def _allocate(name):
    return create_guard._allocate_material(name)


def _configure(material,color):
    create_guard._configure_material(material,color)


def _set_slot(obj,index,material):
    bind_guard._set_slot(obj,index,material)


def create_bind_material_slot(obj, data, limit, *, material_slot_state):
    """Fill one already-existing empty DATA row, allocating only one newly named Material."""
    _require(type(data) is dict and set(data) == _FIELDS
             and type(data["index"]) is int and type(data["fromCount"]) is int
             and 0 <= data["index"] < data["fromCount"] <= bind_guard.MAX_MATERIAL_SLOTS,
             "空槽新建材质参数无效；需要原始槽号、数量、名称与颜色")
    name=data["name"]
    _require(create_guard._valid_name(name),
             "材质名称不合法（1 至 63 UTF-8 字节，不可含首尾空白或控制字符）")
    color=create_guard._rgb(data["color"])
    state=_preflight(obj,limit,material_slot_state=material_slot_state)
    index,count=state["activeIndex"],len(state["slots"])
    _require((index,count) == (data["index"],data["fromCount"]),
             "原始材质槽数量或活动索引已变化，未新建")
    mesh=obj.data
    try:
        _reserve_id()
        raw=bind_guard._valid_raw(mesh,count)
        original=_registry()
        bind_guard._direct_owners(obj,tuple(original))
    except ValueError as error:
        raise ValueError(_create_reason(str(error))) from error
    _require(not any(m.name == name for m in original),"项目中已存在同名材质，未新建")

    slots=create_guard._bindings(obj)
    meta=bind_guard._mesh_meta(mesh)
    material=None

    def mesh_matches(expected_slots):
        return (obj.data == mesh and obj.active_material_index == index
                and create_guard._bindings(obj) == expected_slots
                and bind_guard._face_indices(mesh) == raw and bind_guard._mesh_meta(mesh) == meta)

    def bound_slots(m):
        rows=list(slots)
        rows[index]=(index,"DATA",m,m)
        return tuple(rows)

    def configured(m):
        base,alpha=create_guard._shader(m)
        tree=m.node_tree
        return (_new_id(m,original) and m.name == name and tree.is_embedded_data
                and len(tree.nodes) == 2 and len(tree.links) == 1
                and tuple(m.diffuse_color) == tuple(base.default_value) == color
                and alpha.default_value == 1.0)

    try:
        material=_allocate(name)
        _require(_new_id(material,original) and material.name == name
                 and _registry() == {**original,material:0},
                 "Blender 未新建指定精确名称的本地材质，未保存")
        _configure(material,color)
        _require(configured(material)
                 and not bpy.data.user_map(subset={material}).get(material)
                 and mesh_matches(slots) and material_slot_state(obj) == state,
                 "Blender 未生成预期的默认纯色材质，未保存")
        _set_slot(obj,index,material)
        new_rows=list(state["slots"])
        new_rows[index]=bind_guard._row(material,index)
        _require(configured(material) and mesh_matches(bound_slots(material))
                 and _registry() == {**original,material:1}
                 and bpy.data.user_map(subset={material}).get(material) == {mesh}
                 and material_slot_state(obj) == {**state,"slots":new_rows},
                 "Blender 未只在活动空 DATA 槽绑定新材质，未保存")
    except Exception:
        # If RNA threw before returning, only adopt the uniquely identifiable
        # exact-name ID that appeared in this operation. Never delete a preexisting ID.
        if material is None:
            fresh=set(bpy.data.materials)-original.keys()
            if len(fresh) == 1:
                possible=fresh.pop()
                if possible.name == name:
                    material=possible
        if _new_id(material,original):
            if (mesh_matches(bound_slots(material)) and _registry() == {**original,material:1}
                    and bpy.data.user_map(subset={material}).get(material) == {mesh}):
                # Only unlink the exact pointer just written into the known empty row.
                obj.material_slots[index].material=None
            _require(mesh_matches(slots) and material_slot_state(obj) == state
                     and _registry() == {**original,material:0}
                     and not bpy.data.user_map(subset={material}).get(material),
                     "无法确认新材质为可安全清理的无引用 ID；未保存，请恢复原存档")
            bpy.data.materials.remove(material,do_unlink=False)
        _require(mesh_matches(slots) and material_slot_state(obj) == state and _registry() == original,
                 "空槽新建材质回滚无法恢复原状态；未保存，请恢复原存档")
        raise
    return {"index":index,"name":name,"diffuseColor":list(color)}
