"""UV-12: Blender Cube, Cylinder and Sphere Projection on isolated mesh copies.

The web view quaternion is camera-to-world WXYZ in Blender's Z-up basis.
Without a rendered View3D region we supply the equivalent view/object product
on the scratch object only; the Blender operator still generates all UVs.
"""
import math

import bmesh
import bpy
from mathutils import Quaternion

OPERATORS = {"CUBE": "cube_project", "CYLINDER": "cylinder_project", "SPHERE": "sphere_project"}
DIRECTIONS = ("VIEW_ON_EQUATOR", "VIEW_ON_POLES", "ALIGN_TO_OBJECT")
ALIGNMENTS = ("POLAR_ZX", "POLAR_ZY")
POLES = ("PINCH", "FAN")
MAX_PROJECTION_SIZE = 1_000_000.0
# Avoid zero/underflow and a float32 division overflow in native radius logic.
MIN_VIEW_RADIUS = 1.1754943508222875e-38
_COMMON_KEYS = {"mode", "ids", "uvMap", "projection", "correctAspect", "clipToBounds", "scaleToBounds"}
_ROUND_KEYS = {"direction", "align", "pole", "seam"}


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _number(value, low, high):
    # Compare first, to also reject arbitrarily large JSON integers safely.
    return type(value) in (int, float) and low <= value <= high


def _settings(data):
    _require(isinstance(data, dict) and data.get("mode") == "f",
             "UV 投影仅可用于面选择模式")
    kind = data.get("projection")
    _require(type(kind) is str and kind in OPERATORS, "UV 投影类型无效")
    rotation = None
    if kind == "CUBE":
        _require(set(data) == _COMMON_KEYS | {"cubeSize"}, "立方体 UV 投影参数无效")
        size = data["cubeSize"]
        _require(size is None or _number(size, 0, MAX_PROJECTION_SIZE), "立方体尺寸超出范围")
        # Passing an explicit 1 differs from leaving cube_size unset. When
        # unset Blender chooses the largest extent of the selected-face bounds.
        specific = {} if size is None else {"cube_size": size}
    else:
        direction = data.get("direction")
        _require(direction in DIRECTIONS, "UV 投影方向无效")
        view_aligned = direction != "ALIGN_TO_OBJECT"
        keys = _COMMON_KEYS | _ROUND_KEYS
        if kind == "CYLINDER":
            keys = keys | {"radius"}
        if view_aligned:
            keys = keys | {"viewRotation"}
        _require(set(data) == keys, "UV 投影参数不完整或视角已失效")
        _require(data["align"] in ALIGNMENTS and data["pole"] in POLES
                 and type(data["seam"]) is bool, "UV 投影极轴或接缝选项无效")
        specific = {k: data[k] for k in _ROUND_KEYS}
        if kind == "CYLINDER":
            min_radius = MIN_VIEW_RADIUS if view_aligned else 0
            _require(_number(data["radius"], min_radius, MAX_PROJECTION_SIZE), "圆柱半径超出范围")
            specific["radius"] = data["radius"]
        if view_aligned:
            raw = data["viewRotation"]
            _require(isinstance(raw, list) and len(raw) == 4
                     and all(_number(x, -1.00001, 1.00001) for x in raw)
                     and abs(math.hypot(*raw) - 1) <= 1e-5,
                     "UV 投影视角需为单位四元数")
            rotation = Quaternion(raw).normalized()
    _require(all(type(data[k]) is bool for k in ("correctAspect", "clipToBounds", "scaleToBounds")),
             "UV 投影长宽比或边界选项无效")
    opts = dict(correct_aspect=data["correctAspect"], clip_to_bounds=data["clipToBounds"],
                scale_to_bounds=data["scaleToBounds"], **specific)
    return kind, opts, rotation


def native_projection_block(obj, limit, *, uv_metadata, uv_tools):
    """Cheap source preflight for enabling projection actions without side effects."""
    info = uv_metadata(obj, limit * 4)
    if info["block"] is not None:
        return info["block"]
    if info["active"] is None:
        return "网格没有活动的 UV 图层"
    mesh = obj.data
    if (not obj.is_editable or not mesh.is_editable or mesh.users != 1
            or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or obj.hide_select or obj not in bpy.context.selectable_objects):
        return "当前网格不可写或为共享数据"
    if not uv_tools._shape_limit(mesh, limit):
        return "网格超过当前编辑上限"
    for name, domain in ((".hide_vert", "POINT"), (".hide_edge", "EDGE"), (".hide_poly", "FACE")):
        attr = mesh.attributes.get(name)
        if attr is not None and (attr.data_type != "BOOLEAN" or attr.domain != domain):
            return "原生隐藏属性的类型或域无效"
    try:
        for name in info["maps"]:
            uv_tools._flag_attributes(mesh, name)
    except ValueError as error:
        return str(error)
    return None


def _selected_corners(mesh, raw, limit):
    _require(isinstance(raw, list) and 1 <= len(raw) <= limit
             and all(type(i) is int and 0 <= i < len(mesh.polygons) for i in raw)
             and len(set(raw)) == len(raw), "请选择不同的有效面")
    ids = tuple(sorted(raw))
    selected = set()
    for i in ids:
        face = mesh.polygons[i]
        _require(not face.hide, "所选包含隐藏面")
        _require(len(set(face.vertices)) == len(face.vertices) >= 3, "选区包含无效面")
        corners = tuple(face.loop_indices)
        _require(len(corners) == len(face.vertices)
                 and all(0 <= j < len(mesh.loops) and j not in selected for j in corners),
                 "原始网格的面角索引无效")
        selected.update(corners)
    return ids, selected


def _view_area(context):
    screen = context.screen or (context.window.screen if context.window else None)
    areas = screen.areas if screen is not None else ()
    # Local-view or per-viewport collection filters must not filter the
    # disposable scene's selection. No area is Blender's native bounds pivot.
    return next((a for a in areas if a.type == "VIEW_3D"
                 and a.spaces.active.local_view is None
                 and not a.spaces.active.use_local_collections), None)


def _native(context, scene, probe, faces, source, source_matrix, kind, opts, rotation):
    original_scene = context.scene
    scene.tool_settings.transform_pivot_point = original_scene.tool_settings.transform_pivot_point
    cursor = original_scene.cursor.location.copy()
    projection_matrix = source_matrix
    if rotation is not None:
        # 4.3.2 takes upper 3x3 of view rotation × object transform with
        # translations stripped (uvedit_unwrap_ops.cc, uv_map_transform).
        # We deliberately give it a View3D area without a RegionView3D: the
        # operator then uses identity view, and reads this equivalent product.
        world_to_view = rotation.to_matrix().transposed().to_4x4()
        projection_matrix = world_to_view @ source_matrix
        cursor = world_to_view @ cursor
    scene.cursor.location = cursor

    # Material correction is per face. A Mesh copy alone loses OBJECT-linked
    # material overrides; preserve the effective slots in the scratch object.
    for index, slot in enumerate(source.material_slots):
        if slot.link == "OBJECT":
            target = probe.material_slots[index]
            target.link = "OBJECT"
            target.material = slot.material
    if len(probe.material_slots):
        probe.active_material_index = source.active_material_index
    if probe.data.shape_keys is not None:
        probe.active_shape_key_index = source.active_shape_key_index

    area = _view_area(context)
    layer = scene.view_layers[0]
    carrier = bpy.data.objects.new("Web UV Projection Matrix", None)
    try:
        scene.collection.objects.link(carrier)
        # Using matrix_world's usual object setters decomposes and loses
        # shear from parent/nonuniform transforms. Parent inverse is a native
        # full matrix; an identity local transform and identity parent keep it.
        probe.parent = carrier
        probe.matrix_parent_inverse = projection_matrix
        layer.update()
        _require(probe.matrix_world == projection_matrix, "无法保留临时投影对象矩阵")
        with context.temp_override(area=area, region=None, scene=scene, view_layer=layer,
                                   active_object=probe, object=probe):
            _require(context.scene == scene and context.view_layer == layer
                     and context.region_data is None, "无法隔离 Blender 投影视角")
            try:
                _require(bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"},
                         "无法进入临时编辑模式")
                bm = bmesh.from_edit_mesh(probe.data)
                bm.select_history.clear()
                for seq in (bm.faces, bm.edges, bm.verts):
                    for element in seq:
                        element.select = False
                bm.faces.ensure_lookup_table()
                for i in faces:
                    bm.faces[i].select_set(True)
                bm.select_flush_mode()
                _require(tuple(sorted(f.index for f in bm.faces if f.select and not f.hide)) == faces,
                         "临时面选区和请求不一致")
                bmesh.update_edit_mesh(probe.data, loop_triangles=False, destructive=False)
                with context.temp_override(edit_object=probe):
                    operator = getattr(bpy.ops.uv, OPERATORS[kind])
                    _require(operator.poll(), "当前 Blender 无法执行原生 UV 投影")
                    _require(operator(**opts) == {"FINISHED"}, "原生 UV 投影未完成")
            finally:
                if probe.mode == "EDIT":
                    _require(bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"},
                             "无法退出临时编辑模式")
    finally:
        bpy.data.objects.remove(carrier, do_unlink=True)


def native_projection(obj, data, limit, *, uv_metadata, uv_tools, preview=False):
    """Solve only selected original face corners. Preview never edits the source."""
    kind, opts, rotation = _settings(data)
    _require(type(preview) is bool and type(limit) is int and limit > 0, "预览或网格上限无效")
    block = native_projection_block(obj, limit, uv_metadata=uv_metadata, uv_tools=uv_tools)
    _require(block is None, block or "当前网格不可写")
    mesh = obj.data
    name = data["uvMap"]
    _require(type(name) is str and mesh.uv_layers.active.name == name, "活动 UV 图层已失效")
    faces, selected = _selected_corners(mesh, data["ids"], limit)
    signature = uv_tools._signature(mesh)
    _require(all(uv_tools._coord_bounded(x) for co in signature[0] for x in co),
             "原始网格坐标含非有限值或超出范围")
    matrix = obj.matrix_world.copy()
    _require(all(math.isfinite(x) for row in matrix for x in row), "原始变换矩阵无效")
    schema = uv_tools._attribute_schema(mesh)
    before = uv_tools._coordinates(uv_tools._uv_layer(mesh, name))
    pins = uv_tools._pins(mesh, name)
    after = uv_tools._solve_on_copy(mesh, name, faces, kind, signature, pins,
        lambda c, s, o, f, _: _native(c, s, o, f, obj, matrix, kind, opts, rotation))
    _require(len(after) == len(before), "原生 UV 角点数量变化")
    _require(all(before[i] == after[i] for i in range(len(before)) if i not in selected),
             "原生投影修改了未选 UV，未写入")
    # Clipping, exact poles and perpendicular faces can legitimately collapse
    # projected UVs. Do not reject those finite native results as errors.
    changes = [(i, before[i], after[i]) for i in sorted(selected) if before[i] != after[i]]
    _require(obj.data == mesh and obj.matrix_world == matrix and
             uv_tools._signature(mesh) == signature and uv_tools._attribute_schema(mesh) == schema and
             uv_tools._coordinates(uv_tools._uv_layer(mesh, name)) == before and
             uv_tools._pins(mesh, name) == pins, "源网格在投影期间发生变化")
    if changes and not preview:
        uv_tools._write_coordinates(mesh, uv_tools._writable_uv_attribute(mesh, name), changes)
    return {"uvMap": name, "projection": kind, "selectedFaces": len(faces), "changedLoops": len(changes),
            "coordinates": [{"id": i, "uv": list(after[i])} for i in sorted(selected)],
            "preview": preview}
