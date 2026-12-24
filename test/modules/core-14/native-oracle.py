"""Native-only disposable witness for explicit material disposition. UNRUN.
Never imports Blender Link, never touches the caller's source archive.
Usage (within unique temporary dir):
  blender -b --factory-startup -Y -t 1 --python-exit-code 17 --python this.py -- factory source.blend
  blender -b source.blend -Y -t 1 --python-exit-code 17 --python this.py -- inspect original.json Cube Material
  blender -b source.blend -Y -t 1 --python-exit-code 17 --python this.py -- delete preserve first.blend Cube Material
  blender -b first.blend -Y -t 1 --python-exit-code 17 --python this.py -- inspect first.json Cube Material
  blender -b first.blend -Y -t 1 --python-exit-code 17 --python this.py -- resave second.blend
  blender -b second.blend -Y -t 1 --python-exit-code 17 --python this.py -- inspect second.json Cube Material
  Repeat from source with 'orphan' and different outputs. For actual production
  HTTP later run these same native inspections on downloaded .blend.
"""
import bpy
import json
import hashlib
import math
import sys
from pathlib import Path


def require(ok, msg):
    if not ok:
        raise RuntimeError(msg)


def outpath(raw):
    p = Path(raw).resolve()
    require(not p.exists(), "Refuse to overwrite any witness/source path")
    require(p.parent.is_dir(), "Use an existing dedicated temporary directory")
    source = bpy.data.filepath
    require(not source or p != Path(source).resolve(), "Refuse to overwrite opened source")
    return p


def source_hash():
    if bpy.data.filepath and Path(bpy.data.filepath).is_file():
        source = Path(bpy.data.filepath).resolve()
        return source, hashlib.sha256(source.read_bytes()).hexdigest()
    return None, None


def check_source(stamp):
    p, digest = stamp
    require(p is None or hashlib.sha256(p.read_bytes()).hexdigest() == digest,
            "Opened source archive changed")


def save(raw):
    p = outpath(raw)
    bpy.context.preferences.filepaths.save_version = 0
    require(bpy.ops.wm.save_as_mainfile(filepath=str(p), compress=True, relative_remap=True)
            == {"FINISHED"}, "Native save failed")
    require(p.is_file() and p.stat().st_size > 0, "Missing native archive")


def identity(value):
    if value is None:
        return None
    # Embedded tree names need owning ID identity to disambiguate.
    owner = getattr(value, "owner_id", None)
    return [value.bl_rna.identifier, value.name_full,
            value.library.filepath if value.library else None,
            [owner.bl_rna.identifier, owner.name_full] if isinstance(owner, bpy.types.ID) and owner != value else None]


def primitive(value):
    if isinstance(value, bpy.types.ID):
        return {"ID": identity(value)}
    if value is None or type(value) in (bool, int, str):
        return value
    if type(value) is float:
        require(math.isfinite(value), "Unexpected non-finite material scalar")
        return value
    if isinstance(value, set):
        return sorted(value)
    try:
        return [primitive(v) for v in value]
    except TypeError as exc:
        raise TypeError("Unexpected native scalar type: " + type(value).__name__) from exc


def scalar(owner):
    # Avoid POINTER access, notably the lazy Material.cycles accessor.
    return {p.identifier: primitive(getattr(owner, p.identifier))
            for p in owner.bl_rna.properties
            if p.type in {"FLOAT", "INT", "BOOLEAN", "ENUM", "STRING"} and not p.is_readonly}


def material_snapshot(mat, users):
    old_props = tuple(mat.keys())
    node_tree = mat.node_tree
    tree = None
    if node_tree:
        tree = {
            "identity": identity(node_tree), "users": node_tree.users,
            "owners": sorted([[identity(o), o.user_of_id(node_tree)]
                              for o in users.get(node_tree, ())], key=repr),
            "scalars": scalar(node_tree),
            "custom_keys": sorted(node_tree.keys()),
            "nodes": {n.name: {"type": n.bl_idname, "scalars": scalar(n),
                       "pointers": {p.identifier: identity(getattr(n, p.identifier))
                                    for p in n.bl_rna.properties
                                    if p.type == "POINTER" and p.identifier != "rna_type"
                                    and isinstance(getattr(n, p.identifier), bpy.types.ID)},
                       "inputs": [[s.identifier, s.type, primitive(getattr(s, "default_value", None))]
                                  for s in n.inputs],
                       "outputs": [[s.identifier, s.type, primitive(getattr(s, "default_value", None))]
                                   for s in n.outputs]}
                      for n in node_tree.nodes},
            "links": sorted([[link.from_node.name, link.from_socket.identifier,
                              link.to_node.name, link.to_socket.identifier] for link in node_tree.links]),
            "active": node_tree.nodes.active.name if node_tree.nodes.active else None,
        }
    candidates = set(users)
    if node_tree:
        candidates.add(node_tree)
    outgoing = [[identity(owner), identity(thing), owner.user_of_id(thing)]
                for owner in ([mat, node_tree] if node_tree else [mat]) for thing in candidates
                if owner in users.get(thing, ()) or owner.user_of_id(thing)]
    # LineArt is small native scalar RNA; never touch mat.cycles.
    lineart = getattr(mat, "lineart", None)
    props = scalar(mat)
    require(tuple(mat.keys()) == old_props, "Inspection created material ID properties")
    return {"identity": identity(mat), "users": mat.users,
            "fake": mat.use_fake_user, "extra": getattr(mat, "use_extra_user", None),
            "owners": sorted([[identity(o), o.user_of_id(mat)] for o in users.get(mat, ())], key=repr),
            "outgoing": sorted(outgoing, key=repr),
            "custom_keys": list(old_props), "scalars": props,
            "lineart": scalar(lineart) if lineart is not None else None,
            "tree": tree}


def graph_snapshot(users):
    # Preserve rows rather than collapsing embedded tree names.
    return sorted([[identity(v), v.users, v.use_fake_user,
                    sorted([[identity(o), o.user_of_id(v)] for o in owners], key=repr)]
                   for v, owners in users.items()], key=repr)


def mesh_snapshot(mesh):
    return {"identity": identity(mesh), "users": mesh.users, "fake": mesh.use_fake_user,
            "vertices": [[list(v.co), v.select, v.hide] for v in mesh.vertices],
            "edges": [[list(e.vertices), e.use_seam, e.use_edge_sharp, e.select, e.hide] for e in mesh.edges],
            "faces": [[list(f.vertices), f.material_index, f.select, f.hide, f.use_smooth] for f in mesh.polygons],
            "uv": [[uv.name, [list(x.uv) for x in uv.data]] for uv in mesh.uv_layers],
            "attributes": [[a.name, a.data_type, a.domain, len(a.data)] for a in mesh.attributes],
            "materials": [identity(m) for m in mesh.materials]}


def inspect(raw, target, mat_name):
    scene, layer = bpy.context.scene, bpy.context.view_layer
    users = bpy.data.user_map()
    ob = bpy.data.objects.get(target)
    mat = bpy.data.materials.get(mat_name)
    incoming = {}
    if ob and ob.type == "MESH":
        collection = ob.users_collection[0] if len(ob.users_collection) == 1 else None
        for item in (ob, ob.data, collection, mat):
            if item is None:
                continue
            incoming[str(identity(item))] = {"users": item.users,
                "owners": sorted([[identity(o), o.user_of_id(item)] for o in users.get(item, ())], key=repr)}
        if collection:
            incoming["collection_structural_occurrences"] = {
                "master": scene.collection.user_of_id(collection),
                "scene": scene.user_of_id(collection)}
    rows = {}
    for obj in sorted(layer.objects, key=lambda o: o.name_full):
        row = {"type": obj.type, "data": identity(obj.data),
               "matrix": [list(r) for r in obj.matrix_world],
               "selected": obj.select_get(view_layer=layer),
               "hidden": obj.hide_get(view_layer=layer),
               "collection": sorted(c.name_full for c in obj.users_collection)}
        if obj.type == "MESH":
            row["mesh"] = mesh_snapshot(obj.data)
            row["slots"] = [[s.link, identity(s.material)] for s in obj.material_slots]
        elif obj.type in {"CAMERA", "LIGHT"}:
            row["native_data"] = scalar(obj.data)
        rows[obj.name_full] = row
    stamp = source_hash()
    snapshot = {"version": list(bpy.app.version), "source_sha256": stamp[1],
                "target": target, "material_name": mat_name, "objects": rows,
                "incoming": incoming, "graph": graph_snapshot(users),
                "materials": {m.name_full: material_snapshot(m, users) for m in bpy.data.materials},
                "target_material_present": mat is not None,
                "meshes": sorted(m.name_full for m in bpy.data.meshes),
                "scene": scene.name_full, "camera": scene.camera.name_full if scene.camera else None,
                "active": layer.objects.active.name_full if layer.objects.active else None,
                "cursor": list(scene.cursor.location), "frame": [scene.frame_current, scene.frame_subframe],
                "collections": {c.name_full: sorted(o.name_full for o in c.objects)
                                for c in bpy.data.collections}}
    check_source(stamp)
    outpath(raw).write_text(json.dumps(snapshot, indent=2, ensure_ascii=False, sort_keys=True),
                            encoding="utf-8")


def native_delete(disposition, raw, target, mat_name):
    require(disposition in {"preserve", "orphan"}, "Explicit witness policy required")
    stamp = source_hash()
    require(stamp[0] is not None, "Must open existing witness source archive")
    scene = bpy.context.scene
    layer = bpy.context.view_layer
    ob = layer.objects.get(target)
    require(ob is not None and ob.type == "MESH" and bpy.context.mode == "OBJECT",
            "Fixture needs actual local mesh target")
    mesh = ob.data
    mat = bpy.data.materials.get(mat_name)
    require(mat is not None and len(mesh.materials) == len(ob.material_slots) == 1 and
            mesh.materials[0] == mat and ob.material_slots[0].link == "DATA" and
            ob.material_slots[0].material == mat, "Unexpected source material slot")
    users = bpy.data.user_map()
    require(users.get(mat) == {mesh} and mesh.user_of_id(mat) == 1 and mat.users == 1
            and not mat.use_fake_user and not getattr(mat, "use_extra_user", False),
            "Fixture is not a genuinely exclusive material source")
    selected = {o.name_full for o in layer.objects if o != ob and o.select_get(view_layer=layer)}
    active = layer.objects.active
    active_name = active.name_full if active and active != ob else None
    # Oracle deliberately changes only the explicitly requested fake-user flag.
    if disposition == "preserve":
        mat.use_fake_user = True
        require(mat.use_fake_user, "Native Fake User did not activate")
    for obj in layer.objects:
        obj.select_set(False, view_layer=layer)
    ob.select_set(True, view_layer=layer)
    layer.objects.active = ob
    require({o.name_full for o in bpy.context.selected_editable_objects} == {target},
            "Native selected singleton proof failed")
    require(bpy.ops.object.delete(use_global=False, confirm=False) == {"FINISHED"},
            "Native deletion failed")
    require(target not in bpy.data.objects and target not in scene.objects,
            "Target still exists")
    for obj in layer.objects:
        obj.select_set(obj.name_full in selected, view_layer=layer)
    layer.objects.active = layer.objects.get(active_name) if active_name else None
    layer.update()
    saved_mat = bpy.data.materials.get(mat_name)
    # Do not infer exact orphan fate here; independent reopened inspections
    # determine what persisted. The preserve branch must not lose its material.
    if disposition == "preserve":
        require(saved_mat is not None and saved_mat.use_fake_user,
                "Fake User material vanished before save")
    elif saved_mat:
        require(not saved_mat.use_fake_user, "Orphan policy modified Fake User")
    save(raw)
    check_source(stamp)


def factory(raw):
    bpy.ops.wm.read_factory_settings(use_empty=False)
    cube = bpy.data.objects.get("Cube")
    require(cube is not None and cube.type == "MESH" and len(cube.data.materials) == 1
            and cube.data.materials[0] is not None, "Actual factory Cube lacks one material; report separately")
    save(raw)


def synthetic(raw):
    # Distinct fixture from factory; arbitrary names and nondefault parameters.
    bpy.ops.wm.read_factory_settings(use_empty=False)
    target = bpy.data.objects["Cube"]
    target.name = "ExclusivePanel"
    target.data.name = "PanelCage"
    require(len(target.data.materials) == 1 and target.data.materials[0] is not None,
            "Synthetic fixture starts with a real factory material")
    material = target.data.materials[0]
    material.name = "ExclusiveWarmBlue"
    material.use_nodes = True
    material.diffuse_color = (.15, .25, .65, 1)
    bsdf = next(n for n in material.node_tree.nodes if n.bl_idname == "ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (.18, .28, .64, 1)
    bsdf.inputs["Roughness"].default_value = .37
    # Leave unrelated independent native material attached to a surviving mesh.
    bpy.ops.mesh.primitive_plane_add(size=2, location=(4, 0, 1))
    surv = bpy.context.object
    surv.name = "Survivor"
    survivor_material = bpy.data.materials.new("SurvivorTint")
    survivor_material.diffuse_color = (.6, .2, .12, 1)
    surv.data.materials.append(survivor_material)
    for obj in bpy.context.view_layer.objects:
        obj.select_set(obj.name_full in {"Camera", "Survivor"})
    bpy.context.view_layer.objects.active = surv
    bpy.context.view_layer.update()
    save(raw)


def main():
    args = sys.argv[sys.argv.index("--") + 1:]
    op, *rest = args
    if op == "factory" and len(rest) == 1:
        factory(*rest)
    elif op == "synthetic" and len(rest) == 1:
        synthetic(*rest)
    elif op == "inspect" and len(rest) == 3:
        inspect(*rest)
    elif op == "delete" and len(rest) == 4:
        native_delete(*rest)
    elif op == "resave" and len(rest) == 1:
        stamp = source_hash()
        require(stamp[0] is not None, "Must open witness source for resave")
        save(*rest)
        check_source(stamp)
    else:
        raise RuntimeError("Invalid witness arguments")


main()
