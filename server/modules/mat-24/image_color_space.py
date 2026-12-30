"""MAT-24: write the color-space property of one local exclusive Image ID.

This is a DATA-level change, not a texture-node-local setting. Never change a
shared, library, fake/extra-user or external image. Reuse earlier certified
direct graph, packed image, UV and sampler guards.
"""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import bpy

def _load():
    spec = spec_from_file_location("mat24_verified_sampler", Path(__file__).resolve().parents[1] / "mat-23" / "image_extension.py")
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

_mat23 = _load()
_mat21 = _mat23._mat21
_mat22 = _mat23._mat22
_MODES = {"sRGB": "SRGB", "Non-Color": "LINEAR"}
_FIELDS = {"index", "fromCount", "material", "nodeName", "imageName", "asset", "fromColorSpace", "colorSpace"}

def _need(ok, message):
    if not ok:
        raise ValueError("图像色彩空间（数据级）：" + message)

def _eligibility(obj, state, material, tree, base, node):
    image = node.image
    _need(image is not None, "没有已绑定原生图像")
    settings = image.colorspace_settings
    _need(settings.name in _MODES, "仅支持 sRGB 与 Non-Color，其余原生值只读")
    _need(_mat21._ref._local_writable(image) and image.users == 1 and not image.use_fake_user
          and not image.use_extra_user and getattr(image, "animation_data", None) is None,
          "图像 ID 非本地独占单用户；共享、外部库、保护、动画图像仅只读")
    _need(bpy.data.user_map(subset={image}).get(image) == {material},
          "该图像还被其他原生数据引用；不执行数据级修改")
    _need(not settings.is_property_readonly("name"), "原生 Image 色彩空间只读")
    choices = {item.identifier for item in settings.bl_rna.properties["name"].enum_items}
    _need(set(_MODES) <= choices, "当前 Blender 原生色彩空间枚举尚未认证")
    tex = _mat23._eligibility(obj, state, material, tree, base, node)
    _need(tex["colorSpace"] == _MODES[settings.name], "原生显示色彩空间与 Image 数据不一致")
    return tex

def inspect_image_color_space(obj):
    state = _mat21._slots.material_slot_state(obj)
    material = _mat21._active(obj, state)
    info = {"index": state["activeIndex"], "fromCount": len(state["slots"]),
            "material": material.name if material else None, "nodeName": None, "imageName": None,
            "interpolation": None, "extension": None, "projection": None, "colorSpace": None,
            "imageUsers": None, "asset": None, "editable": False,
            "block": state["block"] or "没有直接且已验证的原生图像"}
    try:
        state, material, tree, base, node = _mat22._context(obj)
        image = node.image
        info.update(nodeName=node.name, imageName=image.name if image else None,
                    interpolation=node.interpolation, extension=node.extension, projection=node.projection,
                    colorSpace=image.colorspace_settings.name if image else None,
                    imageUsers=image.users if image else None)
        tex = _eligibility(obj, state, material, tree, base, node)
        info.update(asset=tex["id"], editable=True, block=None)
    except (ValueError, RuntimeError, TypeError, AttributeError, ReferenceError, OverflowError) as error:
        info["block"] = str(error) if isinstance(error, ValueError) else "无法核查原生 Image 色彩空间归属"
    return info

def set_image_color_space(obj, data):
    _need(type(data) is dict and set(data) == _FIELDS and
          type(data["index"]) is int and type(data["fromCount"]) is int and
          all(type(data[k]) is str for k in _FIELDS - {"index", "fromCount"}) and
          data["colorSpace"] in _MODES and data["fromColorSpace"] in _MODES and
          data["colorSpace"] != data["fromColorSpace"], "需要明确不同的已认证数据级色彩空间")
    state, material, tree, base, node = _mat22._context(obj)
    info = inspect_image_color_space(obj)
    _need(info["editable"], info["block"] or "原生 Image 数据不可写")
    for field in ("index", "fromCount", "material", "nodeName", "imageName", "asset"):
        _need(data[field] == info[field], "原生活动槽、节点或图像已变化")
    _need(data["fromColorSpace"] == info["colorSpace"], "原生 Image 色彩空间现值已变化")
    image = node.image
    old = image.colorspace_settings.name
    mesh = obj.data
    nodes = tuple(tree.nodes)
    links = tuple(_mat21._link_signature(link) for link in tree.links)
    signatures = tuple(_mat21._node_signature(item) for item in nodes)
    active = tree.nodes.active
    slots = _mat21._slots.material_slot_state(obj)
    indices = _mat21._color._face_indices(mesh)
    display = tuple(material.diffuse_color)
    image_ids = set(bpy.data.images)
    packed = _mat21._ref._safe_packed(image, header_only=False)
    image_state = (image.source, image.file_format, image.alpha_mode, image.filepath_raw,
                   image.packed_files[0].filepath, image.name, image.use_fake_user, image.use_extra_user,
                   image.is_multiview)

    def stable():
        # Color space may invalidate the decoded runtime cache. Packed bytes,
        # dimensions verified by MAT20, data identity and ownership must not
        # change. Do not compare decoded color values as raw image bytes.
        return (obj.data == mesh and material.node_tree == tree
                and _mat21._slots.material_slot_state(obj) == slots
                and _mat21._color._face_indices(mesh) == indices and tuple(material.diffuse_color) == display
                and tuple(tree.nodes) == nodes and tree.nodes.active == active
                and tuple(_mat21._node_signature(item) for item in nodes) == signatures
                and tuple(_mat21._link_signature(link) for link in tree.links) == links
                and node.image == image and image.users == 1 and set(bpy.data.images) == image_ids
                and bpy.data.user_map(subset={image}).get(image) == {material}
                and (image.source,image.file_format,image.alpha_mode,image.filepath_raw,
                     image.packed_files[0].filepath,image.name,image.use_fake_user,image.use_extra_user,
                     image.is_multiview) == image_state
                and _mat21._ref._safe_packed(image, header_only=False) == packed)

    try:
        image.colorspace_settings.name = data["colorSpace"]
        _need(image.colorspace_settings.name == data["colorSpace"] and stable(), "原生 Image 状态不止色彩空间变化")
        result = inspect_image_color_space(obj)
        _need(result == {**info, "colorSpace": data["colorSpace"]}, "原生 Image 色彩空间回执不一致")
        return result
    except Exception:
        if node.image == image and image.colorspace_settings.name != old:
            image.colorspace_settings.name = old
        _need(image.colorspace_settings.name == old and stable(), "失败后原生 Image 无法恢复；必须丢弃事务")
        raise
