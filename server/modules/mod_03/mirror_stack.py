"""Conservative native helpers for the initial Mirror + Array stack."""
import bpy
import math


def array_signature(mod):
    """Exact subset admitted in the first release; return serializable settings."""
    if mod.type != "ARRAY" or mod.fit_type != "FIXED_COUNT":
        raise ValueError("只支持固定份数阵列")
    if not 1 <= mod.count <= 16 or mod.use_object_offset or mod.offset_object or mod.curve or mod.start_cap or mod.end_cap:
        raise ValueError("阵列包含超限份数、外部对象或封盖")
    offsets = tuple(mod.constant_offset_displace), tuple(mod.relative_offset_displace)
    if not all(math.isfinite(value) for vector in offsets for value in vector):
        raise ValueError("阵列偏移必须为有限值")
    return (
        mod.name, mod.count, offsets, mod.use_constant_offset, mod.use_relative_offset,
        mod.use_merge_vertices, mod.use_merge_vertices_cap, mod.merge_threshold,
        mod.show_viewport, mod.show_render, mod.show_in_editmode, mod.show_on_cage,
        mod.show_expanded, mod.offset_u, mod.offset_v,
    )


def bounded_selected_pair(obj, selected_name, limit):
    """Inspect the exact named pair without changing mesh, selection or stack."""
    if (obj.type != "MESH" or obj.library or obj.override_library or obj.data.library
            or obj.data.users != 1 or obj.data.shape_keys or obj.animation_data
            or obj.data.animation_data or obj.mode != "OBJECT"):
        raise ValueError("只支持物体模式下单用户、无形态键或动画的本地网格")
    slots = list(obj.modifiers)
    if len(slots) != 2 or {m.type for m in slots} != {"MIRROR", "ARRAY"}:
        raise ValueError("此操作暂只支持一个镜像与一个普通阵列")
    mirror, array = next(m for m in slots if m.type == "MIRROR"), next(m for m in slots if m.type == "ARRAY")
    if mirror.name != selected_name or not mirror.show_viewport or not mirror.show_render or mirror.mirror_object or not any(mirror.use_axis):
        raise ValueError("所选镜像已变化，或含隐藏、外部参考等不支持设置")
    settings = array_signature(array)
    factor = (2 ** sum(mirror.use_axis)) * array.count
    if max(len(obj.data.vertices), len(obj.data.edges), len(obj.data.polygons)) * factor > limit or len(obj.data.loops) * factor > 4 * limit:
        raise ValueError("修改器求值超过编辑上限")
    return slots, mirror, array, settings


def read_mirror_only(obj, name, visit, *, limit):
    """Visit Mirror-only evaluated mesh in a disposable scene. Return copied data only."""
    slots, mirror, _, _ = bounded_selected_pair(obj, name, limit)
    if slots[0] != mirror:
        raise ValueError("仅支持应用栈首镜像；请先调整顺序")
    mesh = probe = scene = None
    try:
        scene = bpy.data.scenes.new("Mirror only")
        mesh = obj.data.copy()
        probe = obj.copy()
        probe.data = mesh
        for item in list(probe.modifiers)[1:]:
            probe.modifiers.remove(item)
        probe.parent = None
        probe.constraints.clear()
        probe.matrix_world = obj.matrix_world.copy()
        scene.collection.objects.link(probe)
        layer = scene.view_layers[0]
        with bpy.context.temp_override(scene=scene, view_layer=layer):
            layer.update()
            dg = bpy.context.evaluated_depsgraph_get()
            return visit(probe.evaluated_get(dg).data)
    finally:
        if probe is not None:
            bpy.data.objects.remove(probe, do_unlink=True)
        if mesh is not None:
            bpy.data.meshes.remove(mesh)
        if scene is not None:
            bpy.data.scenes.remove(scene)
