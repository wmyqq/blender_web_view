"""UV-15: headless Project from View for the actual web viewport.

Blender's 4.3.2 Project from View requires a populated RegionView3D. The
background worker projects with the supplied viewport matrices instead of
overriding Blender's cached UI matrices. Native per-material aspect factors
are measured using the same Blender UV correction on disposable test faces.

Formula references: Blender 4.3.2 BLI_uvproject_from_view/_ortho and
uv_from_view_exec, uv_map_rotation_matrix_ex, uv_map_clip_correct.
"""
import math
import struct

import bpy
from mathutils import Matrix, Vector


_FIELDS = {"mode", "ids", "uvMap", "orthographic", "cameraBounds",
           "correctAspect", "clipToBounds", "scaleToBounds", "view"}
_VIEW_FIELDS = {"kind", "width", "height", "viewMatrix", "projectionMatrix"}
_BOOLEAN_FIELDS = ("orthographic", "cameraBounds", "correctAspect", "clipToBounds", "scaleToBounds")
_CLIP_W_MIN = 1e-5
# Wide symmetric samples isolate the scale from the 0.5 UV pivot while
# keeping the samples exactly representable and the native face normals finite.
_ASPECT_SAMPLE = 2.0 ** 24


def _require(ok, message):
    if not ok:
        raise ValueError(message)


def _f32(value):
    try:
        result = struct.unpack("=f", struct.pack("=f", value))[0]
    except (OverflowError, struct.error) as error:
        raise ValueError("投影数值超出 Blender Float32 范围，未写入") from error
    _require(math.isfinite(result), "投影出现非有限值，未写入")
    return result


def _matrix(values):
    _require(type(values) is list and len(values) == 16 and
             all(type(x) in (int, float) and -3.4028234663852886e38 <= x <= 3.4028234663852886e38
                 for x in values), "视角矩阵必须为有限的 4×4 行优先矩阵")
    return Matrix([values[i:i + 4] for i in range(0, 16, 4)])


def _settings(data):
    _require(type(data) is dict and set(data) == _FIELDS and data["mode"] == "f",
             "从视角投影参数无效，仅支持面选择模式")
    _require(all(type(data[key]) is bool for key in _BOOLEAN_FIELDS),
             "从视角投影的开关参数无效")
    view = data["view"]
    _require(type(view) is dict and set(view) == _VIEW_FIELDS and
             view["kind"] in ("ORTHO", "PERSP"), "缺少实际正交或透视建模视角")
    width, height = view["width"], view["height"]
    _require(all(type(n) is int and 0 < n <= 2**24 for n in (width, height)), "视口尺寸无效")
    v, p = _matrix(view["viewMatrix"]), _matrix(view["projectionMatrix"])
    # 3D orbit views are rigid Blender-world -> camera-local transforms.
    # Preserve off-center projection terms instead of rebuilding the lens.
    rotation = v.to_3x3()
    rows = [rotation[i] for i in range(3)]
    close = lambda a, b: abs(a - b) <= 2e-6
    _require(tuple(v[3]) == (0, 0, 0, 1) and
             all(close(rows[i].dot(rows[j]), i == j) for i in range(3) for j in range(3)) and
             close(rotation.determinant(), 1), "视角矩阵不是有效的刚性相机变换")
    expected_w = (0, 0, 0, 1) if view["kind"] == "ORTHO" else (0, 0, -1, 0)
    _require(tuple(p[3]) == expected_w and p[0][0] > 0 and p[1][1] > 0 and
             close((p[0][0] / p[1][1]) * (width / height), 1.0),
             "投影矩阵类型或宽高比与当前视口不一致")
    # Camera Bounds is an RNA option, but Blender ignores it in non-camera
    # viewport projection (the Bounds menu preset is scaleToBounds).
    return v, p, width, height


def project_from_view_block(obj, limit, *, uv_metadata, uv_tools):
    info = uv_metadata(obj, limit * 4)
    if info["block"] is not None:
        return info["block"]
    if info["active"] is None:
        return "网格没有已有的活动 UV 图层"
    mesh = obj.data
    if (obj.mode != "OBJECT" or not obj.is_editable or not mesh.is_editable or mesh.users != 1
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


def _selection(mesh, raw, limit):
    _require(type(raw) is list and 1 <= len(raw) <= limit and
             all(type(i) is int and 0 <= i < len(mesh.polygons) for i in raw) and
             len(set(raw)) == len(raw), "请选择不同的有效面")
    faces, selected = tuple(sorted(raw)), set()
    for index in faces:
        face = mesh.polygons[index]
        _require(not face.hide, "所选包含隐藏面")
        corners = tuple(face.loop_indices)
        _require(len(corners) == len(face.vertices) == len(set(face.vertices)) >= 3 and
                 all(0 <= corner < len(mesh.loops) and corner not in selected for corner in corners),
                 "原始网格面或角点无效")
        selected.update(corners)
    return faces, selected


def _ortho_matrix(view, world):
    # Explicit "Orthographic" projects in world units, independently of lens,
    # zoom, and view translation. Honor the native single-object offset and
    # use the same float32 rotations (including near-axis sine/cosine).
    rv = view.copy()
    rv.translation = (0, 0, 0)
    ob = world.copy()
    ob.translation = -world.translation
    ob[3][3] = 0
    angle = lambda degrees: _f32(_f32(_f32(math.pi) * degrees) / 180.0)
    rz, rx = angle(180.0), angle(90.0)
    cz, sz = _f32(math.cos(rz)), _f32(math.sin(rz))
    cx, sx = _f32(math.cos(rx)), _f32(math.sin(rx))
    side = Matrix(((cz, sz, 0, 0), (-sz, cz, 0, 0), (0, 0, 1, 0), (0, 0, 0, 0)))
    up = Matrix(((1, 0, 0, 0), (0, cx, sx, 0), (0, -sx, cx, 0), (0, 0, 0, 0)))
    return ((up @ side) @ rv) @ ob


def _projector(view, projection, width, height, world, orthographic):
    if orthographic:
        transform = _ortho_matrix(view, world)

        def project(co):
            point = transform @ Vector((*co, 1.0))
            return _f32(-point.x), _f32(point.z)

        return project

    # Regions of either aspect are projected inside a centered square whose
    # side equals the longer region dimension, not stretched to fill [0,1]^2.
    combined = projection @ view
    square = max(width, height)
    padding = ((square - width) * .5, (square - height) * .5)
    half = (width * .5, height * .5)

    def project(co):
        clip = combined @ (world @ Vector((*co, 1.0)))
        _require(all(math.isfinite(x) for x in clip), "顶点投影出现非有限值，未写入")
        divide = abs(clip.w) > _CLIP_W_MIN
        xy = []
        for i in range(2):
            scaled = _f32(half[i] * clip[i])
            pix = _f32(half[i] + (_f32(scaled / clip.w) if divide else scaled))
            xy.append(_f32(_f32(padding[i] + pix) / square))
        return tuple(xy)

    return project


def _native_aspect_factors(materials):
    """Use real Blender texture selection and its per-face UV correction."""
    if not materials:
        return {}
    context = bpy.context
    scene = mesh = probe = None
    try:
        scene = bpy.data.scenes.new("Web UV View Aspect Scratch")
        mesh = bpy.data.meshes.new("Web UV View Aspect Scratch")
        coords, faces = [], []
        s = _ASPECT_SAMPLE
        for _ in materials:
            start = len(coords)
            coords.extend(((-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)))
            faces.append(tuple(range(start, start + 4)))
        mesh.from_pydata(coords, [], faces)
        for i, material in enumerate(materials):
            mesh.materials.append(material)
            mesh.polygons[i].material_index = i
            mesh.polygons[i].select = True
        mesh.uv_layers.new(name="UVMap")
        probe = bpy.data.objects.new("Web UV View Aspect Scratch", mesh)
        scene.collection.objects.link(probe)
        layer = scene.view_layers[0]
        layer.objects.active = probe
        probe.select_set(True, view_layer=layer)
        scene.tool_settings.mesh_select_mode = (False, False, True)
        scene.tool_settings.use_uv_select_sync = True
        with context.temp_override(scene=scene, view_layer=layer, active_object=probe,
                                   object=probe, area=None, region=None):
            try:
                _require(bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}, "无法读取临时材质纵横比")
                with context.temp_override(edit_object=probe, objects_in_mode_unique_data=[probe],
                                           objects_in_mode=[probe], selected_objects=[probe]):
                    _require(bpy.ops.mesh.select_all(action="SELECT") == {"FINISHED"},
                             "无法建立临时材质采样")
                    _require(bpy.ops.uv.cube_project(cube_size=1.0, correct_aspect=True,
                                                     clip_to_bounds=False, scale_to_bounds=False)
                             == {"FINISHED"}, "Blender 无法读取原生图像纵横比")
            finally:
                if probe.mode == "EDIT":
                    _require(bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"},
                             "无法退出临时材质编辑模式")
        uv_layer = mesh.uv_layers.active
        _require(uv_layer is not None and len(uv_layer.uv) == 4 * len(materials),
                 "原生材质采样角点数量无效")
        out = {}
        for i, material in enumerate(materials):
            corners = [tuple(uv_layer.uv[j].vector) for j in mesh.polygons[i].loop_indices]
            pair = tuple(_f32((max(p[d] for p in corners) - min(p[d] for p in corners)) / (2 * s))
                         for d in range(2))
            _require(all(0 < f <= 1 for f in pair) and 1.0 in pair,
                     "原生材质比例采样无效")
            out[material] = pair
        return out
    finally:
        if probe is not None:
            bpy.data.objects.remove(probe, do_unlink=True)
        if mesh is not None:
            bpy.data.meshes.remove(mesh)
        if scene is not None:
            bpy.data.scenes.remove(scene)


def _correct_pair(uv, factors):
    result = []
    for value, factor in zip(uv, factors):
        result.append(value if factor == 1.0 else
                      _f32(_f32(value * factor) + _f32(.5 - _f32(.5 * factor))))
    return tuple(result)


def _post_bounds(values, scale, clip):
    if scale:
        minima = tuple(min(uv[d] for uv in values.values()) for d in range(2))
        spans = tuple(_f32(max(uv[d] for uv in values.values()) - minima[d]) for d in range(2))
        factors = tuple(_f32(1 / span) if span > 0.0 else span for span in spans)
        return {idx: tuple(_f32(_f32(x - least) * factor)
                           for x, least, factor in zip(uv, minima, factors))
                for idx, uv in values.items()}
    if clip:
        return {idx: tuple(max(0.0, min(1.0, x)) for x in uv) for idx, uv in values.items()}
    return values


def project_from_view(obj, data, limit, *, uv_metadata, uv_tools, preview=False):
    """Project the selected source corners, commit only after complete validation."""
    _require(type(preview) is bool and type(limit) is int and limit > 0, "预览或网格上限无效")
    view, projection, width, height = _settings(data)
    block = project_from_view_block(obj, limit, uv_metadata=uv_metadata, uv_tools=uv_tools)
    _require(block is None, block or "当前网格不可写")
    mesh, name = obj.data, data["uvMap"]
    _require(type(name) is str and mesh.uv_layers.active.name == name, "活动 UV 图层已失效")
    faces, selected = _selection(mesh, data["ids"], limit)
    signature = uv_tools._signature(mesh)
    schema = uv_tools._attribute_schema(mesh)
    before = uv_tools._coordinates(uv_tools._uv_layer(mesh, name))
    pins = uv_tools._pins(mesh, name)
    world = obj.matrix_world.copy()
    _require(all(math.isfinite(x) for row in world for x in row) and tuple(world[3]) == (0, 0, 0, 1),
             "原始对象变换无效")
    key = obj.active_shape_key
    source = key.data if key else mesh.vertices
    _require(len(source) == len(mesh.vertices), "活动形态键的顶点数已失效")
    material_slots = tuple(slot.material for slot in obj.material_slots)
    used_materials = {}
    if data["correctAspect"]:
        for idx in faces:
            slot = mesh.polygons[idx].material_index
            if 0 <= slot < len(material_slots):
                material = material_slots[slot]
                if material is not None and material.use_nodes and material.node_tree is not None:
                    used_materials[slot] = material

    project = _projector(view, projection, width, height, world, data["orthographic"])
    projected = {}
    for corner in selected:
        vertex = mesh.loops[corner].vertex_index
        if vertex not in projected:
            co = source[vertex].co
            _require(all(uv_tools._coord_bounded(x) for x in co), "原始顶点坐标无效或超过上限")
            projected[vertex] = project(co)
    native_aspects = _native_aspect_factors(tuple(dict.fromkeys(used_materials.values())))
    values = {}
    for idx in faces:
        face = mesh.polygons[idx]
        correction = native_aspects.get(used_materials.get(face.material_index), (1.0, 1.0))
        for corner in face.loop_indices:
            values[corner] = _correct_pair(projected[mesh.loops[corner].vertex_index], correction)
    values = _post_bounds(values, data["scaleToBounds"], data["clipToBounds"])
    _require(all(uv_tools._coord_bounded(x) for uv in values.values() for x in uv),
             "结果 UV 坐标超出存档范围，未写入")
    _require(obj.data == mesh and obj.matrix_world == world and obj.active_shape_key == key and
             tuple(slot.material for slot in obj.material_slots) == material_slots and
             uv_tools._signature(mesh) == signature and uv_tools._attribute_schema(mesh) == schema and
             uv_tools._coordinates(uv_tools._uv_layer(mesh, name)) == before and
             uv_tools._pins(mesh, name) == pins, "源网格或其活动属性在投影期间发生变化")
    changes = [(corner, before[corner], values[corner]) for corner in sorted(selected)
               if before[corner] != values[corner]]
    if changes and not preview:
        uv_tools._write_coordinates(mesh, uv_tools._writable_uv_attribute(mesh, name), changes)
    return {"uvMap": name, "viewKind": data["view"]["kind"], "orthographic": data["orthographic"],
            "selectedFaces": len(faces), "changedLoops": len(changes),
            "coordinates": [{"id": idx, "uv": list(values[idx])} for idx in sorted(selected)],
            "preview": preview}
