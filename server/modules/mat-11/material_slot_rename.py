"""Draft: rename the exact exclusive original active local DATA Material only."""
import math
import struct

import bpy

MAX_PROJECT_IDS = 4_096
MAX_PROJECT_NODES = 4_096
_FIELDS = {"index", "fromName", "newName"}
_EDGE_SPACE = ("\u0009\u000a\u000b\u000c\u000d\u0020\u00a0\u1680"
               + "".join(map(chr,range(0x2000,0x200B)))
               + "\u2028\u2029\u202f\u205f\u3000\ufeff")


def _require(ok,message):
    if not ok:
        raise ValueError(message)


def _existing_name(name):
    if type(name) is not str or not name or "\x00" in name or len(name) > 63:
        return False
    try:
        return len(name.encode("utf-8")) <= 63
    except UnicodeEncodeError:
        return False


def _new_name(name):
    return (_existing_name(name) and not name.startswith(".") and name == name.strip(_EDGE_SPACE)
            and all(ord(c) >= 32 and not 127 <= ord(c) <= 159 for c in name))


def _scope(obj,limit):
    if obj is None or obj.type != "MESH" or obj.is_evaluated:
        return "当前没有可重命名材质的原始网格对象"
    mesh=obj.data
    if mesh is None or mesh.is_evaluated:
        return "当前没有可重命名材质的原始网格对象"
    if obj.mode != "OBJECT" or mesh.is_editmode:
        return "对象或共享网格处于 Blender 原生编辑模式，不能重命名材质"
    if (not obj.is_editable or not mesh.is_editable
            or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or mesh.users != 1 or mesh.shape_keys is not None
            or obj.animation_data is not None or mesh.animation_data is not None
            or len(obj.modifiers)):
        return "重命名材质仅支持单用户、无修改器、动画和形态键的可编辑本地网格"
    if not obj.visible_get() or obj.hide_select or obj not in bpy.context.selectable_objects:
        return "当前网格对象隐藏或不可选，不能重命名材质"
    if (max(len(mesh.vertices),len(mesh.edges),len(mesh.polygons)) > limit
            or len(mesh.loops) > limit*4):
        return "网格超过重命名材质的编辑上限"
    for key,domain,length in ((".hide_vert","POINT",len(mesh.vertices)),
                              (".hide_edge","EDGE",len(mesh.edges)),
                              (".hide_poly","FACE",len(mesh.polygons))):
        attr=mesh.attributes.get(key)
        if attr is not None and (attr.domain != domain or attr.data_type != "BOOLEAN"
                                 or len(attr.data) != length or any(x.value for x in attr.data)):
            return "原始网格含隐藏元素或隐藏标记异常，不能重命名材质"
    return None


def _graph(material):
    tree=material.node_tree
    _require(material.use_nodes and tree is not None and not material.is_grease_pencil
             and tree.type == "SHADER" and tree.is_embedded_data and tree.is_editable
             and not tree.is_evaluated and tree.library is None and tree.override_library is None
             and tree.users in {0,1} and not tree.use_fake_user and not tree.use_extra_user
             and tree.animation_data is None and len(tree.nodes) == 2 and len(tree.links) == 1,
             "只支持无动画的简单 Principled 纯色材质，未重命名")
    shader=next((n for n in tree.nodes if n.type == "BSDF_PRINCIPLED"),None)
    output=next((n for n in tree.nodes if n.type == "OUTPUT_MATERIAL"),None)
    _require(shader is not None and output is not None and not shader.mute and not output.mute
             and output.is_active_output and output.target == "ALL",
             "只支持 Principled 直接连接活动材质输出的纯色材质")
    link=tree.links[0]
    _require(link.is_valid and not link.is_muted and link.from_node == shader and link.to_node == output
             and link.from_socket.identifier == "BSDF" and link.to_socket.identifier == "Surface",
             "只支持 Principled 直接连接活动材质输出的纯色材质")
    base=shader.inputs.get("Base Color")
    alpha=shader.inputs.get("Alpha")
    _require(base is not None and alpha is not None and not base.is_linked and not alpha.is_linked
             and alpha.default_value == 1.0, "只支持没有额外透明或贴图输入的简单纯色材质")
    diffuse=tuple(material.diffuse_color)
    _require(len(diffuse) == 4 and diffuse[3] == 1.0 and diffuse == tuple(base.default_value)
             and all(math.isfinite(x) and 0 <= x <= 1 for x in diffuse),
             "活动材质的视口色与 Base Color 必须相同且为 0 至 1 的不透明线性颜色")
    return tree,shader,output


def _target(obj,info):
    _require(info["block"] is None,info["block"])
    slots=info["slots"]
    i=info["activeIndex"]
    _require(type(i) is int and 0 <= i < len(slots), "没有有效的原生活动材质槽")
    row=slots[i]
    _require(row["index"] == i and row["link"] == "DATA" and row["material"] is not None,
             "只支持当前活动且已经绑定材质的 DATA 槽，不支持空槽或 OBJECT 槽")
    material=obj.data.materials[i]
    _require(material is not None and material.is_editable and not material.is_evaluated
             and not material.is_missing and not material.is_runtime_data and not material.is_embedded_data
             and material.library is None and material.override_library is None
             and not material.is_property_readonly("name"),
             "只支持标准可编辑的本地原始材质，未重命名")
    _require(material.asset_data is None and material.library_weak_reference is None
             and _existing_name(material.name) and not material.name.startswith("."),
             "已标记资产、有外部来源的材质或点前缀隐藏材质不能重命名")
    _require(material.animation_data is None and not material.use_fake_user
             and not material.use_extra_user and material.users == 1
             and sum(m == material for m in obj.data.materials) == 1,
             "只支持仅由一个 DATA 槽引用的本地材质，不改共享、链接或动画材质")
    return i,material,_graph(material)


def _known_project_block():
    if bpy.data.texts or bpy.data.actions:
        return "工程含文本或动画数据，可能按名称引用材质，不能安全重命名"
    if len(bpy.data.materials) > MAX_PROJECT_IDS:
        return "工程材质数量超过 4096 个引用核查上限，未重命名"
    return None


def material_slot_rename_block(obj,limit,*,material_slot_state,state=None):
    """Cheap eligibility; project drivers/script nodes and duplicate names are checked on write."""
    reason=_scope(obj,limit) or _known_project_block()
    if reason is not None:
        return reason
    try:
        _target(obj,material_slot_state(obj) if state is None else state)
    except ValueError as err:
        return str(err)
    return None


def _scan_project():
    # No Text contents, shader script source, or driver expressions are
    # inspected or executed. A declarative RNA path can find a Material by
    # name via its Object, leaving the Material's own user_map unchanged.
    seen=set()
    node_count=0
    def check(id_block):
        nonlocal node_count
        if id_block in seen:
            return
        seen.add(id_block)
        _require(len(seen) <= MAX_PROJECT_IDS, "工程数据块超过 4096 个引用核查上限，未重命名")
        motion=getattr(id_block,"animation_data",None)
        _require(motion is None or not motion.drivers,
                 "工程含驱动，可能按名称引用材质，不能安全重命名")
        if isinstance(id_block,bpy.types.NodeTree):
            node_count += len(id_block.nodes)
            _require(node_count <= MAX_PROJECT_NODES, "工程节点超过 4096 个脚本核查上限，未重命名")
            _require(not any(n.type == "SCRIPT" or n.bl_idname == "ShaderNodeScript" for n in id_block.nodes),
                     "工程含脚本节点，不能安全重命名材质")
    for collection in bpy.data.bl_rna.properties:
        if collection.type != "COLLECTION":
            continue
        for item in getattr(bpy.data,collection.identifier):
            if not isinstance(item,bpy.types.ID):
                continue
            check(item)
            tree=getattr(item,"node_tree",None)
            if isinstance(tree,bpy.types.NodeTree):
                check(tree)


def _check_users(material,tree,mesh):
    refs=bpy.data.user_map(subset={material,tree})
    _require(refs.get(material) == {mesh} and refs.get(tree,{None}) <= {material},
             "活动材质或其节点图被工程其他数据引用，未重命名")


def _exact_value(x):
    if type(x) is float:
        return struct.pack("=d",x)
    if x is None or isinstance(x,(bool,int,str)):
        return x
    return tuple(_exact_value(v) for v in x)


def _untouched(material,graph):
    tree,shader,output=graph
    return (material.users,tree,tree.name,shader,output,
            tuple(_exact_value(x) for x in
                  (material.diffuse_color,material.metallic,material.roughness,
                   material.specular_intensity,material.surface_render_method)),
            tuple((n.name,n.label,n.mute) for n in tree.nodes),
            tuple((socket.identifier,_exact_value(socket.default_value))
                  for socket in shader.inputs if hasattr(socket,"default_value")))


def _set_name(material,name):
    # Standard RNA uses RenameExistingNever. Exact readback below still
    # rejects any adjustment, including a shortened name without suffix.
    material.name=name


def rename_material_slot(obj,data,limit,*,material_slot_state):
    """Rename the exact active one-slot Material ID, not the slot table or shader."""
    _require(isinstance(data,dict) and set(data) == _FIELDS and type(data["index"]) is int
             and _existing_name(data["fromName"]) and _new_name(data["newName"]),
             "材质重命名参数无效；新名须为 1 至 63 UTF-8 字节且无首尾空白、控制字符或点前缀")
    reason=_scope(obj,limit) or _known_project_block()
    _require(reason is None,reason)
    info=material_slot_state(obj)
    i,material,graph=_target(obj,info)
    old,new=data["fromName"],data["newName"]
    _require(data["index"] == i == obj.active_material_index and material.name == old,
             "原生活动材质槽或原名称已变化，未重命名")
    _require(new != old,"新旧材质名称相同，未重命名")
    names={m:m.name for m in bpy.data.materials}
    _require(not any(name == new for name in names.values()),"工程中已存在同名材质，未重命名")
    _scan_project()
    mesh=obj.data
    _check_users(material,graph[0],mesh)
    fixed=_untouched(material,graph)
    before_mats=tuple(mesh.materials)
    rows=list(info["slots"])
    row=rows[i]
    rows[i]={**row,"material":{**row["material"],"name":new},"dataMaterialName":new}
    expected_names={**names,material:new}
    try:
        _set_name(material,new)
        _require(obj.data == mesh and tuple(mesh.materials) == before_mats and material.name == new
                 and {m:m.name for m in bpy.data.materials} == expected_names
                 and _graph(material) == graph and _untouched(material,graph) == fixed
                 and material_slot_state(obj) == {**info,"slots":rows},
                 "Blender 未只修改目标材质的精确名称，未保存")
    except Exception:
        # Restoring the same original ID is safe only if every other ID name
        # still matches the starting registry. For unknown state the archive
        # transaction must stop/reload, not guess fixes to other data.
        if ({m:m.name for m in bpy.data.materials if m != material} ==
                {m:n for m,n in names.items() if m != material}
                and obj.data == mesh and tuple(mesh.materials) == before_mats
                and material.name != old):
            material.name=old
        _require({m:m.name for m in bpy.data.materials} == names and obj.data == mesh
                 and tuple(mesh.materials) == before_mats and _graph(material) == graph
                 and _untouched(material,graph) == fixed and material_slot_state(obj) == info,
                 "材质名回滚未恢复原始状态，未保存")
        raise
    return {"index":i,"fromName":old,"newName":new}
