"""Unreleased, fail-closed native object deletion draft. No UI activation.

The web selection is not native Blender selection. Only an explicit confirmed
singleton can authorize this isolated native operator; existing archive rollback
owns all failures. Ownership predicates must be witnessed on real Blender
before release. No orphan purge, global deletion, data conversion or fake users.
"""
import bpy
import math
import hashlib

from individual_extrude import local_id, capture_attrs, roles

MAX_OBJECTS = 128
MAX_COLLECTIONS = 64
MAX_IDS = 4096
MAX_RELATIONS = 16384
MAX_CELLS = 1_000_000


def need(ok, msg):
    if not ok:
        raise ValueError(msg)


def key(value):
    return None if value is None else (value.as_pointer(), value.name_full)


def _valid_name(value):
    return (type(value) is str and 0 < len(value.encode("utf-8")) <= 63
            and all(ord(c) >= 32 and ord(c) != 127 for c in value))


def _users_record(target, users, owner):
    # The owner must be the exact known structural ID and the native map and
    # counted occurrences must agree. A second edge from the same owner (e.g.
    # custom pointer property) is NOT permitted merely because the set matches.
    return (users.get(target) == {owner} and target.users == 1
            and owner.user_of_id(target) == 1)


def _id_graph(users, removed):
    # Native global survivor ID inventory, user counts and user occurrence
    # map. Filter only target object+its exclusive mesh; no other ID loss
    # or relationship changes are tolerated. Bounded and never serialized.
    need(len(users) <= MAX_IDS, "项目原生 ID 关系超过删除核验预算")
    graph, relations = {}, 0
    for value, owners in users.items():
        ident = key(value)
        if ident in removed:
            continue
        filtered = tuple(sorted((key(owner), owner.user_of_id(value)) for owner in owners
                                if key(owner) not in removed))
        relations += len(filtered)
        need(relations <= MAX_RELATIONS, "项目原生引用超过删除核验预算")
        graph[ident] = (value.users, value.use_fake_user, filtered)
    return graph


def _check_explicit_references(ids, targets):
    # Defense in depth for native pointer sockets/properties (including the
    # shader Texture Coordinate object) and nested ID properties. Never rely
    # on name matching; these are actual ID identities.
    budget = 0
    def visit(value, depth=0):
        nonlocal budget
        budget += 1
        need(budget <= MAX_RELATIONS and depth <= 16, "自定义原生引用超过删除核验预算")
        if isinstance(value, bpy.types.ID):
            need(value not in targets, "原生自定义属性或节点仍引用目标，未删除")
        elif isinstance(value, (list, tuple)):
            for child in value:
                visit(child, depth + 1)
        elif hasattr(value, "values"):
            for child in value.values():
                visit(child, depth + 1)
    def properties(owner):
        try:
            items = tuple(owner.items())
        except (AttributeError, TypeError):
            # RNA types without ID property support have no items.
            return
        for _, value in items:
            visit(value)
    trees = {v for v in ids if isinstance(v, bpy.types.NodeTree)}
    for value in ids:
        properties(value)
        if isinstance(value, bpy.types.Object):
            for modifier in value.modifiers:
                properties(modifier)
    visited = set()
    while trees:
        tree = trees.pop()
        if tree in visited:
            continue
        visited.add(tree)
        for node in tree.nodes:
            visit(None)
            properties(node)
            for prop in node.bl_rna.properties:
                if prop.type == "POINTER" and prop.identifier != "rna_type":
                    value = getattr(node, prop.identifier)
                    visit(value)
                    if isinstance(value, bpy.types.NodeTree) and value not in visited:
                        trees.add(value)
            for socket in (*node.inputs, *node.outputs):
                visit(getattr(socket, "default_value", None))
        interface = getattr(tree, "interface", None)
        if interface is not None:
            for item in interface.items_tree:
                visit(getattr(item, "default_value", None))


def _ownership(obj, *, editable, limit, _exclusive_material_draft=False):
    context = bpy.context
    scene, layer = context.scene, context.view_layer
    need(obj is not None and obj.type == "MESH" and obj.data is not None
         and _valid_name(obj.name) and bpy.data.objects.get(obj.name) == obj
         and layer.objects.get(obj.name) == obj and obj in context.selectable_objects,
         "仅支持当前视图层可选的单个原始网格对象")
    mesh = obj.data
    need(context.mode == "OBJECT" and obj.mode == "OBJECT" and not mesh.is_editmode
         and editable(obj) and local_id(obj) and local_id(mesh)
         and obj.visible_get(view_layer=layer) and not obj.hide_select
         and not obj.hide_get(view_layer=layer) and not obj.hide_viewport,
         "仅支持可见、可选、不共享的本地物体模式网格")
    need(not any((obj.parent, len(obj.children), len(obj.constraints), len(obj.modifiers),
                  obj.animation_data, mesh.animation_data, obj.rigid_body,
                  obj.rigid_body_constraint, len(obj.particle_systems), obj.instance_collection,
                  obj.is_instancer, obj.use_fake_user, mesh.use_fake_user,
                  obj.asset_data, mesh.asset_data, list(obj.keys()), list(mesh.keys())))
         and obj.instance_type == "NONE" and not mesh.shape_keys,
         "暂不支持层级、约束、修改器、动画、实例、资产或自定义 ID 属性")
    # The ordinary CORE13 call still uses exactly its zero-slot predicate.
    # Only CORE14's private separate preserve operator supplies this internal
    # flag, and independently certifies the exclusive material before a write.
    if _exclusive_material_draft:
        need(len(mesh.materials) == len(obj.material_slots) == 1,
             "独占材质保留仅支持单个材质槽")
    else:
        need(len(mesh.materials) == 0 and len(obj.material_slots) == 0,
             "首版拒绝带材质槽的目标：尚未核验专用材质的孤立存档行为")
    need(max(len(mesh.vertices), len(mesh.edges), len(mesh.polygons)) <= limit
         and len(mesh.loops) <= limit * 4,
         "目标网格超过删除核验上限")
    need(len(bpy.data.scenes) == 1 and len(scene.view_layers) == 1
         and len(bpy.data.objects) <= MAX_OBJECTS
         and len(bpy.data.collections) <= MAX_COLLECTIONS
         and len(bpy.data.meshes) <= MAX_OBJECTS
         and not scene.animation_data and not list(scene.keys()),
         "首版仅支持小型、单场景单视图层且无场景自定义引用的项目")
    # This narrow scope intentionally excludes off-scene objects and
    # animation drivers whose by-name references are not a direct ID-user edge.
    need(set(bpy.data.objects) == set(scene.objects)
         and all(not (o.animation_data and len(o.animation_data.drivers))
                 and not (o.data and getattr(o.data, "animation_data", None)
                          and len(o.data.animation_data.drivers))
                 for o in bpy.data.objects),
         "暂不支持跨场景对象或含驱动器的项目")
    need(len(obj.users_collection) == 1 and tuple(obj.users_scene) == (scene,),
         "对象必须只属于当前场景的一处集合")
    collection = obj.users_collection[0]
    master = scene.collection
    need(collection != master and local_id(collection)
         and collection in master.children[:]
         and not list(collection.keys())
         and not any(collection in c.children[:] for c in bpy.data.collections),
         "首版仅支持当前场景根集合的直接独立子集合")
    # Fail closed on any other incoming reference, including a hidden or
    # unselected Boolean cutter, collection instancing, or owner property.
    users = bpy.data.user_map()
    need(len(users) <= MAX_IDS, "项目原生 ID 关系超过删除核验预算")
    # Drivers can use named lookups rather than a direct pointer edge.
    # Refuse any driver-bearing ordinary or known embedded ID in this
    # bounded first version, even if the driver appears unrelated.
    ids = set(users)
    for value in tuple(ids):
        for attr in ("node_tree", "shape_keys"):
            embedded = getattr(value, attr, None)
            if isinstance(embedded, bpy.types.ID):
                ids.add(embedded)
    need(len(ids) <= MAX_IDS and all(
         not (getattr(v, "animation_data", None) and len(v.animation_data.drivers))
         for v in ids), "暂不支持含驱动器或复杂原生 ID 关系的项目")
    # Exact observed original 4.3.2 and 5.3.1 scene/view-layer structural relationships.
    # Scene also reports one non-counted Base-like object reference, and two
    # collection occurrences (the master child and view-layer occurrence).
    # No generic allowlist: any additional owner or counted occurrence fails.
    # Context previously proved single scene/layer/direct child and no custom
    # Scene/Collection ID properties. Other native versions need their own proof.
    need(bpy.app.version in ((4, 3, 2), (5, 3, 1)), "当前 Blender 版本的对象关系尚未核验")
    need(users.get(obj) == {collection, scene} and obj.users == 1
         and collection.user_of_id(obj) == 1 and scene.user_of_id(obj) == 1
         and _users_record(mesh, users, obj),
         "对象或网格仍被其他原生 ID 引用，未删除")
    need(users.get(collection) == {scene} and collection.users == 1
         and master.user_of_id(collection) == 1 and scene.user_of_id(collection) == 2,
         "集合仍被其他原生 ID 引用或无法证明唯一结构链接，未删除")
    _check_explicit_references(ids, {obj, mesh, collection})
    return scene, layer, collection, mesh, users


def _digest(value):
    return hashlib.sha256(repr(value).encode("utf-8")).hexdigest()


def _mesh_digest(mesh):
    # No changes to surviving mesh data; exact coordinates, indices,
    # native attrs/roles and flags read from original raw cage.
    return _digest((
        tuple((tuple(v.co), v.select, v.hide) for v in mesh.vertices),
        tuple((tuple(e.vertices), e.select, e.hide, e.use_seam, e.use_edge_sharp) for e in mesh.edges),
        tuple((tuple(p.vertices), p.loop_start, p.loop_total, p.material_index,
               p.use_smooth, p.select, p.hide) for p in mesh.polygons),
        tuple((l.vertex_index, l.edge_index) for l in mesh.loops),
        tuple(key(m) for m in mesh.materials),
        capture_attrs(mesh), roles(mesh),
    ))


def _survivors(scene, layer, target_key, limit):
    # Restrict the independent certificate to small original meshes. Reject
    # rather than skip geometry/attrs whose exact surviving state cannot be read.
    mesh_digests, rows, cells = {}, {}, 0
    for obj in bpy.data.objects:
        identity = key(obj)
        if identity == target_key:
            continue
        data = obj.data
        if obj.type == "MESH":
            need(data is not None and max(len(data.vertices), len(data.edges), len(data.polygons)) <= limit
                 and len(data.loops) <= limit * 4, "其他网格超过删除核验上限")
            if key(data) not in mesh_digests:
                cells += 3 * len(data.vertices) + 2 * len(data.edges) + 3 * len(data.loops)
                cells += 4 * sum(len(a.data) for a in data.attributes)
                need(cells <= MAX_CELLS, "其他网格属性超过删除核验预算")
                mesh_digests[key(data)] = _mesh_digest(data)
        matrix = tuple(tuple(row) for row in obj.matrix_world)
        need(all(math.isfinite(x) for row in matrix for x in row),
             "无法核验其他对象的变换")
        rows[identity] = (obj.type, key(data), matrix, key(obj.parent),
                          tuple(sorted(key(c) for c in obj.users_collection)),
                          obj.hide_get(view_layer=layer), obj.hide_viewport, obj.hide_render,
                          obj.hide_select, obj.select_get(view_layer=layer),
                          tuple((s.name, s.type) for s in obj.modifiers),
                          tuple((c.name, c.type) for c in obj.constraints))
    return rows, mesh_digests


def _scene_stamp(scene, layer):
    return (key(scene), scene.frame_current, scene.frame_subframe,
            tuple(scene.cursor.location), tuple(scene.cursor.rotation_euler),
            key(scene.camera), scene.tool_settings.transform_pivot_point,
            tuple(sorted((key(c), tuple(sorted(key(o) for o in c.objects)),
                          tuple(sorted(key(x) for x in c.children))) for c in bpy.data.collections)),
            tuple(sorted(key(o) for o in scene.collection.objects)),
            tuple(sorted(key(c) for c in scene.collection.children)),
            key(layer.objects.active))


def _validate_request(obj, data):
    need(isinstance(data, dict) and set(data) == {"mode", "selected", "confirm"}
         and data["mode"] == "OBJECT" and type(data["selected"]) is list
         and data["selected"] == [obj.name] and data["confirm"] is True,
         "未明确确认当前选中的一个网格对象，未删除")


def preflight_object_delete(obj, data, *, editable, limit):
    # Strict read-only preflight; never selects the native object or invokes
    # deletion. Confirm repeats all dependency/certificate checks independently.
    need(isinstance(data, dict) and set(data) == {"mode", "selected"}
         and data["mode"] == "OBJECT" and type(data["selected"]) is list
         and data["selected"] == [obj.name], "请选择当前单个原始网格对象")
    scene, layer, collection, mesh, users = _ownership(obj, editable=editable, limit=limit)
    target = key(obj)
    _survivors(scene, layer, target, limit)
    _id_graph(users, {target, key(mesh)})
    active = layer.objects.active
    native_active = active.name if active is not None and active != obj else None
    remaining = sorted(o.name for o in layer.objects if o != obj and o.type == "MESH")
    expected_mesh = (native_active if native_active in remaining else remaining[0] if remaining else None)
    return {"object":obj.name,"data":mesh.name,"collection":collection.name,
            "count":[len(mesh.vertices),len(mesh.edges),len(mesh.polygons)],
            "remainingObjectCount":len(layer.objects)-1,
            "nativeSelection":{"active":native_active,
                               "selected":sorted(o.name for o in layer.objects if o!=obj and o.select_get(view_layer=layer))},
            "expectedMesh":expected_mesh}


def apply_object_delete(obj, data, *, editable, limit):
    _validate_request(obj, data)
    scene, layer, collection, mesh, users = _ownership(obj, editable=editable, limit=limit)
    target, mesh_id, owner = key(obj), key(mesh), key(collection)
    target_name, mesh_name, owner_name = obj.name, mesh.name, collection.name
    before = _survivors(scene, layer, target, limit)
    graph = _id_graph(users, {target, mesh_id})
    stamp = _scene_stamp(scene, layer)
    active = layer.objects.active
    active_key = key(active)
    survivor_selected = {key(o) for o in layer.objects if o != obj and o.select_get(view_layer=layer)}
    # Browser selection does not replace archive selection. Isolate the exact
    # requested target for this one native call, prove native singleton.
    for other in layer.objects:
        if other.select_get(view_layer=layer):
            other.select_set(False, view_layer=layer)
    obj.select_set(True, view_layer=layer)
    layer.objects.active = obj
    need({key(o) for o in layer.objects if o.select_get(view_layer=layer)} == {target}
         and key(layer.objects.active) == target
         and {key(o) for o in bpy.context.selected_editable_objects} == {target},
         "无法隔离原生删除选区，未删除")
    need(bpy.ops.object.delete(use_global=False, confirm=False) == {"FINISHED"},
         "Blender 未完成删除")
    # Invalidated object RNA must never be dereferenced after delete.
    need(all(key(o) != target for o in bpy.data.objects)
         and bpy.data.objects.get(target_name) is None
         and all(key(o) != target for o in scene.objects)
         and all(key(o) != target for o in layer.objects),
         "目标未完全从原生场景删除")
    for other in layer.objects:
        want = key(other) in survivor_selected
        if other.select_get(view_layer=layer) != want:
            other.select_set(want, view_layer=layer)
    layer.objects.active = active if active_key != target else None
    layer.update()
    need(_survivors(scene, layer, target, limit) == before,
         "其他对象或原始网格属性发生变化，未保存")
    after = _scene_stamp(scene, layer)
    expected_collections = tuple((c, tuple(k for k in objects if k != target), children)
                                 for c, objects, children in stamp[7])
    expected = stamp[:7] + (expected_collections,) + stamp[8:10] + (active_key if active_key != target else None,)
    need(after == expected,
         "场景、集合、游标或原生活动对象发生意外变化，未保存")
    need(_id_graph(bpy.data.user_map(), {target, mesh_id}) == graph,
         "其他原生数据块或用户关系发生变化，未保存")
    # Native object delete may leave its exclusive unused mesh in memory.
    # Do not force purge, assign a fake user or change unrelated datablocks.
    remaining_mesh = bpy.data.meshes.get(mesh_name)
    need(remaining_mesh is None or (key(remaining_mesh) == mesh_id and remaining_mesh.users == 0),
         "删除对象后的原始网格关系异常，未保存")
    need(bpy.data.collections.get(owner_name) is not None and key(bpy.data.collections[owner_name]) == owner,
         "原集合发生变化，未保存")
    active_survivor = layer.objects.active
    expected_selection = {"active": active_survivor.name if active_survivor else None,
                          "selected": sorted(o.name for o in layer.objects if o.select_get(view_layer=layer))}
    mesh_names = sorted(o.name for o in layer.objects if o.type == "MESH")
    expected_mesh = (active_survivor.name if active_survivor and active_survivor.type == "MESH"
                     else mesh_names[0] if mesh_names else None)
    return ({"object": target_name, "data": mesh_name, "collection": owner_name,
             "remainingObjectCount": len(layer.objects)}, expected_selection, expected_mesh)
