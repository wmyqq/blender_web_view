"""MAT-22: edit exactly one existing, direct native Base Color Image Texture sampler.

Reuse MAT21's exclusive local graph/slot ownership guard and MAT20's texture
display eligibility. No image creation/decoding/path access or node rewiring.
"""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import bpy

def _load(card, name, label):
    spec = spec_from_file_location(label, Path(__file__).resolve().parents[1] / card / name)
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

_mat21 = _load("mat-21", "base_color_texture.py", "mat22_texture_scope")
_mat20 = _load("mat-20", "material_textures.py", "mat22_display_guard")
_MODES = {"Linear", "Closest"}
_FIELDS = {"index", "fromCount", "material", "nodeName", "imageName", "asset", "fromInterpolation", "interpolation"}

def _need(ok, message):
    if not ok:
        raise ValueError("图像插值：" + message)

def _context(obj):
    state = _mat21._slots.material_slot_state(obj)
    material = _mat21._active(obj, state)
    _need(material is not None, "没有已有材质的活动槽")
    tree, _, base = _mat21._graph(material)
    node = _mat21._texture_node(base)
    _need(node is not None, "Base Color 没有直接 Image Texture")
    return state, material, tree, base, node

def _eligibility(obj, state, material, tree, base, node):
    _mat21._scope(obj, state, material, tree, base, node)
    _need(node.image is not None and not node.is_property_readonly("interpolation"),
          "需要已有图像、可写的原生插值")
    _need(node.interpolation in _MODES, "仅允许 Linear 和 Closest 之间切换")
    choices = {item.identifier for item in node.bl_rna.properties["interpolation"].enum_items}
    _need(_MODES <= choices, "当前 Blender 原生枚举不存在已验证的插值模式")
    row = _mat20._material(material, obj.data, {}, {}, {})
    _need(row["kind"] == "texture" and row["texture"] is not None,
          row.get("reason") or "原生图像/UV/着色显示条件尚未验证")
    tex = row["texture"]
    _need(tex["interpolation"] == node.interpolation, "原生显示插值读回不一致")
    return tex

def inspect_image_interpolation(obj):
    state = _mat21._slots.material_slot_state(obj)
    material = _mat21._active(obj, state)
    info = {"index": state["activeIndex"], "fromCount": len(state["slots"]),
            "material": material.name if material else None, "nodeName": None, "imageName": None,
            "interpolation": None, "extension": None, "projection": None, "asset": None,
            "editable": False, "block": state["block"] or "没有直接且已验证的原生图像采样器"}
    try:
        state, material, tree, base, node = _context(obj)
        info.update(nodeName=node.name, imageName=node.image.name if node.image else None,
                    interpolation=node.interpolation, extension=node.extension, projection=node.projection)
        tex = _eligibility(obj, state, material, tree, base, node)
        info.update(asset=tex["id"], editable=True, block=None)
    except (ValueError, RuntimeError, TypeError, AttributeError, ReferenceError, OverflowError) as error:
        info["block"] = str(error) if isinstance(error, ValueError) else "无法安全核查原生图像插值"
    return info

def _node_sig(node, target):
    sig = _mat21._node_signature(node)
    if node == target:
        extra = sig[3]
        sig = (*sig[:3], (extra[0], None, *extra[2:]))
    return sig

def set_image_interpolation(obj, data):
    _need(type(data) is dict and set(data) == _FIELDS and
          type(data["index"]) is int and type(data["fromCount"]) is int and
          all(type(data[k]) is str for k in _FIELDS - {"index", "fromCount"}) and
          data["interpolation"] in _MODES and data["fromInterpolation"] in _MODES and
          data["interpolation"] != data["fromInterpolation"], "需要明确现值/新值，且两者不同")
    state, material, tree, base, node = _context(obj)
    info = inspect_image_interpolation(obj)
    _need(info["editable"], info["block"] or "原生图像插值不可写")
    for field in ("index", "fromCount", "material", "nodeName", "imageName", "asset"):
        _need(data[field] == info[field], "原生活动槽、节点或图像已变化")
    _need(data["fromInterpolation"] == info["interpolation"], "原生插值现值已变化")
    old = node.interpolation
    image = node.image
    mesh = obj.data
    nodes = tuple(tree.nodes)
    links = tuple(_mat21._link_signature(link) for link in tree.links)
    signatures = tuple(_node_sig(item, node) for item in nodes)
    active = tree.nodes.active
    slots = _mat21._slots.material_slot_state(obj)
    indices = _mat21._color._face_indices(mesh)
    display = tuple(material.diffuse_color)
    image_ids = set(bpy.data.images)
    users = image.users
    packed = _mat21._ref._safe_packed(image, header_only=False)
    image_state = (image.source, image.colorspace_settings.name, image.alpha_mode, image.filepath_raw,
                   image.packed_files[0].filepath)

    def stable():
        return (obj.data == mesh and material.node_tree == tree
                and _mat21._slots.material_slot_state(obj) == slots
                and _mat21._color._face_indices(mesh) == indices and tuple(material.diffuse_color) == display
                and tuple(tree.nodes) == nodes and tree.nodes.active == active
                and tuple(_node_sig(item, node) for item in nodes) == signatures
                and tuple(_mat21._link_signature(link) for link in tree.links) == links
                and node.image == image and image.users == users and set(bpy.data.images) == image_ids
                and (image.source, image.colorspace_settings.name, image.alpha_mode, image.filepath_raw,
                     image.packed_files[0].filepath) == image_state
                and _mat21._ref._safe_packed(image, header_only=False) == packed)

    try:
        node.interpolation = data["interpolation"]
        _need(node.interpolation == data["interpolation"] and stable(), "原生数据不止插值变化")
        result = inspect_image_interpolation(obj)
        _need(result == {**info, "interpolation": data["interpolation"]}, "原生插值回执不一致")
        return result
    except Exception:
        if node in tree.nodes.values() and node.interpolation != old:
            node.interpolation = old
        _need(node.interpolation == old and stable(), "原生插值失败后未能恢复；必须丢弃事务")
        raise
