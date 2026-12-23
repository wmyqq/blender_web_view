"""Draft: recolor one original exclusive local DATA-slot simple Principled material."""
from array import array
import math
import struct

import bpy

_FIELDS = {"index", "fromColor", "color"}
_MATERIAL_ATTR = "material_index"


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _rgba(value):
    _require(type(value) is list and len(value) == 3
             and all(type(c) in (int,float) and 0 <= c <= 1 and math.isfinite(c) for c in value),
             "材质颜色要求三个 0 至 1 的有限线性 RGB 数值")
    return struct.unpack("=4f",struct.pack("=4f",*(float(c) or 0.0 for c in value),1.0))


def _face_indices(mesh):
    attr=mesh.attributes.get(_MATERIAL_ATTR)
    _require(attr is None or (attr.name == _MATERIAL_ATTR and attr.domain == "FACE"
                             and attr.data_type == "INT" and len(attr.data) == len(mesh.polygons)),
             "原生面材质索引属性无效，不能修改材质颜色")
    if attr is None:
        return None
    raw=array("i",[0])*len(mesh.polygons)
    if raw:
        attr.data.foreach_get("value",raw)
    return raw


def _scope(obj,limit):
    if obj is None or obj.type != "MESH" or obj.is_evaluated:
        return "当前没有可修改材质颜色的原始网格对象"
    mesh=obj.data
    if mesh is None or mesh.is_evaluated:
        return "当前没有可修改材质颜色的原始网格对象"
    if obj.mode != "OBJECT" or mesh.is_editmode:
        return "对象或共享网格处于 Blender 原生编辑模式，不能修改材质颜色"
    if (not obj.is_editable or not mesh.is_editable
            or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or mesh.users != 1 or mesh.shape_keys is not None
            or obj.animation_data is not None or mesh.animation_data is not None
            or len(obj.modifiers)):
        return "修改材质颜色仅支持单用户、无修改器、动画和形态键的可编辑本地网格"
    if not obj.visible_get() or obj.hide_select or obj not in bpy.context.selectable_objects:
        return "当前网格对象隐藏或不可选，不能修改材质颜色"
    if (max(len(mesh.vertices),len(mesh.edges),len(mesh.polygons)) > limit
            or len(mesh.loops) > limit*4):
        return "网格超过修改材质颜色的编辑上限"
    for key,domain,length in ((".hide_vert","POINT",len(mesh.vertices)),
                              (".hide_edge","EDGE",len(mesh.edges)),
                              (".hide_poly","FACE",len(mesh.polygons))):
        attr=mesh.attributes.get(key)
        if attr is not None and (attr.domain != domain or attr.data_type != "BOOLEAN"
                                 or len(attr.data) != length or any(x.value for x in attr.data)):
            return "原始网格含隐藏元素或隐藏标记异常，不能修改材质颜色"
    return None


def _graph(material):
    tree=material.node_tree
    _require(material.use_nodes and tree is not None and not material.is_grease_pencil
             and tree.type == "SHADER" and tree.is_embedded_data and tree.is_editable
             and not tree.is_evaluated and tree.library is None and tree.override_library is None
             # The native embedded tree reports one user immediately after
             # creation, but can report zero after the owning Material is
             # read from a real Blender archive. External users are verified
             # independently before writing, not inferred from this count.
             and tree.users in {0,1} and not tree.use_fake_user and not tree.use_extra_user
             and tree.animation_data is None and len(tree.nodes) == 2 and len(tree.links) == 1,
             "只支持无动画的简单 Principled 纯色材质，未简化现有节点")
    node=next((n for n in tree.nodes if n.type == "BSDF_PRINCIPLED"),None)
    output=next((n for n in tree.nodes if n.type == "OUTPUT_MATERIAL"),None)
    _require(node is not None and output is not None and not node.mute and not output.mute
             and output.is_active_output and output.target == "ALL",
             "只支持 Principled 直接连接活动材质输出的纯色材质")
    link=tree.links[0]
    _require(link.is_valid and not link.is_muted and link.from_node == node and link.to_node == output
             and link.from_socket.identifier == "BSDF" and link.to_socket.identifier == "Surface",
             "只支持 Principled 直接连接活动材质输出的纯色材质")
    base=node.inputs.get("Base Color")
    alpha=node.inputs.get("Alpha")
    _require(base is not None and alpha is not None and not base.is_linked and not alpha.is_linked
             and alpha.default_value == 1.0 and not base.is_property_readonly("default_value")
             and not material.is_property_readonly("diffuse_color"),
             "活动材质必须使用未链接且可写的纯色 Base Color，Alpha 必须为 1")
    return tree,node,output,base


def _original_color(material,base):
    display=tuple(material.diffuse_color)
    shader=tuple(base.default_value)
    _require(len(display) == 4 and display[3] == 1.0 and display == shader
             and all(math.isfinite(v) and 0 <= v <= 1 for v in display),
             "活动材质的视口色与 Base Color 必须相同且为 0 至 1 的不透明线性颜色")
    return display


def _target(obj, info):
    _require(info["block"] is None,info["block"])
    slots=info["slots"]
    i=info["activeIndex"]
    _require(type(i) is int and 0 <= i < len(slots), "没有有效的原生活动材质槽")
    row=slots[i]
    _require(row["index"] == i and row["link"] == "DATA" and row["material"] is not None,
             "只支持当前活动且已经绑定材质的 DATA 槽，不支持空槽或 OBJECT 槽")
    material=obj.data.materials[i]
    _require(material is not None and material.is_editable and not material.is_evaluated
             and material.library is None and material.override_library is None
             and material.animation_data is None and not material.use_fake_user
             and not material.use_extra_user and material.users == 1
             and sum(m == material for m in obj.data.materials) == 1,
             "只支持仅由一个 DATA 槽引用的本地材质，不改共享、链接或动画材质")
    graph=_graph(material)
    color=_original_color(material,graph[-1])
    return i,material,graph,color


def material_slot_color_block(obj,limit,*,material_slot_state,state=None):
    """Snapshot-level eligibility without traversing external ID references or face indices."""
    scope=_scope(obj,limit)
    if scope is not None:
        return scope
    try:
        _target(obj,material_slot_state(obj) if state is None else state)
    except ValueError as error:
        return str(error)
    return None


def _direct_users(material, tree, mesh):
    # A Driver's target ID can be a direct dependency without contributing to
    # material.users, and two slots can give the same single owner. Count and
    # explicit slot checks are required in addition to this one-time scan.
    refs=bpy.data.user_map(subset={material,tree})
    _require(refs.get(material) == {mesh} and refs.get(tree, {None}) <= {material},
             "活动材质或其节点图被项目其他数据引用，未修改颜色")


def _unchanged_value(value):
    if type(value) is float:
        # Exact binary comparison of untouched RNA knobs, even when an
        # imported, unrelated number is non-finite.
        return struct.pack("=d",value)
    if value is None or isinstance(value,(bool,int,str)):
        return value
    return tuple(_unchanged_value(v) for v in value)


def _snapshot_material(material,graph):
    tree,node,output,base=graph
    inputs=[]
    for socket in node.inputs:
        if socket == base or not hasattr(socket,"default_value"):
            continue
        inputs.append((socket.identifier,_unchanged_value(socket.default_value)))
    settings=tuple(_unchanged_value(x) for x in
                   (material.metallic,material.roughness,material.specular_intensity,material.surface_render_method))
    return material.name,material.users,tree,node,output,base,tuple(inputs),settings


def _set_viewport_color(material,rgba):
    material.diffuse_color=rgba


def _set_shader_color(base,rgba):
    base.default_value=rgba


def color_material_slot(obj,data,limit,*,material_slot_state):
    """Edit the two native colors for the exact active unique DATA material only."""
    _require(isinstance(data,dict) and set(data) == _FIELDS and type(data["index"]) is int,
             "修改材质颜色参数无效，槽号必须为整数")
    expected_old,new=_rgba(data["fromColor"]),_rgba(data["color"])
    scope=_scope(obj,limit)
    _require(scope is None,scope)
    info=material_slot_state(obj)
    index,material,graph,old=_target(obj,info)
    _require(data["index"] == index == obj.active_material_index, "只能修改当前原生活动材质槽")
    _require(expected_old == old, "原生活动材质颜色已变化，未修改")
    _require(new != old, "新旧材质颜色相同，没有变化")
    mesh=obj.data
    raw=_face_indices(mesh)
    _require(raw is None or all(0 <= i < len(info["slots"]) for i in raw),
             "原始面含越界或负数材质索引；不能修改可能被隐含引用的材质颜色")
    tree,node,output,base=graph
    _direct_users(material,tree,mesh)
    stable=_snapshot_material(material,graph)
    old_row=info["slots"][index]
    new_slots=list(info["slots"])
    new_slots[index]={**old_row,"material":{**old_row["material"],"diffuseColor":list(new)}}
    try:
        _set_viewport_color(material,new)
        _set_shader_color(base,new)
        _require(obj.data == mesh and mesh.materials[index] == material
                 and _graph(material) == graph and _original_color(material,base) == new
                 and _snapshot_material(material,graph) == stable and _face_indices(mesh) == raw
                 and material_slot_state(obj) == {**info,"slots":new_slots},
                 "Blender 未仅修改指定纯色材质的两个原生颜色，未保存")
    except Exception:
        # Reverse known source values only. Never repair or replace a graph,
        # a slot, or another ID on an unexpected failure.
        if (obj.data == mesh and len(mesh.materials) == len(info["slots"]) and mesh.materials[index] == material
                and material.node_tree == tree and _graph(material) == graph):
            material.diffuse_color=old
            base.default_value=old
        _require(obj.data == mesh and _graph(material) == graph and _original_color(material,base) == old
                 and _snapshot_material(material,graph) == stable and _face_indices(mesh) == raw
                 and material_slot_state(obj) == info,
                 "材质颜色回滚未能恢复原始状态，未保存")
        raise
    return {"index":index,"diffuseColor":list(new)}
