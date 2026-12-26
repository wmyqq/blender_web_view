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

def _native(context, scene, probe, faces, opts):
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

def smart_project(obj, data, limit, *, uv_metadata, uv_tools, preview=False):
    opts = settings(data)
    need(type(preview) is bool, "预览选项无效")
    need(type(limit) is int and limit > 0, "网格上限无效")
    info = uv_metadata(obj, limit*4)
    need(info["block"] is None and info["active"] == data["uvMap"], "活动 UV 图层已失效")
    mesh = obj.data
    need(obj.is_editable and mesh.is_editable and mesh.users == 1 and
         not obj.hide_select and obj in bpy.context.selectable_objects,
         "当前网格不可写或为共享数据")
    need(uv_tools._shape_limit(mesh, limit), "网格超过当前编辑上限")
    name = data["uvMap"]
    # The source's hidden selection is independent of the scratch BMesh.
    faces, selected, loops_by_face = uv_tools._select_ids(mesh, data["ids"])
    need(all(not mesh.polygons[i].hide for i in faces), "所选包含隐藏面")
    signature = uv_tools._signature(mesh)
    schema = uv_tools._attribute_schema(mesh)
    before = uv_tools._coordinates(uv_tools._uv_layer(mesh, name))
    pins = uv_tools._pins(mesh, name)
    after = uv_tools._solve_on_copy(mesh, name, faces, "SMART_PROJECT", signature, pins,
                                    lambda c,s,o,f,_: _native(c,s,o,f,opts))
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
