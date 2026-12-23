"""Draft: create one simple local material, append one native DATA slot."""
from array import array
import math
import struct

import bpy

MAX_MATERIAL_SLOTS = 128
_FIELDS = {"name", "color"}
_MATERIAL_ATTR = "material_index"
# Match UV-03 and ECMAScript String.trim, without normalizing a name.
_EDGE_SPACE = ("\u0009\u000a\u000b\u000c\u000d\u0020\u00a0\u1680"
               + "".join(map(chr, range(0x2000, 0x200B)))
               + "\u2028\u2029\u202f\u205f\u3000\ufeff")


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _valid_name(name):
    if (type(name) is not str or not name or len(name) > 63
            or name != name.strip(_EDGE_SPACE)
            or any(ord(c) < 32 or 127 <= ord(c) <= 159 for c in name)):
        return False
    try:
        return 1 <= len(name.encode("utf-8")) <= 63
    except UnicodeEncodeError:
        return False


def _rgb(value):
    _require(type(value) is list and len(value) == 3
             and all(type(c) in (int,float) and 0 <= c <= 1 and math.isfinite(c) for c in value),
             "材质颜色要求三个 0 至 1 的有限线性 RGB 数值")
    # Canonical float32 readback, including decimal fractions passed by JSON.
    return struct.unpack("=4f",struct.pack("=4f",*(float(c) or 0.0 for c in value),1.0))


def _material_index_layer(mesh):
    attr=mesh.attributes.get(_MATERIAL_ATTR)
    _require(attr is None or (attr.name == _MATERIAL_ATTR and attr.domain == "FACE"
                             and attr.data_type == "INT" and len(attr.data) == len(mesh.polygons)),
             "原生面材质索引属性类型、域或长度无效，未新建材质")
    return attr


def _indices(mesh):
    attr=_material_index_layer(mesh)
    if attr is None:
        return None  # Implicit zero indices; do not materialize a native layer.
    raw=array("i",[0])*len(mesh.polygons)
    if raw:
        attr.data.foreach_get("value",raw)
    return raw


def _ranges_block(raw,count):
    if raw is not None and any(i < 0 or i >= max(1,count) for i in raw):
        return ("零槽原始面含非零材质索引；添加首槽会改变隐含材质，未新建"
                if not count else "原始面含越界或负数材质索引；追加槽会改变隐含材质，未新建")
    return None


def _scope(obj,limit):
    if obj is None or obj.type != "MESH" or obj.is_evaluated:
        return "当前没有可新建材质的原始网格对象"
    mesh=obj.data
    if mesh is None or mesh.is_evaluated:
        return "当前没有可新建材质的原始网格对象"
    if obj.mode != "OBJECT" or mesh.is_editmode:
        return "对象或共享网格处于 Blender 原生编辑模式，不能新建材质"
    if (not obj.is_editable or not mesh.is_editable
            or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or mesh.users != 1 or mesh.shape_keys is not None
            or obj.animation_data is not None or mesh.animation_data is not None
            or len(obj.modifiers)):
        return "新建材质仅支持单用户、无修改器、动画和形态键的可编辑本地网格"
    if not obj.visible_get() or obj.hide_select or obj not in bpy.context.selectable_objects:
        return "当前网格对象隐藏或不可选，不能新建材质"
    if (max(len(mesh.vertices),len(mesh.edges),len(mesh.polygons)) > limit
            or len(mesh.loops) > limit*4):
        return "网格超过新建材质的编辑上限"
    try:
        _material_index_layer(mesh)
        for key,domain,length in ((".hide_vert","POINT",len(mesh.vertices)),
                                  (".hide_edge","EDGE",len(mesh.edges)),
                                  (".hide_poly","FACE",len(mesh.polygons))):
            attr=mesh.attributes.get(key)
            _require(attr is None or (attr.domain == domain and attr.data_type == "BOOLEAN"
                                     and len(attr.data) == length and not any(x.value for x in attr.data)),
                     "原始网格含隐藏元素或隐藏标记异常，不能新建材质")
    except ValueError as error:
        return str(error)
    return None


def _slot_block(info):
    if info["block"] is not None:
        return info["block"]
    count=len(info["slots"])
    if count >= MAX_MATERIAL_SLOTS:
        return "原始材质槽已达到 128 个上限"
    active=info["activeIndex"]
    if count and (type(active) is not int or not 0 <= active < count):
        return "原生活动材质槽索引无效，未新建"
    return None


def material_slot_create_block(obj, limit, *, material_slot_state, state=None):
    """General write eligibility; full original signed face indices are checked at submit."""
    scope=_scope(obj,limit)
    if scope is not None:
        return scope
    return _slot_block(material_slot_state(obj) if state is None else state)


def _bindings(obj):
    mesh=obj.data
    slots=obj.material_slots
    _require(len(slots) == len(mesh.materials), "对象与网格的原始材质槽数量不一致")
    return tuple((slot.slot_index,slot.link,mesh.materials[i],
                  mesh.materials[i] if slot.link == "DATA" else slot.material)
                 for i,slot in enumerate(slots))


def _mesh_focus(mesh):
    active=mesh.attributes.active
    colors=mesh.color_attributes
    active_color=colors.active_color
    return (None if active is None else active.name,mesh.attributes.active_index,
            None if active_color is None else active_color.name,colors.active_color_index,
            colors.render_color_index,colors.default_color_name)


def _mesh_meta(mesh):
    return (tuple((a.name,a.domain,a.data_type) for a in mesh.attributes),
            tuple((uv.name,bool(uv.active),bool(uv.active_render),bool(uv.active_clone)) for uv in mesh.uv_layers),
            _mesh_focus(mesh))


def _shader(material):
    tree=material.node_tree
    _require(material.use_nodes and tree is not None, "Blender 未创建原生着色节点，未保存")
    shaders=[n for n in tree.nodes if n.type == "BSDF_PRINCIPLED"]
    outputs=[n for n in tree.nodes if n.type == "OUTPUT_MATERIAL"]
    _require(len(shaders) == 1 and len(outputs) == 1, "Blender 未创建预期的默认原生材质，未保存")
    surface=outputs[0].inputs.get("Surface")
    _require(surface is not None and len(surface.links) == 1 and surface.links[0].from_node == shaders[0],
             "Blender 默认 Principled 未连接到原生材质输出，未保存")
    base=shaders[0].inputs.get("Base Color")
    alpha=shaders[0].inputs.get("Alpha")
    _require(base is not None and alpha is not None and not base.is_linked and not alpha.is_linked,
             "Blender 默认材质的纯色或透明度输入无效，未保存")
    return base,alpha


def _allocate_material(name):
    return bpy.data.materials.new(name=name)


def _configure_material(material,color):
    material.use_nodes=True
    base,alpha=_shader(material)
    base.default_value=color
    alpha.default_value=1.0
    material.diffuse_color=color


def _append_material(mesh,material):
    mesh.materials.append(material)


def _set_native_index(obj,index):
    obj.active_material_index=index


def _unchanged_mesh(mesh, raw, meta):
    return _mesh_meta(mesh) == meta and _indices(mesh) == raw


def _remove_failed_tail(obj, mesh, material, old, raw, meta):
    count=len(old)
    # The collection's last pop leaves stale Object slots in Blender 4.3.2;
    # clearing the entire list can erase pre-existing all-zero face indices.
    # Only undo a proven new tail using native removal on that exact slot.
    if obj.data == mesh and len(obj.material_slots) == len(mesh.materials) == count+1:
        expected=old+((count,"DATA",material,material),)
        if (obj.mode == "OBJECT" and not mesh.is_editmode
                and _bindings(obj) == expected and _unchanged_mesh(mesh,raw,meta)):
            obj.active_material_index=count
            _require(obj.active_material_index == count, "无法定位待回滚的新材质槽，未保存")
            with bpy.context.temp_override(object=obj,active_object=obj):
                _require(bpy.ops.object.material_slot_remove.poll()
                         and bpy.ops.object.material_slot_remove() == {"FINISHED"},
                         "无法撤销新建材质槽，未保存")
    _require(obj.data == mesh and _bindings(obj) == old and _unchanged_mesh(mesh,raw,meta),
             "材质槽回滚未能恢复原始状态，未保存")


def create_material_slot(obj,data,limit,*,material_slot_state):
    """Allocate and bind one exact-name solid-color local Material, never assign faces."""
    _require(isinstance(data,dict) and set(data)==_FIELDS and _valid_name(data["name"]),
             "材质名称不合法（1 至 63 UTF-8 字节，不可含首尾空白或控制字符）")
    name,color=data["name"],_rgb(data["color"])
    scope=_scope(obj,limit)
    _require(scope is None,scope)
    old_state=material_slot_state(obj)
    block=_slot_block(old_state)
    _require(block is None,block)
    # A linked and a local ID may legally share a name. Our product contract
    # disallows the ambiguity; never rely on local-only lookup or auto-suffixes.
    original_materials=set(bpy.data.materials)
    _require(not any(m.name == name for m in original_materials),"项目中已存在同名材质，未新建")
    mesh=obj.data
    old=_bindings(obj)
    count=len(old)
    raw,meta=_indices(mesh),_mesh_meta(mesh)
    bad_indices=_ranges_block(raw,count)
    _require(bad_indices is None,bad_indices)

    material=None
    try:
        material=_allocate_material(name)
        _require(material is not None and material not in original_materials and material.name == name
                 and material.library is None and material.override_library is None and material.users == 0,
                 "Blender 未新建指定精确名称的本地材质，未保存")
        _configure_material(material,color)
        _append_material(mesh,material)
        _set_native_index(obj,count)
        base,alpha=_shader(material)
        out_color=list(material.diffuse_color)
        row={"index":count,"link":"DATA","dataMaterialName":name,
             "material":{"name":name,"diffuseColor":out_color,"useNodes":True,"origin":"LOCAL"}}
        _require(obj.data == mesh and material.name == name and material.users == 1
                 and tuple(out_color) == tuple(base.default_value) == color and alpha.default_value == 1.0
                 and _bindings(obj) == old+((count,"DATA",material,material),)
                 and _unchanged_mesh(mesh,raw,meta)
                 and material_slot_state(obj) == {**old_state,"slots":[*old_state["slots"],row],"activeIndex":count},
                 "Blender 未仅追加并激活预期的纯色 DATA 材质，未保存")
    except Exception:
        if material is not None and material not in original_materials:
            _remove_failed_tail(obj,mesh,material,old,raw,meta)
            if old_state["activeIndex"] is not None:
                obj.active_material_index=old_state["activeIndex"]
            if material.users == 0:
                bpy.data.materials.remove(material,do_unlink=False)
        _require(set(bpy.data.materials) == original_materials and material_slot_state(obj) == old_state
                 and _bindings(obj) == old and _unchanged_mesh(mesh,raw,meta),
                 "新建材质回滚未能恢复原始状态，未保存")
        raise
    return {"name":name,"index":count,"diffuseColor":out_color}
