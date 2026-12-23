"""MAT-09: append a reference to one exact named existing local Material."""

import math
import bpy

# MAT-09 relies on the audited MAT-06 native append/rollback and original
# Mesh-state primitives. Integrate this module after importing that leaf.
import material_slot_create as create_guard

MAX_PROJECT_MATERIALS = 4096
MAX_LIBRARY_ENTRIES = 128
MAX_MESH_ELEMENTS = 30_000
_FIELDS = {"name","fromCount","fromIndex"}


def _require(ok,message):
    if not ok:
        raise ValueError(message)


def _reuse_text(message):
    if message is None:
        return None
    return message.replace("新建材质","复用材质").replace("未新建","未追加")


def _exact_text(name, *, allow_empty=False):
    if type(name) is not str or len(name)>63 or "\x00" in name:
        return False
    if not allow_empty and not name:
        return False
    try:
        return len(name.encode("utf-8"))<=63
    except UnicodeEncodeError:
        return False


def _local_exact(material):
    return (material.library is None and material.override_library is None
            and material.is_editable and not material.is_evaluated
            and not material.is_runtime_data and _exact_text(material.name))


def _scope(obj,limit,material_slot_state,state=None):
    if type(limit) is not int or limit<1:
        return "复用材质的网格读取上限无效"
    return _reuse_text(create_guard.material_slot_create_block(
        obj,min(limit,MAX_MESH_ELEMENTS),material_slot_state=material_slot_state,state=state))


def material_slot_attach_block(obj,limit,*,material_slot_state,state=None,preview=False):
    """Snapshot eligibility without scanning the project Material ID collection."""
    if preview:
        return "预览帧不可复用材质"
    return _scope(obj,limit,material_slot_state,state)


def _library_block(reason):
    return {"materials":[],"truncated":False,"block":reason}


def _matching_material_table(q):
    materials=bpy.data.materials
    _require(len(materials)<=MAX_PROJECT_MATERIALS,"项目材质超过 4096 个扫描上限，未读取材质库")
    occurrences={}
    for material in materials:
        name=material.name
        if q not in name:
            continue
        # Count the *entire* name namespace, including linked/overridden IDs;
        # Blender can legally hold several exact names from different sources.
        if name in occurrences:
            occurrences[name] = None
        else:
            occurrences[name] = material
    return occurrences


def material_library_entries(obj,q,limit,*,material_slot_state,preview=False):
    """Bounded one-target read; no names from ambiguous/uneditable sources."""
    _require(_exact_text(q,allow_empty=True),"材质库搜索要求不超过 63 UTF-8 字节的原文")
    block=material_slot_attach_block(obj,limit,material_slot_state=material_slot_state,preview=preview)
    if block is not None:
        return _library_block(block)
    try:
        names=sorted(name for name,material in _matching_material_table(q).items()
                     if material is not None and _local_exact(material))
    except (ValueError,TypeError,AttributeError,ReferenceError,RuntimeError) as error:
        return _library_block(str(error) if type(error) is ValueError else "无法安全读取项目本地材质库")
    return {"materials":[{"name":name} for name in names[:MAX_LIBRARY_ENTRIES]],
            "truncated":len(names)>MAX_LIBRARY_ENTRIES,"block":None}


def _unique_exact_local(name):
    materials=bpy.data.materials
    _require(len(materials)<=MAX_PROJECT_MATERIALS,"项目材质超过 4096 个扫描上限，未追加材质槽")
    found=None
    for material in materials:
        if material.name != name:
            continue
        _require(found is None,"项目存在同名链接或覆盖材质，无法唯一定位，未追加")
        found=material
    _require(found is not None and _local_exact(found),"找不到可唯一定位的现有本地材质，未追加")
    return found


def _material_row(material,index):
    color=list(material.diffuse_color)
    if len(color)!=4 or not all(math.isfinite(v) for v in color):
        color=None
    return {"index":index,"link":"DATA","dataMaterialName":material.name,
            "material":{"name":material.name,"diffuseColor":color,
                        "useNodes":bool(material.use_nodes),"origin":"LOCAL"}}


def _check_payload(data):
    _require(type(data) is dict and set(data)==_FIELDS and _exact_text(data["name"]),
             "复用材质必须提供项目中已有的精确名称")
    count,index=data["fromCount"],data["fromIndex"]
    _require(type(count) is int and 0<=count<create_guard.MAX_MATERIAL_SLOTS
             and ((count==0 and index is None) or (count>0 and type(index) is int and 0<=index<count)),
             "原始材质槽数量或活动索引参数无效，未追加")


def _append_material(mesh,material):
    mesh.materials.append(material)


def _set_native_index(obj,index):
    obj.active_material_index=index


def attach_material_slot(obj,data,limit,*,material_slot_state):
    """Append one DATA reference. Never create/change a Material or assign faces."""
    _check_payload(data)
    old_state=material_slot_state(obj)
    block=_scope(obj,limit,material_slot_state,old_state)
    _require(block is None,block)
    count=len(old_state["slots"])
    old_index=old_state["activeIndex"]
    _require(data["fromCount"]==count and data["fromIndex"]==old_index,
             "原始材质槽或活动索引已变化，未追加")
    name=data["name"]
    material=_unique_exact_local(name)
    mesh=obj.data
    old=create_guard._bindings(obj)
    raw=create_guard._indices(mesh)
    meta=create_guard._mesh_meta(mesh)
    bad=_reuse_text(create_guard._ranges_block(raw,count))
    _require(bad is None,bad)
    users=material.users
    row=_material_row(material,count)
    catalog_count=len(bpy.data.materials)
    try:
        _append_material(mesh,material)
        _set_native_index(obj,count)
        _require(obj.data==mesh and len(bpy.data.materials)==catalog_count
                 and material.name==name and _local_exact(material) and material.users==users+1
                 and create_guard._bindings(obj)==old+((count,"DATA",material,material),)
                 and create_guard._unchanged_mesh(mesh,raw,meta)
                 and material_slot_state(obj)=={**old_state,"slots":[*old_state["slots"],row],"activeIndex":count},
                 "Blender 未仅追加并设置预期的已有 DATA 材质，未保存")
    except Exception:
        # Roll back only a proven exact newly bound tail. The reusable MAT-06
        # helper removes via the native slot operator rather than clear/pop;
        # never remove any ID, including an originally unused existing Material.
        create_guard._remove_failed_tail(obj,mesh,material,old,raw,meta)
        if old_index is not None:
            obj.active_material_index=old_index
        _require(len(bpy.data.materials)==catalog_count and material.users==users
                 and material_slot_state(obj)==old_state
                 and create_guard._bindings(obj)==old and create_guard._unchanged_mesh(mesh,raw,meta),
                 "复用材质回滚未能恢复原始状态，未保存")
        raise
    return {"name":name,"index":count}
