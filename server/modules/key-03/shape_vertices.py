"""KEY-03: explicit original relative KeyBlock point edits.

KEY-01 owns source eligibility; KEY-02 owns relative graph and native
topology-stable evaluation. CORE owns revision, file save and history.
No source object selection, Basis, ordinary mesh coordinates, other KeyBlocks
or shape parameter fields are changed. Coordinates are absolute object-local.
"""

from array import array
from importlib.util import module_from_spec, spec_from_file_location
from math import isfinite
from pathlib import Path
from struct import error as StructError, pack, unpack

import bpy


# Reuse the merged shape-parameter dependency without altering sys.path or
# duplicating its eligibility, graph, or depsgraph topology contract.
_spec = spec_from_file_location(
    "key02_native_shape_parameters",
    Path(__file__).resolve().parents[1] / "key-02" / "shape_parameters.py")
_key02 = module_from_spec(_spec)
_spec.loader.exec_module(_key02)
evaluate_shape_keys = _key02.evaluate_shape_keys


def _need(ok, message):
    if not ok:
        raise ValueError("形态键顶点：" + message)


def _coord(value):
    _need(type(value) in (int, float), "坐标必须为有限数字")
    try:
        canonical = unpack("=f", pack("=f", float(value)))[0]
    except (OverflowError, ValueError, TypeError, StructError):
        raise ValueError("形态键顶点：坐标超出原生 Float32 可表示范围") from None
    _need(isfinite(canonical), "坐标必须为有限的原生 Float32 数字")
    return canonical


def _find(obj, name):
    _need(obj is not None and obj.type == "MESH" and obj.data is not None
          and obj.data.shape_keys is not None, "请选择含原生形态键的网格对象")
    return _key02._find(obj.data.shape_keys, name)


def _readonly_position(co):
    return [float(v) if isfinite(v) else None for v in co]


def inspect_shape_key_vertices(obj, data):
    """Read exact named KeyBlock coordinates, never evaluated positions.

    Imported unsupported objects/keys and native reference keys may be read
    without authorizing a mutation. Nonfinite imported coordinates are null.
    """
    _need(type(data) is dict and set(data) == {"key"}, "读取参数缺失或含不支持字段")
    item = _find(obj, data["key"])
    keys = obj.data.shape_keys
    count, edges, faces = _key02._topology(obj.data)
    parameters = _key02.inspect_shape_parameters(obj)
    block = parameters["block"] if not parameters["editable"] else None
    is_basis = item == keys.reference_key
    points = [_readonly_position(point.co) for point in item.data]
    if is_basis:
        block = "原生参考键仅供读取，不允许在此功能编辑坐标"
    elif item.lock_shape:
        block = "该原生形态键已锁定顶点编辑"
    elif any(len(key.data) != count for key in keys.key_blocks):
        block = "原生形态键顶点数量与网格不一致"
    elif any(None in position for position in points):
        block = "原有形态键包含非有限坐标，仅供读取"
    return {
        "key": item.name,
        "isBasis": is_basis,
        "relativeKey": item.relative_key.name if item.relative_key else None,
        "positions": points, "edges": edges, "faces": faces,
        "editable": block is None,
        "block": block,
    }


def _plan(obj, data):
    _need(type(data) is dict and set(data) == {"key", "vertices"},
          "更新参数缺失或含不支持字段")
    item = _find(obj, data["key"])
    info = inspect_shape_key_vertices(obj, {"key": item.name})
    _need(info["editable"], info["block"] or "原生形态键不可编辑")
    patch = data["vertices"]
    count = len(obj.data.vertices)
    _need(type(patch) is list and 0 < len(patch) <= count,
          "顶点更新必须为非空列表，且不能超过原生顶点数量")
    changes = {}
    for entry in patch:
        _need(type(entry) is dict and set(entry) == {"index", "position"},
              "顶点更新必须明确指定索引与坐标")
        index = entry["index"]
        position = entry["position"]
        _need(type(index) is int and 0 <= index < count and index not in changes,
              "顶点索引无效、重复或超出原生网格范围")
        _need(type(position) is list and len(position) == 3,
              "坐标必须为三个绝对物体局部分量")
        changes[index] = tuple(_coord(value) for value in position)
    before = {index: tuple(item.data[index].co) for index in changes}
    _need(any(before[index] != position for index, position in changes.items()),
          "所请求的形态键顶点没有变化")
    # No writes for unchanged entries, but keep all validated indices explicit.
    changes = {index: position for index, position in changes.items()
               if before[index] != position}
    return item, changes


def _write_point(item, index, position):
    item.data[index].co = position
    _need(tuple(item.data[index].co) == position,
          "Blender 未精确应用原生 Float32 顶点坐标")


def _apply(item, changes):
    before = {index: tuple(item.data[index].co) for index in changes}
    try:
        for index, position in changes.items():
            _write_point(item, index, position)
    except Exception:
        # Restore only the original points in the requested key. This also
        # handles a setter that throws after a partial vector assignment.
        for index, position in before.items():
            item.data[index].co = position
        _need(all(tuple(item.data[index].co) == position for index, position in before.items()),
              "原生顶点写入失败且无法恢复；必须丢弃事务")
        raise


def update_shape_key_vertices(obj, data):
    """Write specified absolute positions on one non-reference relative key."""
    item, changes = _plan(obj, data)
    _apply(item, changes)
    return inspect_shape_key_vertices(obj, {"key": item.name})


def _copy_signature(keys):
    """Native names, reference relationships and parameter state; not IDs."""
    return (keys.reference_key.name, bool(keys.use_relative), tuple(
        (item.name, item.relative_key.name if item.relative_key else None,
         item.slider_min, item.slider_max, item.value, bool(item.mute),
         item.vertex_group, item.interpolation, item.frame, bool(item.lock_shape), len(item.data))
        for item in keys.key_blocks))


def _raw_bytes(item):
    coords = array("f", [0.0]) * (len(item.data) * 3)
    item.data.foreach_get("co", coords)
    return coords.tobytes()


def preview_shape_key_vertices(obj, data):
    """Evaluate a proposed patch on a temporary independent object and Key.

    No source pointer swaps, key values, active keys or coordinate writes.
    Reuse KEY-02's known-local modifier scope and native topology guard.
    """
    item, changes = _plan(obj, data)
    baseline = _key02.evaluate_shape_keys(obj)
    _need(all(not modifier.show_viewport or modifier.type == "SMOOTH"
              for modifier in obj.modifiers),
          "含未验证独立求值语义的启用修改器；当前仅支持独立局部平滑预览")
    mesh = scratch = None
    try:
        mesh = obj.data.copy()
        source_keys, copy_keys = obj.data.shape_keys, mesh.shape_keys
        _need(copy_keys is not None and copy_keys != source_keys
              and _key02._valid_graph(copy_keys)
              and _copy_signature(copy_keys) == _copy_signature(source_keys),
              "无法独立复制原生相对形态键")
        # Verify all raw KeyBlock coordinates in native Float32, including
        # zero-weight keys that an evaluated-baseline comparison cannot see.
        _need(all(_raw_bytes(a) == _raw_bytes(b)
                  for a, b in zip(source_keys.key_blocks, copy_keys.key_blocks)),
              "原生形态键坐标复制不一致")
        scratch_item = _key02._find(copy_keys, item.name)
        scratch = obj.copy()
        scratch.data = mesh
        bpy.context.scene.collection.objects.link(scratch)
        scratch.select_set(False)
        _need(_key02._evaluate(scratch) == baseline and _key02._evaluate(obj) == baseline,
              "复制对象的原生求值与源对象不一致，未应用预览")
        _apply(scratch_item, changes)
        return _key02._evaluate(scratch)
    finally:
        if scratch is not None:
            bpy.data.objects.remove(scratch, do_unlink=True)
        if mesh is not None:
            bpy.data.meshes.remove(mesh)
        bpy.context.view_layer.update()
