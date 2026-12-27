"""KEY-01: inspect, create and rename native relative mesh shape keys.

No files, global settings, selections, values or coordinate edits are performed
here. The CORE transaction owns revision checks, preview isolation, persistence
and undo. KEY-02/03 own parameter and coordinate editing respectively.
"""

from math import isfinite
from unicodedata import category

import bpy


def _need(condition, message):
    if not condition:
        raise ValueError("形态键：" + message)


def _local_writable(id_data):
    return bool(id_data is not None and id_data.is_editable
                and id_data.library is None and id_data.override_library is None
                and not id_data.is_evaluated and not id_data.is_runtime_data
                and not id_data.is_missing)


def _valid_name(name):
    if type(name) is not str or not name or name != name.strip():
        return False
    if any(category(char) in ("Cc", "Cs") or char == "\ufeff" for char in name):
        return False
    try:
        return len(name.encode("utf-8")) <= 63
    except UnicodeEncodeError:
        return False


def _mesh(obj):
    return obj is not None and obj.type == "MESH" and obj.data is not None


def _block(obj):
    if not _mesh(obj):
        return "请选择原始网格对象"
    mesh = obj.data
    if not _local_writable(obj) or not _local_writable(mesh):
        return "对象或网格为只读、外部库、覆盖或求值数据"
    if (obj.mode != "OBJECT" or not obj.visible_get() or obj.hide_select
            or obj not in bpy.context.selectable_objects):
        return "请在物体模式使用当前视图层可见且可选的原始网格"
    if mesh.users != 1:
        return "网格数据不是原生单用户，未修改共享形态键"
    keys = mesh.shape_keys
    if keys is not None:
        if not _local_writable(keys) or keys.users != 1:
            return "形态键数据不是可写的本地单用户数据"
        if not keys.use_relative:
            return "绝对形态键仅供读取，本功能不转换其模式"
        if not keys.reference_key or not keys.key_blocks:
            return "形态键缺少原生参考键"
        if keys.animation_data is not None:
            return "形态键含动画或驱动，本功能不迁移其引用"
    if obj.animation_data is not None or mesh.animation_data is not None:
        return "网格或对象含动画或驱动，本功能不迁移其引用"
    if not _direct_users(obj):
        return "其他原生数据直接引用对象、网格或形态键；未修改依赖中的名称"
    return None


def _finite(number):
    return float(number) if isfinite(number) else None


def inspect_shape_keys(obj):
    """Read original mesh IDs, including ineligible and absolute key lists.

    Do not activate or evaluate keys. JSON numbers for imported non-finite
    properties are null rather than producing invalid JSON.
    """
    if not _mesh(obj):
        return None
    keys = obj.data.shape_keys
    reference = keys.reference_key if keys is not None else None
    active = obj.active_shape_key
    block = _block(obj)
    return {
        "basis": reference.name if reference else None,
        "active": active.name if active else None,
        "useRelative": bool(keys.use_relative) if keys is not None else True,
        "keys": [{
            "name": item.name,
            "relativeKey": item.relative_key.name if item.relative_key else None,
            "isBasis": item == reference,
            "value": _finite(item.value),
            "sliderMin": _finite(item.slider_min),
            "sliderMax": _finite(item.slider_max),
            "mute": bool(item.mute),
        } for item in keys.key_blocks] if keys is not None else [],
        "editable": block is None,
        "block": block,
    }


def _direct_users(obj):
    # Native RNA key names can be addressed by other data and driver paths.
    # Refuse externally referenced source IDs, rather than claiming to rewrite
    # arbitrary dependencies. Collections/scenes are ordinary object owners.
    # This is a direct native reference check, not a search of external scripts.
    mesh = obj.data
    keys = mesh.shape_keys
    targets = {obj, mesh} if keys is None else {obj, mesh, keys}
    users = bpy.data.user_map(subset=targets)
    return (mesh in users and users[mesh] == {obj}
            and obj in users
            and all(isinstance(owner, (bpy.types.Collection, bpy.types.Scene))
                    for owner in users[obj])
            and (keys is None or users.get(keys) == {mesh}))


def _authorize(obj):
    block = _block(obj)
    _need(block is None, block or "")


def _fields(data, fields):
    _need(type(data) is dict and set(data) == fields, "参数缺失或含不支持字段")


def _layout(keys):
    """Identity/order/relative links, independent of key-block name strings."""
    return (keys.reference_key.as_pointer(), tuple(
        (item.as_pointer(), item.relative_key.as_pointer() if item.relative_key else None)
        for item in keys.key_blocks))


def create_shape_key(obj, data):
    """Create Basis if absent and append a native relative key at Basis coordinates.

    If the empty mesh key list is explicitly asked for 'Basis', create only
    the native reference. Otherwise the first request atomically creates both
    Basis and the requested key. Existing mix is not baked into the new block.
    """
    _fields(data, {"name"})
    name = data["name"]
    _need(_valid_name(name), "名称为空、包含控制字符或超出 63 个 UTF-8 字节")
    _authorize(obj)
    original = obj.data.shape_keys
    count = len(original.key_blocks) if original is not None else 0
    _need(original is None or original.key_blocks.get(name) is None,
          "该名称已被占用")
    active_index = obj.active_shape_key_index
    old_layout = _layout(original) if original is not None else None
    try:
        if original is None:
            base = obj.shape_key_add(name="Basis", from_mix=False)
            keys = obj.data.shape_keys
            _need(base.name == "Basis" and keys.reference_key == base and keys.use_relative,
                  "Blender 未创建预期的相对形态参考键")
        else:
            keys = original
            base = original.reference_key
        if original is not None or name != "Basis":
            new = obj.shape_key_add(name=name, from_mix=False)
            _need(new.name == name and new.relative_key == base
                  and len(new.data) == len(obj.data.vertices),
                  "Blender 未创建预期名称、参考关系或点数的相对键")
        expected = count + 1 if original is not None else (1 if name == "Basis" else 2)
        _need(len(keys.key_blocks) == expected and keys.reference_key == base,
              "原生形态键数量或参考键出现意外变化")
        if old_layout is not None:
            ref, layout = _layout(keys)
            _need((ref, layout[:count]) == old_layout,
                  "原有参考或相对键关系出现意外变化")
            obj.active_shape_key_index = active_index
    except Exception:
        # Native add is sequential; if the second add fails, remove only new
        # blocks in reverse order. CORE should also discard failed transactions.
        keys = obj.data.shape_keys
        while keys is not None and len(keys.key_blocks) > count:
            obj.shape_key_remove(keys.key_blocks[-1])
            keys = obj.data.shape_keys
        if keys is not None:
            obj.active_shape_key_index = active_index
        raise
    return inspect_shape_keys(obj)


def rename_shape_key(obj, data):
    """Rename the exact existing key (including reference key) using RNA."""
    _fields(data, {"key", "newName"})
    name, new_name = data["key"], data["newName"]
    _need(type(name) is str and bool(name) and "\x00" not in name, "旧名称无效")
    _need(_valid_name(new_name), "新名称为空、包含控制字符或超出 63 个 UTF-8 字节")
    _authorize(obj)
    keys = obj.data.shape_keys
    item = keys.key_blocks.get(name) if keys is not None else None
    _need(item is not None and item.name == name, "找不到指定形态键")
    _need(name != new_name, "新旧名称相同")
    _need(keys.key_blocks.get(new_name) is None, "新名称已被占用")
    before = _layout(keys)
    active_index = obj.active_shape_key_index
    try:
        item.name = new_name
        _need(item.name == new_name and _layout(keys) == before,
              "Blender 未精确重命名或原有参考关系出现意外变化")
        _need(obj.active_shape_key_index == active_index, "活动形态键发生意外变化")
    except Exception:
        if item.name != name:
            item.name = name
        if obj.active_shape_key_index != active_index:
            obj.active_shape_key_index = active_index
        raise
    return inspect_shape_keys(obj)
