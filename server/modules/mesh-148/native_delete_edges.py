"""MESH-148 strict native selected-edge deletion leaf."""
from collections import Counter
import bpy
import bmesh
_MAX_SELECTION = 2000

def _need(value, message):
    if not value: raise ValueError("原生 Delete Edges：" + message)
def _counts(mesh): return len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)
def _coords(mesh): return [tuple(float(value) for value in vertex.co) for vertex in mesh.vertices]
def _edge_pairs(mesh): return [tuple(sorted(int(index) for index in edge.vertices)) for edge in mesh.edges]
def _selection(mesh): return {"v": [element.index for element in mesh.vertices if element.select], "e": [element.index for element in mesh.edges if element.select], "f": [element.index for element in mesh.polygons if element.select]}
def _hidden(mesh): return {"v": [element.index for element in mesh.vertices if element.hide], "e": [element.index for element in mesh.edges if element.hide], "f": [element.index for element in mesh.polygons if element.hide]}
def _material_slots(mesh): return [slot.name if slot else None for slot in mesh.materials]
def _uv_names(mesh): return [layer.name for layer in mesh.uv_layers]
def _face_uv_records(mesh):
    state=[]
    for polygon in mesh.polygons:
        layers=[]
        for layer in mesh.uv_layers:
            corners=[]
            for loop_index in polygon.loop_indices:
                vertex_index=mesh.loops[loop_index].vertex_index
                uv=tuple(round(float(value),8) for value in layer.data[loop_index].uv)
                corners.append((int(vertex_index),uv))
            layers.append(tuple(sorted(corners)))
        state.append((tuple(sorted(int(index) for index in polygon.vertices)),tuple(layers)))
    return state
def _face_uv_state(mesh): return sorted(_face_uv_records(mesh))
def _face_material_records(mesh): return [(tuple(sorted(int(index) for index in polygon.vertices)),int(polygon.material_index)) for polygon in mesh.polygons]
def _face_material_state(mesh): return sorted(_face_material_records(mesh))
def _face_edge_keys(mesh, polygon): return {tuple(sorted(int(index) for index in pair)) for pair in polygon.edge_keys}

def _validate(ob,data,*,editable,selectable,limit):
    _need(ob is not None and ob.type=="MESH" and ob.mode=="OBJECT" and not ob.data.is_editmode and editable(ob) and selectable and ob.visible_get() and not ob.hide_select,"需要可见、可选的本地网格对象")
    mesh=ob.data
    _need(not mesh.has_custom_normals and not mesh.shape_keys,"自定义法线或形态键尚不支持")
    _need(not any(mod.show_viewport for mod in ob.modifiers),"带活动视口修改器暂不支持")
    _need(max(len(mesh.vertices),len(mesh.edges),len(mesh.polygons))<=limit and len(mesh.loops)<=limit*4,"网格超过编辑上限")
    _need(isinstance(data,dict) and set(data)=={"edge_ids"},"需要 edge_ids")
    ids=data["edge_ids"]
    _need(isinstance(ids,list) and 1<=len(ids)<=_MAX_SELECTION and len(ids)==len(set(ids)) and all(type(index) is int and 0<=index<len(mesh.edges) for index in ids),"边选择已失效")
    _need(not any(_hidden(mesh).values()),"含隐藏元素的网格暂不支持")
    _need(all(not mesh.edges[index].hide for index in ids),"选中边隐藏")
    return mesh,list(ids)

def apply_delete_edges(ob,data,*,editable=lambda _:True,selectable=True,limit=30000):
    """Delete selected edges with native ``mesh.delete(EDGE)`` only."""
    mesh,ids=_validate(ob,data,editable=editable,selectable=selectable,limit=limit)
    before_counts=_counts(mesh); before_coords=_coords(mesh); before_edges=_edge_pairs(mesh)
    before_faces=[tuple(sorted(int(index) for index in polygon.vertices)) for polygon in mesh.polygons]
    before_face_edges=[_face_edge_keys(mesh,polygon) for polygon in mesh.polygons]
    before_hidden=_hidden(mesh); before_uv_names=_uv_names(mesh); before_uv_records=_face_uv_records(mesh)
    before_material_slots=_material_slots(mesh); before_material_records=_face_material_records(mesh)
    selected_keys=[before_edges[index] for index in ids]; selected_key_set=set(selected_keys)
    removed_face_ids=[index for index,face_edges in enumerate(before_face_edges) if face_edges.intersection(selected_key_set)]
    removed_set=set(removed_face_ids)
    surviving_faces=[face for index,face in enumerate(before_faces) if index not in removed_set]
    surviving_uv=[state for index,state in enumerate(before_uv_records) if index not in removed_set]
    surviving_material=[state for index,state in enumerate(before_material_records) if index not in removed_set]
    bpy.context.view_layer.objects.active=ob; ob.select_set(True)
    try:
        _need("FINISHED" in bpy.ops.object.mode_set(mode="EDIT"),"无法进入编辑模式")
        bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
        bm=bmesh.from_edit_mesh(mesh); bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
        for element in bm.verts: element.select_set(False)
        for element in bm.edges: element.select_set(False)
        for element in bm.faces: element.select_set(False)
        for index in ids: bm.edges[index].select_set(True)
        bmesh.update_edit_mesh(mesh,destructive=False)
        result=bpy.ops.mesh.delete(type="EDGE")
        _need("FINISHED" in result,"Blender 原生 EDGE 删除未完成")
        _need("FINISHED" in bpy.ops.object.mode_set(mode="OBJECT"),"无法结束编辑模式")
    except Exception:
        if ob.mode!="OBJECT": bpy.ops.object.mode_set(mode="OBJECT")
        raise
    mesh.update(); after_counts=_counts(mesh); after_coords=_coords(mesh); after_edges=_edge_pairs(mesh); after_hidden=_hidden(mesh)
    after_uv_names=_uv_names(mesh); after_uv=_face_uv_state(mesh); after_material_slots=_material_slots(mesh); after_material=_face_material_state(mesh)
    expected_edges=Counter(before_edges)
    for edge_key in selected_keys:
        expected_edges[edge_key]-=1
        if expected_edges[edge_key]<=0: del expected_edges[edge_key]
    _need(after_counts[0]==before_counts[0],"删除边改变了顶点计数")
    _need(Counter(after_edges)==expected_edges,"删除边后的边拓扑不匹配")
    _need(after_counts[2]==before_counts[2]-len(removed_face_ids),"删除边后的面计数不匹配")
    _need(after_counts[3]==before_counts[3]-sum(len(before_faces[index]) for index in removed_face_ids),"删除边后的循环计数不匹配")
    _need(after_coords==before_coords,"删除边意外改变了顶点坐标"); _need(after_hidden==before_hidden,"删除边意外改变了隐藏状态")
    _need(after_uv_names==before_uv_names,"删除边意外改变了 UV 图层"); _need(after_uv==sorted(surviving_uv),"删除边意外改写了剩余 UV")
    _need(after_material_slots==before_material_slots,"删除边意外改变了材质槽"); _need(after_material==sorted(surviving_material),"删除边意外改写了剩余材质索引")
    _need(sorted(tuple(sorted(polygon.vertices)) for polygon in mesh.polygons)==sorted(surviving_faces),"删除边后的剩余面拓扑不匹配")
    return {"edge_ids":ids,"selected_edge_keys":selected_keys,"removed_face_ids":removed_face_ids,"removed_loops":sum(len(before_faces[index]) for index in removed_face_ids),"before_counts":list(before_counts),"after_counts":list(after_counts),"remaining_faces":[tuple(sorted(int(index) for index in polygon.vertices)) for polygon in mesh.polygons],"uv_layers":after_uv_names,"material_slots":after_material_slots,"selection":_selection(mesh)}
