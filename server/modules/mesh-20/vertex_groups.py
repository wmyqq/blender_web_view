"""Bounded object-mode edits of Blender's native per-vertex deform weights."""
import math
import struct

MAX_GROUPS = 64
MAX_MEMBERSHIPS = 100_000
MAX_SELECTED = 2_000
# ECMAScript whitespace, so creation validation agrees with browser String.trim().
_TRIM_SPACE = "\u0009\u000a\u000b\u000c\u000d\u0020\u00a0\u1680" + "".join(
    map(chr, range(0x2000, 0x200B))
) + "\u2028\u2029\u202f\u205f\u3000\ufeff"

_FIELDS = {
    "create": {"method", "name"},
    "assign": {"method", "name", "mode", "ids", "weight"},
    "remove": {"method", "name", "mode", "ids"},
}


def _name_valid(name, creating=False):
    if type(name) is not str or not name or len(name) > 63 or "\0" in name:
        return False
    try:
        length = len(name.encode("utf-8"))
    except UnicodeEncodeError:
        return False
    if length > 63:
        return False
    return not creating or (
        name == name.strip(_TRIM_SPACE)
        and not any(ord(c) < 32 or 127 <= ord(c) <= 159 for c in name)
    )


def _read_block(obj, limit):
    if obj is None or obj.type != "MESH":
        return "顶点组仅适用于网格"
    mesh = obj.data
    if (max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) > limit
            or len(mesh.loops) > limit * 4):
        return "网格超过顶点组编辑上限"
    if len(obj.vertex_groups) > MAX_GROUPS:
        return "顶点组数量超过 64 个上限，未读取部分列表"
    return None


def _write_block(obj):
    mesh = obj.data
    if (obj.mode != "OBJECT" or not obj.visible_get() or obj.hide_select
            or not obj.is_editable or not mesh.is_editable
            or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or mesh.users != 1 or mesh.shape_keys is not None
            or obj.animation_data is not None or mesh.animation_data is not None):
        return "仅可编辑可见、可选、单用户、无动画和形态键的本地网格（Blender 物体模式）"
    return None


def _scan_memberships(mesh, group_count, rows=None, selected=None, target=None):
    """Count all memberships with a hard cap; optionally read records or target values."""
    count = 0
    current = {}
    for v in mesh.vertices:
        links = v.groups
        count += len(links)
        if count > MAX_MEMBERSHIPS:
            raise ValueError("顶点组关联数量超过 100000 个上限，未读取部分列表")
        seen = set()
        for link in links:
            i, weight = link.group, link.weight
            if i in seen or not 0 <= i < group_count or not 0 <= weight <= 1:
                raise ValueError("原生顶点组关联无效，未读取部分列表")
            seen.add(i)
            weight = 0.0 if weight == 0 else weight
            if rows is not None:
                rows[i]["members"].append([v.index, weight])
            elif i == target and v.index in selected:
                current[v.index] = weight
    return count, current


def vertex_group_state(obj, limit):
    """Parallel between RNA row indices and members; never return a partial list."""
    block = _read_block(obj, limit)
    if block:
        return {"groups": [], "block": block}
    try:
        groups = []
        for group in obj.vertex_groups:
            name = group.name
            if not _name_valid(name):
                raise ValueError("原生顶点组名称无效，未读取部分列表")
            groups.append({"name": name, "locked": group.lock_weight, "members": []})
        _scan_memberships(obj.data, len(groups), rows=groups)
    except ValueError as exc:
        return {"groups": [], "block": str(exc)}
    return {"groups": groups, "block": _write_block(obj)}


def _selected_vertices(mesh, data):
    ids = data["ids"]
    if (data["mode"] != "v" or type(ids) is not list or not 1 <= len(ids) <= MAX_SELECTED
            or any(type(i) is not int or not 0 <= i < len(mesh.vertices) for i in ids)
            or len(ids) != len(set(ids))):
        raise ValueError("请选择 1 到 2000 个不同的有效顶点")
    if any(mesh.vertices[i].hide for i in ids):
        raise ValueError("选区包含隐藏顶点，未修改顶点组")
    return ids


def _weight(raw):
    if type(raw) not in (int, float) or not 0 <= raw <= 1 or not math.isfinite(raw):
        raise ValueError("顶点组权重必须是 0 到 1 之间的数字")
    value = struct.unpack("f", struct.pack("f", raw))[0]
    return 0.0 if value == 0 else value


def configure_vertex_group(obj, data, limit):
    """Create an empty native group, replace absolute weights, or remove memberships."""
    method = data.get("method") if type(data) is dict else None
    if type(method) is not str or method not in _FIELDS or data.keys() != _FIELDS[method]:
        raise ValueError("顶点组操作参数无效")
    block = _read_block(obj, limit) or _write_block(obj)
    if block:
        raise ValueError(block)
    name = data["name"]
    if not _name_valid(name, creating=method == "create"):
        raise ValueError("顶点组名称无效（上限 63 UTF-8 字节）")

    mesh, groups = obj.data, obj.vertex_groups
    group = groups.get(name)
    if method == "create":
        if group is not None:
            raise ValueError("同名顶点组已存在，未修改")
        if len(groups) >= MAX_GROUPS:
            raise ValueError("每个网格最多 64 个顶点组")
        _scan_memberships(mesh, len(groups))
        had_groups = bool(len(groups))
        active = groups.active_index
        group = groups.new(name=name)
        if group.name != name:
            # Do not accept Blender's automatic rename/truncation.
            groups.remove(group)
            if had_groups:
                groups.active_index = active
            raise ValueError("Blender 未能使用指定顶点组名称，未保存")
        if had_groups:
            # RNA makes the new group active; we keep the existing active choice.
            groups.active_index = active
        # For the first group Blender normally selects index 0.
        return 1

    if group is None:
        raise ValueError("找不到指定顶点组")
    if group.lock_weight:
        raise ValueError("顶点组已锁定，未修改")
    ids = _selected_vertices(mesh, data)
    weight = _weight(data["weight"]) if method == "assign" else None
    count, current = _scan_memberships(mesh, len(groups), selected=set(ids), target=group.index)
    if method == "assign":
        changed = [i for i in ids if current.get(i) != weight]
        if count + sum(i not in current for i in changed) > MAX_MEMBERSHIPS:
            raise ValueError("顶点组关联数量将超过 100000 个上限")
    else:
        changed = [i for i in ids if i in current]
    if not changed:
        raise ValueError("顶点组没有变化，未写入")
    if method == "assign":
        group.add(changed, weight, "REPLACE")
    else:
        group.remove(changed)
    return len(changed)
