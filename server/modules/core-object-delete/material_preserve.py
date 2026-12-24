"""CORE14 unreleased, explicit exclusive simple material Fake User preservation only.

Native oracle observed first/second save retention on 4.3.2 and 5.3.1;
the production predicates and transactions require separate actual proof.
Unknown native material RNA properties are intentionally fail-closed.
Never import a destructive orphan policy or mutate any unrelated material.
"""
import hashlib
from object_delete import (_ownership, _survivors, _scene_stamp, _id_graph,
                           _mesh_digest, _valid_name, MAX_CELLS)
import bpy
import math
from individual_extrude import local_id, capture_attrs, roles

MAX_MATERIALS=64
MAX_IDS=4096
MAX_RELATIONS=16384
SCALARS={'BOOLEAN','INT','FLOAT','STRING','ENUM'}
SOCKETS={'VALUE','RGBA','VECTOR','SHADER','INT','BOOLEAN'}

def need(ok,msg):
    if not ok:raise ValueError("CORE14 独占材质保留："+msg)

def key(value):
    return None if value is None else (value.as_pointer(),value.name_full)

def ident(value):
    return (value.bl_rna.identifier,value.name_full,value.library.filepath if value.library else '')

def id_props(owner):
    try:return tuple(owner.keys())
    except (AttributeError,TypeError):return ()

def plain_id(value):
    return (value is not None and local_id(value) and not value.asset_data and
            not getattr(value,'animation_data',None) and not id_props(value))

def primitive(x):
    if type(x) is str:
        need(len(x.encode('utf-8'))<=4096,"材质字符串超过核验预算");return x
    if type(x) in (bool,int):return x
    if type(x) is float:
        need(math.isfinite(x),"材质参数非有限数");return x
    if isinstance(x,bpy.types.ID):
        raise ValueError("CORE14 独占材质保留：不允许 ID 类型的材质参数")
    if isinstance(x,set):
        need(all(isinstance(v,str)for v in x),"未知枚举参数");return tuple(sorted(x))
    try:
        vals=list(x)
    except TypeError:
        raise ValueError("CORE14 独占材质保留：未知材质参数类型") from None
    need(len(vals)<=32 and all(type(v) in (bool,int,float,str)for v in vals),"未知向量参数")
    return tuple(primitive(v) for v in vals)

def scalar_stamp(owner,*,permitted=(),collections=(),pointers=()):
    """All writable scalar/color/vector values, not unstable cache data."""
    rows=[]
    for prop in owner.bl_rna.properties:
        name=prop.identifier
        if name=='rna_type':continue
        if prop.type in SCALARS and not prop.is_readonly:
            rows.append((name,primitive(getattr(owner,name))))
        elif prop.type=='POINTER':
            if name in pointers:continue
            value=getattr(owner,name)
            if name=="library_weak_reference":
                # Actual 5.3 factory material has nonempty origin metadata;
                # no origin loss or path normalization is supported.
                need(value is None,"材质存在原生库来源弱引用，暂不允许删除")
                continue
            if isinstance(value,bpy.types.ID):
                need(any(value==p for p in permitted),"材质或节点仍引用外部 ID")
            else:
                need(value is None,"遇到未支持的复杂材质指针 "+owner.bl_rna.identifier+"."+name)
        elif prop.type=='COLLECTION' and name not in collections:
            need(len(getattr(owner,name))==0,"遇到未支持的复杂材质列表 "+owner.bl_rna.identifier+"."+name)
    return tuple(rows)

def socket_stamp(socket,tree):
    need(socket.type in SOCKETS and not id_props(socket),"未知节点插槽或自定义属性")
    # RNA default_value is scalar/colour/vector on these sockets; shader
    # sockets have no value. Any actual ID pointer is refused.
    value=getattr(socket,'default_value',None)
    return (socket.bl_idname,socket.identifier,socket.name,
            None if value is None else primitive(value),
            scalar_stamp(socket,permitted=(tree,),collections=('links',),pointers=('node',)))

# Only observed exact Linux 5.3.1 simple Principled panel state, not an
# arbitrary collection exemption. Every scalar value remains in node stamp.
PANEL_IDS=(9,11,18,25,29,35,39,42)
def panel_stamp(node):
    if bpy.app.version!=(5,3,1):
        return None
    need(hasattr(node,"panel_states"),"5.3.1 节点面板属性不匹配")
    panels=tuple(node.panel_states)
    if node.bl_idname=="ShaderNodeOutputMaterial":
        need(not panels,"输出节点含未核验的面板状态")
        return ()
    need(node.bl_idname=="ShaderNodeBsdfPrincipled" and len(panels)==len(PANEL_IDS),
         "Principled 面板数量不匹配")
    rows=[]
    for item,expected in zip(panels,PANEL_IDS):
        need(item.bl_rna.identifier=="NodePanelState" and
             {p.identifier for p in item.bl_rna.properties if p.identifier!="rna_type"}=={"identifier","is_collapsed"}
             and type(item.identifier) is int and item.identifier==expected
             and type(item.is_collapsed) is bool and item.is_collapsed is True,
             "Principled 面板状态超出实测范围")
        rows.append((item.identifier,item.is_collapsed))
    return tuple(rows)

def tree_stamp(mat,tree):
    need(tree is not None and tree.bl_idname=='ShaderNodeTree' and tree.is_embedded_data and
         tree.library is None and tree.override_library is None and not tree.animation_data and not id_props(tree),
         "仅支持材质自有、无动画及自定义属性的内嵌着色器树")
    nodes=list(tree.nodes);links=list(tree.links)
    need(len(nodes)==2 and len(links)==1 and sorted(n.bl_idname for n in nodes)==
         ['ShaderNodeBsdfPrincipled','ShaderNodeOutputMaterial'],"仅支持两个原生默认 Principled/Output 节点")
    bs=next(n for n in nodes if n.bl_idname=='ShaderNodeBsdfPrincipled')
    out=next(n for n in nodes if n.bl_idname=='ShaderNodeOutputMaterial')
    link=links[0]
    need(out.is_active_output and out.target=='ALL' and link.is_valid and not link.is_muted and
         link.from_node==bs and link.to_node==out and link.from_socket.identifier=='BSDF' and
         link.to_socket.identifier=='Surface',"仅支持 BSDF 到活动 Surface 输出的直接连接")
    need(not getattr(tree,'interface',None) or len(tree.interface.items_tree)==0,"不支持自定义节点接口")
    nrows=[]
    for node in sorted(nodes,key=lambda n:n.name):
        need(node.parent is None and not node.mute and not id_props(node),"不支持节点父级、静音或自定义 ID 属性")
        need(len(node.inputs)<=64 and len(node.outputs)<=16,"节点插槽超过核验预算")
        panels=panel_stamp(node)
        collections=('inputs','outputs','internal_links')+(('panel_states',) if bpy.app.version==(5,3,1) else ())
        nrows.append((node.name,node.bl_idname,panels,
                      scalar_stamp(node,permitted=(tree,),collections=collections),
                      tuple(socket_stamp(s,tree)for s in node.inputs),
                      tuple(socket_stamp(s,tree)for s in node.outputs)))
    return (tree.name_full,scalar_stamp(tree,permitted=(tree,mat),collections=('nodes','links'),
                                       pointers=('interface','preview')),
            tuple(nrows),(bs.name,link.from_socket.identifier,out.name,link.to_socket.identifier),
            tree.nodes.active.name if tree.nodes.active else None)

def material_stamp(mat):
    need(plain_id(mat) and not mat.is_grease_pencil,"仅支持普通本地无资产、动画及 ID 属性的材质")
    tree=mat.node_tree
    need(not mat.use_nodes or tree is not None,"无法核验启用的着色器")
    permitted=(mat,) if tree is None else (mat,tree)
    # 4.3.2 actual witness: Material.lineart is native bounded scalar RNA;
    # reading Material.cycles lazily creates a 'cycles' custom ID property.
    # The draft already refuses all existing custom properties. Certify the
    # absence of persisted Cycles settings without EVER reading that pointer.
    before=id_props(mat)
    lineart=getattr(mat,'lineart',None)
    need(lineart is not None and lineart.bl_rna.identifier=='MaterialLineArt',"无法核验原生线稿参数")
    lineart_values=scalar_stamp(lineart,permitted=(mat,))
    values=tuple((n,v) for n,v in scalar_stamp(mat,permitted=permitted,pointers=('preview','lineart','cycles')) if n != 'use_fake_user')
    tree_values=None if tree is None else tree_stamp(mat,tree)
    need(id_props(mat)==before==(),"只读材质核验不得创建自定义属性")
    return (mat.name_full,values,lineart_values,'cycles_idprops_absent',tree_values)

def palette_stamp():
    need(len(bpy.data.materials)<=MAX_MATERIALS,"项目材质超过核验预算")
    return tuple(sorted((m.name_full,m.use_fake_user,getattr(m,"use_extra_user",False),material_stamp(m))for m in bpy.data.materials))

def simple_slots(obj,mat):
    need(obj.type=='MESH' and len(obj.data.materials)==1 and obj.data.materials[0]==mat and
         len(obj.material_slots)==1 and obj.material_slots[0].link=='DATA' and
         obj.material_slots[0].material==mat and all(f.material_index==0 for f in obj.data.polygons),
         "仅支持单个原生 DATA 关联的同一材质槽")

def outgoing_guard(mat,users):
    tree=mat.node_tree;allowed={mat} if tree is None else {mat,tree}
    candidates=set(users)
    for item in tuple(candidates):
        for name in ('node_tree','shape_keys'):
            embedded=getattr(item,name,None)
            if isinstance(embedded,bpy.types.ID):candidates.add(embedded)
    need(len(candidates)<=MAX_IDS,"项目引用超出核验预算")
    for owner in allowed:
        for value in candidates:
            # Both native reports are checked, not inferred by name. Only the
            # exact owning embedded node-tree relation may exist internally.
            if owner in users.get(value,()) or owner.user_of_id(value):
                need(value in allowed and owner.user_of_id(value)<=1,"材质或树具有其他原生 ID 引用")
    if tree is not None:
        need(not (set(users.get(tree,()))-allowed),"内嵌节点树具有外部所有者")

POLICY = "PRESERVE_FAKE_USER"


def _semantic_graph(users, removed, material, count, fake):
    # Native map contains ordinary IDs, not the self-owned embedded trees in
    # the witnessed factory and synthetic scenes. Fail on any ambiguous
    # type/name/library key; embedded trees are certified within each Material.
    need(len(users) <= MAX_IDS, "项目原生 ID 超过核验预算")
    result, count_links = {}, 0
    for value, owners in users.items():
        identity = ident(value)
        if identity in removed:
            continue
        need(identity not in result, "原生 ID 重开身份不唯一")
        links = tuple(sorted((ident(owner), owner.user_of_id(value)) for owner in owners if ident(owner) not in removed))
        count_links += len(links)
        need(count_links <= MAX_RELATIONS, "项目原生引用超过核验预算")
        result[identity] = (count, fake, links) if identity == material else (value.users, value.use_fake_user, links)
    return result


def _normalized_live_graph(users, removed, material, count, fake):
    result = _id_graph(users, removed)
    need(material in result, "独占材质未出现在原生用户图")
    result[material] = (count, fake, result[material][2])
    return result


def _expected_palette(palette, name):
    return tuple((n, True if n == name else fake, extra, stamp) for n, fake, extra, stamp in palette)


CAMERA_COMPAT_FLOATS=("fisheye_fov","fisheye_lens","latitude_min","latitude_max",
                      "longitude_min","longitude_max","fisheye_polynomial_k0",
                      "fisheye_polynomial_k1","fisheye_polynomial_k2",
                      "fisheye_polynomial_k3","fisheye_polynomial_k4")
def camera_compat_stamp(data):
    keys=tuple(data.keys())
    if bpy.app.version!=(4,3,2):
        need(not keys,"其它运行时相机含未核验的用户 ID 属性")
        return ()
    need(keys==("cycles",),"4.3.2 相机仅接受已实测的原生兼容属性组")
    group=data.get("cycles")
    need(type(group).__name__=="IDPropertyGroup" and
         set(group.keys())=={"panorama_type",*CAMERA_COMPAT_FLOATS},
         "4.3.2 相机兼容属性 schema 不匹配")
    enum=data.bl_rna.properties["panorama_type"]
    values={item.identifier:item.value for item in enum.enum_items}
    active=values.get(data.panorama_type)
    need(type(active) is int and type(group["panorama_type"]) is int and group["panorama_type"]==active,
         "相机兼容全景属性不匹配")
    out=[("panorama_type",active)]
    for name in CAMERA_COMPAT_FLOATS:
        value=group[name]
        need(type(value) is float and math.isfinite(value) and value==getattr(data,name),
             "相机兼容属性值不匹配 "+name)
        out.append((name,value))
    return tuple(out)

def _archive_signature(exclude=None):
    # Stable semantic scene stamp across actual .blend reopen. Original raw
    # cage/attrs are included, without evaluated nodes or pointer identities.
    scene, layer = bpy.context.scene, bpy.context.view_layer
    rows, cells = [], 0
    for obj in sorted(layer.objects, key=lambda o: o.name_full):
        if obj.name_full == exclude:
            continue
        data, raw = obj.data, None
        if obj.type == "MESH":
            m = data
            cells += 3 * len(m.vertices) + 2 * len(m.edges) + 3 * len(m.loops)
            cells += 4 * sum(len(a.data) for a in m.attributes)
            need(cells <= MAX_CELLS, "重开原始网格核验超过预算")
            raw = (tuple((tuple(v.co), v.select, v.hide) for v in m.vertices),
                   tuple((tuple(e.vertices), e.select, e.hide, e.use_seam, e.use_edge_sharp) for e in m.edges),
                   tuple((tuple(f.vertices), f.loop_start, f.loop_total, f.material_index,
                          f.use_smooth, f.select, f.hide) for f in m.polygons),
                   tuple((l.vertex_index, l.edge_index) for l in m.loops),
                   tuple(ident(mat) if mat else None for mat in m.materials),
                   tuple((slot.link, ident(slot.material) if slot.material else None) for slot in obj.material_slots),
                   capture_attrs(m), roles(m))
        elif obj.type in {"CAMERA", "LIGHT"}:
            # Only writable scalar RNA; don't read lazy render-engine pointer
            # settings. Known ordinary camera/light native data is included.
            raw = (tuple((prop.identifier, primitive(getattr(data, prop.identifier)))
                         for prop in data.bl_rna.properties
                         if prop.type in SCALARS and not prop.is_readonly),
                   camera_compat_stamp(data) if obj.type=="CAMERA" else ())
        else:
            need(False, "独占材质草稿仅处理普通网格、相机和灯光")
        matrix = tuple(tuple(row) for row in obj.matrix_world)
        need(all(math.isfinite(x) for row in matrix for x in row), "无法核验其他对象变换")
        rows.append((obj.name_full, obj.type, ident(data) if data else None, matrix,
                     obj.parent.name_full if obj.parent else None,
                     tuple(sorted(c.name_full for c in obj.users_collection)),
                     obj.select_get(view_layer=layer), obj.hide_get(view_layer=layer),
                     obj.hide_viewport, obj.hide_render, obj.hide_select,
                     tuple((m.name, m.type) for m in obj.modifiers),
                     tuple((c.name, c.type) for c in obj.constraints), raw))
    active = layer.objects.active
    return (scene.name_full, scene.frame_current, scene.frame_subframe,
            tuple(scene.cursor.location), tuple(scene.cursor.rotation_euler),
            scene.camera.name_full if scene.camera else None,
            scene.tool_settings.transform_pivot_point,
            active.name_full if active and active.name_full != exclude else None,
            tuple(sorted(o.name_full for o in layer.objects
                         if o.name_full != exclude and o.select_get(view_layer=layer))),
            tuple(sorted((c.name_full, tuple(sorted(o.name_full for o in c.objects if o.name_full != exclude)),
                          tuple(sorted(n.name_full for n in c.children))) for c in bpy.data.collections)),
            tuple(sorted(o.name_full for o in scene.collection.objects if o.name_full != exclude)),
            tuple(sorted(c.name_full for c in scene.collection.children)), tuple(rows))


def _plan(obj, *, editable, limit):
    scene, layer, collection, mesh, users = _ownership(
        obj, editable=editable, limit=limit, _exclusive_material_draft=True)
    # Narrow initial startup-Cube scope: reject any opaque surviving object
    # data, hierarchy, animation, modifiers, or custom ID records rather than
    # certifying a partial post-save graph for unsupported content.
    for other in scene.objects:
        if other == obj:
            continue
        need(other.type in {"MESH", "CAMERA", "LIGHT"} and local_id(other) and
             other.data is not None and local_id(other.data) and
             not any((other.parent, len(other.children), len(other.modifiers), len(other.constraints),
                      other.animation_data, getattr(other.data, "animation_data", None),
                      other.asset_data, other.data.asset_data, list(other.keys()),
                      list(other.data.keys()) if other.type!="CAMERA" else (),
                      other.instance_collection, other.is_instancer, other.rigid_body, other.rigid_body_constraint,
                      len(other.particle_systems))) and other.instance_type == "NONE",
             "其它对象含未核验的数据、层级、修改器、动画或自定义属性")
        if other.type=="CAMERA":
            camera_compat_stamp(other.data)
    mat = mesh.materials[0]
    need(mat is not None, "仅支持单个非空 DATA 材质槽")
    simple_slots(obj, mat)
    need(plain_id(mat) and _valid_name(mat.name_full) and not mat.use_fake_user and
         not getattr(mat, "use_extra_user", False), "仅支持未设 Fake User 的普通本地独占材质")
    need(users.get(mat) == {mesh} and mesh.user_of_id(mat) == 1 and mat.users == 1,
         "仅支持恰有目标网格一个真实用户的独占材质")
    stamp = material_stamp(mat)
    outgoing_guard(mat, users)
    # Other materials must also be certifiable; never silently drop an orphan
    # or opaque library ID on the native save/reopen path.
    palette = palette_stamp()
    target_key, mesh_key, material_key = key(obj), key(mesh), key(mat)
    removed = {target_key, mesh_key}
    semantic_removed = {ident(obj), ident(mesh)}
    before = _survivors(scene, layer, target_key, limit)
    stamp_scene = _scene_stamp(scene, layer)
    archive = _archive_signature(obj.name_full)
    graph_all = _id_graph(users, set())
    graph_after = _normalized_live_graph(users, removed, material_key, 1, True)
    graph_semantic = _semantic_graph(users, semantic_removed, ident(mat), 1, True)
    # User's consent binds the exact stable live original, not guessed names.
    # Pointer identities deliberately invalidate a changed worker generation.
    # Sorted records avoid dictionary insertion order during repeated probes.
    digest = hashlib.sha256(repr((target_key, mesh_key, material_key, key(collection),
                                  _mesh_digest(mesh), tuple(tuple(row) for row in obj.matrix_world),
                                  palette, tuple(sorted(graph_all.items())), before, stamp_scene,
                                  archive)).encode("utf-8")).hexdigest()
    return {"object": obj, "mesh": mesh, "material": mat, "collection": collection,
            "scene": scene, "layer": layer, "materialStamp": stamp, "palette": palette,
            "targetKey": target_key, "meshKey": mesh_key, "materialKey": material_key,
            "removed": removed, "semanticRemoved": semantic_removed, "materialId": ident(mat),
            "before": before, "stampScene": stamp_scene, "archive": archive, "graphAll": graph_all,
            "graphAfter": graph_after, "graphSemantic": graph_semantic, "scopeSignature": digest,
            "targetName": obj.name_full, "meshName": mesh.name_full, "materialName": mat.name_full,
            "collectionName": collection.name_full}


def _remaining(plan):
    obj, layer = plan["object"], plan["layer"]
    active = layer.objects.active
    active_name = active.name_full if active is not None and active != obj else None
    selected = sorted(o.name_full for o in layer.objects if o != obj and o.select_get(view_layer=layer))
    names = sorted(o.name_full for o in layer.objects if o != obj and o.type == "MESH")
    return {"active": active_name, "selected": selected}, active_name if active_name in names else names[0] if names else None


def preflight_preserve_material(obj, data, *, editable, limit):
    need(type(data) is dict and set(data) == {"mode", "selected"} and data["mode"] == "OBJECT"
         and type(data["selected"]) is list and data["selected"] == [obj.name_full],
         "请选择当前单个网格对象")
    plan = _plan(obj, editable=editable, limit=limit)
    selection, expected_mesh = _remaining(plan)
    mesh = plan["mesh"]
    return {"object": plan["targetName"], "data": plan["meshName"], "collection": plan["collectionName"],
            "count": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons)],
            "remainingObjectCount": len(plan["layer"].objects) - 1,
            "nativeSelection": selection, "expectedMesh": expected_mesh,
            "material": {"name": plan["materialName"], "users": 1, "fakeUser": False,
                         "realUsers": 1, "disposition": POLICY},
            "scopeSignature": plan["scopeSignature"]}


def apply_preserve_material(obj, data, *, editable, limit):
    need(type(data) is dict and set(data) == {"mode", "selected", "confirm", "material",
                                             "materialDisposition", "scopeSignature"}
         and data["mode"] == "OBJECT" and type(data["selected"]) is list and data["selected"] == [obj.name_full]
         and data["confirm"] is True and data["materialDisposition"] == POLICY
         and _valid_name(data["material"]) and type(data["scopeSignature"]) is str,
         "未明确确认将此独占材质设置 Fake User，未删除")
    plan = _plan(obj, editable=editable, limit=limit)
    need(data["material"] == plan["materialName"] and data["scopeSignature"] == plan["scopeSignature"],
         "原生材质、对象或项目上下文已改变，未删除")
    scene, layer, mat = plan["scene"], plan["layer"], plan["material"]
    target, mesh_key, mat_key = plan["targetKey"], plan["meshKey"], plan["materialKey"]
    wanted_selection, wanted_mesh = _remaining(plan)
    active = layer.objects.active
    active_key = key(active)
    survivor_selected = {key(o) for o in layer.objects if o != obj and o.select_get(view_layer=layer)}
    # The sole allowed explicit material mutation. No mesh fake user, dummy
    # carrier, material copy, purge or other ID write.
    mat.use_fake_user = True
    users = bpy.data.user_map()
    need(mat.use_fake_user and not getattr(mat, "use_extra_user", False) and mat.users == 2 and
         users.get(mat) == {plan["mesh"]} and plan["mesh"].user_of_id(mat) == 1,
         "Fake User 没有产生已核验的精确用户计数，未提交")
    expected = dict(plan["graphAll"])
    expected[mat_key] = (2, True, expected[mat_key][2])
    need(_id_graph(users, set()) == expected and palette_stamp() == _expected_palette(plan["palette"], plan["materialName"]),
         "设置 Fake User 改变了其它数据，未提交")
    outgoing_guard(mat, users)
    for other in layer.objects:
        if other.select_get(view_layer=layer):
            other.select_set(False, view_layer=layer)
    obj.select_set(True, view_layer=layer)
    layer.objects.active = obj
    need({key(o) for o in layer.objects if o.select_get(view_layer=layer)} == {target}
         and key(layer.objects.active) == target
         and {key(o) for o in bpy.context.selected_editable_objects} == {target},
         "无法隔离原生删除选区，未提交")
    need(bpy.ops.object.delete(use_global=False, confirm=False) == {"FINISHED"}, "Blender 未完成删除")
    # Never dereference removed obj/mesh RNA. Only retained names/keys.
    need(bpy.data.objects.get(plan["targetName"]) is None and
         all(key(o) != target for o in scene.objects) and all(key(o) != target for o in layer.objects),
         "目标未完全从原生场景删除")
    for other in layer.objects:
        wanted = key(other) in survivor_selected
        if other.select_get(view_layer=layer) != wanted:
            other.select_set(wanted, view_layer=layer)
    layer.objects.active = active if active_key != target else None
    layer.update()
    need(_survivors(scene, layer, target, limit) == plan["before"],
         "其它对象或原始网格属性发生变化，未提交")
    before = plan["stampScene"]
    expected_collections = tuple((c, tuple(k for k in objects if k != target), children)
                                 for c, objects, children in before[7])
    expected_scene = before[:7] + (expected_collections,) + before[8:10] + (active_key if active_key != target else None,)
    need(_scene_stamp(scene, layer) == expected_scene and _archive_signature() == plan["archive"],
         "场景、集合、游标或原生选择发生意外变化，未提交")
    after_users = bpy.data.user_map()
    surviving_mat = bpy.data.materials.get(plan["materialName"])
    need(surviving_mat is not None and key(surviving_mat) == mat_key and surviving_mat.use_fake_user
         and material_stamp(surviving_mat) == plan["materialStamp"]
         and palette_stamp() == _expected_palette(plan["palette"], plan["materialName"]),
         "独占材质身份或参数变化，未提交")
    remaining_mesh = bpy.data.meshes.get(plan["meshName"])
    # Native deletion can leave a zero-user original mesh in memory. Only
    # normalize that single exact owner edge; the final archive must omit it.
    owners = set()
    if remaining_mesh is not None:
        need(key(remaining_mesh) == mesh_key and remaining_mesh.users == 0 and not remaining_mesh.use_fake_user
             and len(remaining_mesh.materials) == 1 and remaining_mesh.materials[0] == surviving_mat
             and remaining_mesh.user_of_id(surviving_mat) == 1, "孤立专用网格关系变化")
        owners.add(remaining_mesh)
    need(after_users.get(surviving_mat, set()) == owners and surviving_mat.users == 1 + len(owners),
         "Fake User 或原生材质实际用户关系异常")
    outgoing_guard(surviving_mat, after_users)
    need(_normalized_live_graph(after_users, plan["removed"], mat_key, 1, True) == plan["graphAfter"],
         "其它原生 ID 或用户关系变化，未提交")
    need(_semantic_graph(after_users, plan["semanticRemoved"], plan["materialId"], 1, True) == plan["graphSemantic"],
         "原生语义用户图改变，未提交")
    # Return a plain reopen certificate: no stale RNA wrappers or pointer keys.
    archive = {k: plan[k] for k in ("targetName", "meshName", "materialName", "materialId",
        "materialStamp", "palette", "semanticRemoved", "graphSemantic", "archive")}
    receipt = {"object": plan["targetName"], "data": plan["meshName"], "collection": plan["collectionName"],
               "remainingObjectCount": len(layer.objects), "material": {"name": plan["materialName"],
               "disposition": POLICY, "fakeUser": True, "retainedNow": True, "realUsers": 0, "persistent": True}}
    return receipt, wanted_selection, wanted_mesh, archive


def verify_preserved_archive(plan):
    need(bpy.data.objects.get(plan["targetName"]) is None and
         bpy.data.meshes.get(plan["meshName"]) is None and bpy.context.mode == "OBJECT",
         "重开后目标对象或专用网格仍存在，未提交")
    mat = bpy.data.materials.get(plan["materialName"])
    users = bpy.data.user_map()
    need(mat is not None and ident(mat) == plan["materialId"] and mat.use_fake_user
         and not getattr(mat, "use_extra_user", False) and mat.users == 1
         and not users.get(mat, set()) and material_stamp(mat) == plan["materialStamp"],
         "重开后独占 Fake User 材质或节点参数变化，未提交")
    outgoing_guard(mat, users)
    need(palette_stamp() == _expected_palette(plan["palette"], plan["materialName"])
         and _archive_signature() == plan["archive"]
         and _semantic_graph(users, plan["semanticRemoved"], plan["materialId"], 1, True) == plan["graphSemantic"],
         "重开后其它材质、对象或原生 ID 发生变化，未提交")
