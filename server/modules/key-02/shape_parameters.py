"""KEY-02: native relative shape parameters and topology-stable evaluation.

KEY-01 owns creation/rename and source authorization; KEY-03 owns point edits.
No file I/O, revision-journal/HTTP changes, selection or source coordinate
edits. Proposed previews evaluate an independent temporary native object.
"""

from importlib.util import module_from_spec, spec_from_file_location
from math import isfinite
from pathlib import Path
from struct import pack, unpack

import bpy


# Modules are named by card, not a Python package. Load the merged KEY-01
# leaf without changing sys.path or reproducing its authorization logic.
_spec = spec_from_file_location(
    "key01_native_shape_keys", Path(__file__).resolve().parents[1] / "key-01" / "shape_keys.py")
_key01 = module_from_spec(_spec)
_spec.loader.exec_module(_key01)

_FIELDS = {"value", "sliderMin", "sliderMax", "relativeKey", "mute"}
_MIN, _MAX, _GAP = -10.0, 10.0, 0.001


def _need(ok, message):
    if not ok:
        raise ValueError("形态键参数：" + message)


def _f32(value):
    return unpack("=f", pack("=f", value))[0]


def _numeric(value, name):
    _need(type(value) in (int, float) and _MIN <= value <= _MAX and isfinite(value),
          name + " 必须为 -10 至 10 的有限数字")
    return _f32(value)


def _find(keys, name):
    _need(type(name) is str and bool(name) and "\x00" not in name,
          "指定形态键名称无效")
    item = keys.key_blocks.get(name)
    _need(item is not None and item.name == name, "找不到指定形态键")
    return item


def _valid_graph(keys, selected=None, proposed=None):
    """Every relative-key path terminates at the native reference key.

    The reference key itself is allowed its native self-reference. Names are
    not identity; checking pointers also handles an independently renamed Basis.
    """
    base = keys.reference_key
    if base is None or base.relative_key != base:
        return False
    base_id = base.as_pointer()
    blocks = {item.as_pointer(): item for item in keys.key_blocks}
    if base_id not in blocks:
        return False
    changed_id = selected.as_pointer() if selected is not None else None
    complete = {base_id}
    for start in blocks:
        path = set()
        current = start
        while current not in complete:
            if current not in blocks or current in path:
                return False
            path.add(current)
            item = blocks[current]
            parent = proposed if current == changed_id else item.relative_key
            if parent is None:
                return False
            current = parent.as_pointer()
        complete.update(path)
    return True


def inspect_shape_parameters(obj):
    """KEY-01 metadata, narrowed to writable parameter targets."""
    info = _key01.inspect_shape_keys(obj)
    if info is None or not info["editable"]:
        return info
    keys = obj.data.shape_keys
    if keys is None or len(keys.key_blocks) < 2:
        info["editable"] = False
        info["block"] = "没有可编辑的相对形态键，请先创建"
    elif not _valid_graph(keys):
        info["editable"] = False
        info["block"] = "已有相对形态键关系包含循环或无效基准"
    return info


def _authorize(obj):
    info = _key01.inspect_shape_keys(obj)
    _need(info is not None and info["editable"],
          info["block"] if info is not None and info["block"] else "请选择可编辑的原始网格")
    keys = obj.data.shape_keys
    _need(keys is not None and keys.reference_key is not None, "网格没有形态键")
    return keys


def _state(item):
    return (float(item.slider_min), float(item.slider_max), float(item.value),
            item.relative_key, bool(item.mute))


def _plan(obj, data):
    _need(type(data) is dict and "key" in data and set(data) <= _FIELDS | {"key"}
          and bool(set(data) & _FIELDS), "参数缺失或含不支持字段")
    keys = _authorize(obj)
    _need(_valid_graph(keys), "已有相对形态键关系包含循环或无效基准")
    item = _find(keys, data["key"])
    _need(item != keys.reference_key, "原生参考键的参数不在此功能编辑范围内")
    old = _state(item)
    low = _numeric(data["sliderMin"], "最小值") if "sliderMin" in data else old[0]
    high = _numeric(data["sliderMax"], "最大值") if "sliderMax" in data else old[1]
    _need(isfinite(low) and isfinite(high) and _MIN <= low <= _MAX and _MIN <= high <= _MAX
          and low <= _f32(high - _GAP) and high >= _f32(low + _GAP),
          "形态键范围须位于 -10 至 10，且最小值与最大值之间至少相差 0.001")
    if "value" in data:
        value = _numeric(data["value"], "权重")
        _need(low <= value <= high, "权重超出请求后的滑块范围")
    else:
        _need(isfinite(old[2]), "已有权重不是有限数字")
        # Match native Blender: narrowing an interval clamps the old value.
        value = min(high, max(low, old[2]))
    relative = _find(keys, data["relativeKey"]) if "relativeKey" in data else old[3]
    mute = data["mute"] if "mute" in data else old[4]
    _need(type(mute) is bool, "静音参数必须是布尔值")
    _need(relative is not None and _valid_graph(keys, item, relative),
          "相对形态键关系存在循环或无法到达原生参考键")
    final = (low, high, value, relative, mute)
    _need(final != old, "所请求的形态键参数没有变化")
    return item, final


def _set_parameters(item, target):
    low, high, value, relative, mute = target
    # Expanding both ends first avoids Blender silently clamping the other
    # endpoint when the new interval is wholly outside the previous one.
    if low < item.slider_min:
        item.slider_min = low
    if high > item.slider_max:
        item.slider_max = high
    if low != item.slider_min:
        item.slider_min = low
    if high != item.slider_max:
        item.slider_max = high
    if item.relative_key != relative:
        item.relative_key = relative
    if item.mute != mute:
        item.mute = mute
    if item.value != value:
        item.value = value
    _need(_state(item) == target, "Blender 未精确应用请求参数")


def _apply(item, target):
    old = _state(item)
    try:
        _set_parameters(item, target)
    except Exception:
        # Do not leave a partial multi-field update on native setter failure.
        # CORE also owns transaction rollback and failed output cleanup.
        _set_parameters(item, old)
        raise


def update_shape_key_parameters(obj, data):
    """Atomically change only a named non-reference native relative key."""
    item, target = _plan(obj, data)
    _apply(item, target)
    return inspect_shape_parameters(obj)


def _topology(mesh):
    return (len(mesh.vertices),
            [list(edge.vertices) for edge in mesh.edges],
            [list(face.vertices) for face in mesh.polygons])


def _evaluate(obj):
    topology = _topology(obj.data)
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(graph)
    mesh = evaluated.to_mesh()
    try:
        _need(mesh is not None and _topology(mesh) == topology,
              "求值改变了原始网格拓扑或索引；不返回形态变形预览")
        positions = [list(vertex.co) for vertex in mesh.vertices]
        _need(all(isfinite(c) for vector in positions for c in vector),
              "形态求值包含非有限坐标")
        return {"positions": positions, "edges": topology[1], "faces": topology[2]}
    finally:
        evaluated.to_mesh_clear()


def evaluate_shape_keys(obj):
    """Read current native evaluated local coordinates, no topology remapping."""
    keys = _authorize(obj)
    _need(_valid_graph(keys), "相对形态键关系包含循环或无效基准")
    return _evaluate(obj)


def preview_shape_key_parameters(obj, data):
    """Evaluate a proposed parameter change on an isolated native copy.

    The original object/mesh/Key data and user selection are neither written
    nor swapped. Explicitly reject data-copy anomalies and topology changes.
    """
    item, target = _plan(obj, data)
    baseline = _evaluate(obj)
    # A scratch object cannot certify context-sensitive modifier semantics.
    # The local native Smooth modifier is covered; keep other enabled
    # modifiers read-only in evaluate_shape_keys until independently verified.
    _need(all(not modifier.show_viewport or modifier.type == "SMOOTH"
              for modifier in obj.modifiers),
          "含未验证独立求值语义的启用修改器；当前仅支持独立局部平滑预览")
    mesh = scratch = None
    try:
        mesh = obj.data.copy()
        source_keys, copy_keys = obj.data.shape_keys, mesh.shape_keys
        _need(copy_keys is not None and copy_keys != source_keys
              and copy_keys.reference_key.name == source_keys.reference_key.name
              and [k.name for k in copy_keys.key_blocks] == [k.name for k in source_keys.key_blocks]
              and _valid_graph(copy_keys),
              "无法独立复制原生相对形态键")
        scratch = obj.copy()
        scratch.data = mesh
        bpy.context.scene.collection.objects.link(scratch)
        scratch.select_set(False)
        _need(_evaluate(scratch) == baseline and _evaluate(obj) == baseline,
              "复制对象的原生求值与源对象不一致，未应用预览")
        scratch_item = _find(copy_keys, item.name)
        scratch_target = target[:3] + (_find(copy_keys, target[3].name), target[4])
        _apply(scratch_item, scratch_target)
        return _evaluate(scratch)
    finally:
        if scratch is not None:
            bpy.data.objects.remove(scratch, do_unlink=True)
        if mesh is not None:
            bpy.data.meshes.remove(mesh)
        bpy.context.view_layer.update()
