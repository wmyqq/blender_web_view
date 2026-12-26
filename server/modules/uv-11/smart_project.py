"""UV-11: run Blender Smart UV Project in a temporary native edit scene.

The caller injects the existing UV-01 metadata reader and UV-02 scratch
utilities. Only coordinates of the selected original corners are copied back.
"""
import math
import bmesh
import bpy

MARGIN_METHODS = ("SCALED", "ADD", "FRACTION")
ROTATE_METHODS = ("AXIS_ALIGNED", "AXIS_ALIGNED_X", "AXIS_ALIGNED_Y")

def need(condition, reason):
    if not condition:
        raise ValueError(reason)

def num(x, lo, hi):
    return type(x) in (int, float) and math.isfinite(x) and lo <= x <= hi

def settings(data):
    keys = {"mode", "ids", "uvMap", "angleLimit", "islandMargin", "areaWeight",
            "marginMethod", "rotateMethod", "correctAspect", "scaleToBounds"}
    need(isinstance(data, dict) and set(data) == keys and data["mode"] == "f",
         "智能 UV 投影参数无效")
    need(num(data["angleLimit"], 0, 90) and num(data["islandMargin"], 0, 1)
         and num(data["areaWeight"], 0, 1), "智能 UV 投影数值超出原生范围")
    need(data["marginMethod"] in MARGIN_METHODS and data["rotateMethod"] in ROTATE_METHODS
         and type(data["correctAspect"]) is bool and type(data["scaleToBounds"]) is bool,
         "智能 UV 投影选项无效")
    return dict(angle_limit=math.radians(data["angleLimit"]), island_margin=data["islandMargin"],
                area_weight=data["areaWeight"], margin_method=data["marginMethod"],
                rotate_method=data["rotateMethod"], correct_aspect=data["correctAspect"],
                scale_to_bounds=data["scaleToBounds"])

def _native(context, scene, probe, faces, opts, source):
    # Mesh.copy retains DATA-linked materials but not per-object overrides.
    # Native Smart Project gets the aspect ratio from the active face's
    # material image, so keep the same effective slots in the scratch object.
    for index, slot in enumerate(source.material_slots):
        if slot.link == "OBJECT":
            target = probe.material_slots[index]
            target.link = "OBJECT"
            target.material = slot.material
    if len(probe.material_slots):
        probe.active_material_index = source.active_material_index
    if probe.data.shape_keys is not None:
        probe.active_shape_key_index = source.active_shape_key_index

    layer = scene.view_layers[0]
    with context.temp_override(scene=scene, view_layer=layer, active_object=probe, object=probe):
        try:
            need(bpy.ops.object.mode_set(mode="EDIT") == {"FINISHED"}, "无法进入临时编辑模式")
            bm = bmesh.from_edit_mesh(probe.data)
            for seq in (bm.faces, bm.edges, bm.verts):
                for element in seq:
                    element.select = False
            bm.faces.ensure_lookup_table()
            for i in faces:
                bm.faces[i].select_set(True)
            bm.select_flush_mode()
            need(tuple(sorted(f.index for f in bm.faces if f.select and not f.hide)) == faces,
                 "原生临时面选区不一致")
            bmesh.update_edit_mesh(probe.data, loop_triangles=False, destructive=False)
            with context.temp_override(edit_object=probe):
                need(bpy.ops.uv.smart_project.poll(), "当前 Blender 无法运行智能 UV 投影")
                need(bpy.ops.uv.smart_project(**opts) == {"FINISHED"}, "原生智能 UV 投影未完成")
        finally:
            if probe.mode == "EDIT":
                need(bpy.ops.object.mode_set(mode="OBJECT") == {"FINISHED"}, "无法退出临时编辑模式")

def smart_project_block(obj, limit, *, uv_metadata, uv_tools):
    """Original UV write preflight, independent of UV-02 unwrap restrictions."""
    info = uv_metadata(obj, limit * 4)
    if info["block"] is not None:
        return info["block"]
    if info["active"] is None:
        return "网格没有已有的活动 UV 图层"
    mesh = obj.data
    if (not obj.is_editable or not mesh.is_editable or mesh.users != 1
            or obj.library is not None or mesh.library is not None
            or obj.override_library is not None or mesh.override_library is not None
            or obj.hide_select or obj not in bpy.context.selectable_objects):
        return "当前网格不可写或为共享数据"
    if not uv_tools._shape_limit(mesh, limit):
        return "网格超过当前编辑上限"
    # Hidden elements can remain in the mesh, provided the selected faces
    # aren't hidden and the attribute schema is valid.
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
    # The general scene mesh cap already bounds the face and loop counts.
    # Unlike unwrap, native projection doesn't require a fixed 2k-face/12k-loop subset.
    need(isinstance(raw, list) and 1 <= len(raw) <= limit
         and all(type(i) is int and 0 <= i < len(mesh.polygons) for i in raw)
         and len(set(raw)) == len(raw), "请选择不同的有效面")
    ids = tuple(sorted(raw))
    face_loops = []
    for i in ids:
        p = mesh.polygons[i]
        need(not p.hide, "所选包含隐藏面")
        need(len(set(p.vertices)) == len(p.vertices) >= 3,
             "选区包含退化面")
        corners = tuple(p.loop_indices)
        need(len(corners) == len(p.vertices)
             and all(0 <= j < len(mesh.loops) for j in corners), "原始网格的面角索引无效")
        face_loops.append(corners)
    selected = {j for corners in face_loops for j in corners}
    need(len(selected) == sum(map(len, face_loops)) and len(selected) <= limit*4,
         "UV 角点索引重叠或超过网格上限")
    return ids, selected, face_loops


def smart_project(obj, data, limit, *, uv_metadata, uv_tools, preview=False):
    opts = settings(data)
    need(type(preview) is bool, "预览选项无效")
    need(type(limit) is int and limit > 0, "网格上限无效")
    block = smart_project_block(obj, limit, uv_metadata=uv_metadata, uv_tools=uv_tools)
    need(block is None, block or "当前网格不可写")
    mesh = obj.data
    name = data["uvMap"]
    need(mesh.uv_layers.active.name == name, "活动 UV 图层已失效")
    faces, selected, loops_by_face = _selection(mesh, data["ids"], limit)
    signature = uv_tools._signature(mesh)
    schema = uv_tools._attribute_schema(mesh)
    before = uv_tools._coordinates(uv_tools._uv_layer(mesh, name))
    pins = uv_tools._pins(mesh, name)
    after = uv_tools._solve_on_copy(mesh, name, faces, "SMART_PROJECT", signature, pins,
                                    lambda c,s,o,f,_: _native(c,s,o,f,opts,obj))
    # Smart Project is a fresh projection, so native selected pins may move.
    # Preserve original pin/selection flags, and never write unselected UVs.
    need(len(after) == len(before), "原生 UV 角点数量变化")
    changes = [(i, before[i], after[i]) for i in sorted(selected) if before[i] != after[i]]
    need(all(before[i] == after[i] for i in range(len(before)) if i not in selected),
         "原生投影修改了未选 UV，未写入")
    need(all(uv_tools._usable_uv_polygon(after, ids) for ids in loops_by_face),
         "原生投影包含退化 UV 面，未写入")
    need(obj.data == mesh and uv_tools._signature(mesh) == signature and
         uv_tools._attribute_schema(mesh) == schema and
         uv_tools._coordinates(uv_tools._uv_layer(mesh, name)) == before and
         uv_tools._pins(mesh, name) == pins, "源网格在投影期间改变")
    if not preview and changes:
        uv_tools._write_coordinates(mesh, uv_tools._writable_uv_attribute(mesh, name), changes)
    return {"uvMap": name, "selectedFaces": len(faces), "changedLoops": len(changes),
            "coordinates": [{"id": i, "uv": list(after[i])} for i in sorted(selected)],
            "preview": preview}
