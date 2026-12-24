"""Independent real Blender fixture/oracle; intentionally NOT executed yet."""
import bpy
import json
import sys

mode, output, *extra = sys.argv[sys.argv.index("--") + 1:]
scene = bpy.context.scene


def save():
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=output, compress=True, relative_remap=True)


def mesh(name, co, faces, collection):
    m = bpy.data.meshes.new(name + "Mesh")
    m.from_pydata(co, [], faces)
    m.update()
    ob = bpy.data.objects.new(name, m)
    collection.objects.link(ob)
    return ob


def quad(name, collection):
    return mesh(name, [(0,0,0),(1,0,0),(1,1,0),(0,1,0)], [(0,1,2,3)], collection)


def create(final=False):
    global scene
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    collection = bpy.data.collections.new("Collection")
    scene.collection.children.link(collection)
    target = quad("Target", collection)
    target.location = (2,3,4)
    camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("CameraData"))
    light = bpy.data.objects.new("Light", bpy.data.lights.new("LightData", "AREA"))
    collection.objects.link(camera)
    collection.objects.link(light)
    scene.camera = camera
    camera.data.lens = 36
    light.data.energy = 123
    scene.cursor.location = (1,2,3)
    if not final:
        survivor = mesh("Survivor", [(0,0,0),(2,0,0),(0,1,0)], [(0,1,2)], collection)
        survivor.location = (3,1,0)
        uv = survivor.data.uv_layers.new(name="UVMap")
        for l,coord in zip(uv.data, [(0,0),(1,0),(0,1)]):
            l.uv = coord
        survivor.data.edges[0].use_seam = True
        color = survivor.data.attributes.new("TestValue", "FLOAT", "POINT")
        for i,a in enumerate(color.data):
            a.value = i + 0.25
        material = bpy.data.materials.new("SurvivorMaterial")
        material.diffuse_color = (.25,.5,.75,1)
        survivor.data.materials.append(material)
        # Embedded shader-node object pointer must block object deletion,
        # even if it is not represented as an ordinary direct user at runtime.
        shader_target = quad("ShaderReferenced", collection)
        material.use_nodes = True
        texcoord = material.node_tree.nodes.new("ShaderNodeTexCoord")
        texcoord.object = shader_target
        custom_ref = quad("SurvivorCustomReferenced", collection)
        survivor["test_target_id"] = custom_ref
        custom_owner = bpy.data.collections.new("CustomOwnerCollection")
        scene.collection.children.link(custom_owner)
        owner_target = quad("SameOwnerReferenced", custom_owner)
        custom_owner["test_same_owner_id"] = owner_target
        camera.select_set(True)
        survivor.select_set(True)
        bpy.context.view_layer.objects.active = survivor
        # The browser intends Target even though archive active+selected refer
        # to uncoupled survivor objects. These negative objects are independent.
        parent = quad("Parent", collection)
        child = quad("Child", collection)
        child.parent = parent
        ref = quad("Referenced", collection)
        carrier = quad("BooleanCarrier", collection)
        carrier.modifiers.new("ReferencesTarget", "BOOLEAN").object = ref
        shared = quad("Shared", collection)
        other = bpy.data.objects.new("SharedCopy", shared.data)
        collection.objects.link(other)
        modified = quad("Modified", collection)
        modified.modifiers.new("Subdivision", "SUBSURF")
        hidden = quad("Hidden", collection)
        hidden.hide_set(True)
        blocked_material = quad("MaterialTarget", collection)
        blocked_material.data.materials.append(bpy.data.materials.new("ExclusiveMaterial"))
        custom = quad("CustomTarget", collection)
        custom["guard"] = 7
        instance_collection = bpy.data.collections.new("InstanceCollection")
        scene.collection.children.link(instance_collection)
        quad("InstancedTarget", instance_collection)
        instancer = bpy.data.objects.new("Instancer", None)
        collection.objects.link(instancer)
        instancer.instance_type = "COLLECTION"
        instancer.instance_collection = instance_collection
    else:
        target.select_set(True)
        camera.select_set(True)
        bpy.context.view_layer.objects.active = target
    bpy.context.view_layer.update()
    save()


def native_oracle(name):
    layer = bpy.context.view_layer
    obj = layer.objects[name]
    before = {o.name for o in layer.objects if o.select_get() and o != obj}
    active = layer.objects.active
    active_name = active.name if active is not None and active != obj else None
    for o in layer.objects:
        o.select_set(False)
    obj.select_set(True)
    layer.objects.active = obj
    assert {o.name for o in bpy.context.selected_editable_objects} == {name}
    assert bpy.ops.object.delete(use_global=False, confirm=False) == {"FINISHED"}
    assert name not in bpy.data.objects
    for o in layer.objects:
        o.select_set(o.name in before)
    layer.objects.active = layer.objects.get(active_name) if active_name else None
    layer.update()
    save()


def inspect():
    layer = bpy.context.view_layer
    rows = {}
    for o in sorted(bpy.data.objects, key=lambda v:v.name):
        row = {"type":o.type, "matrix":[list(r) for r in o.matrix_world],
               "parent":o.parent.name if o.parent else None, "collections":sorted(c.name for c in o.users_collection),
               "sel":o.select_get(), "hidden":o.hide_get(), "renderHidden":o.hide_render,
               "modifiers":[[m.name,m.type,getattr(getattr(m,"object",None),"name",None)] for m in o.modifiers],
               "customRefs":{k:v.name for k,v in o.items() if isinstance(v,bpy.types.ID)}}
        if o.type == "MESH":
            m = o.data
            row["mesh"] = {
                "name":m.name, "vertices":[list(v.co) for v in m.vertices],
                "edges":[[list(e.vertices),e.use_seam,e.use_edge_sharp] for e in m.edges],
                "faces":[[list(p.vertices),p.material_index,p.use_smooth] for p in m.polygons],
                "uv":[[u.name,[list(x.uv) for x in u.data]] for u in m.uv_layers],
                "materials":[x.name if x else None for x in m.materials],
                "custom":[x.value for x in m.attributes["TestValue"].data] if "TestValue" in m.attributes else None}
        elif o.type=="CAMERA": row["lens"]=o.data.lens
        elif o.type=="LIGHT": row["energy"]=o.data.energy
        rows[o.name]=row
    result={"objects":rows,"active":layer.objects.active.name if layer.objects.active else None,
            "frame":scene.frame_current,"scene":scene.name,"cursor":list(scene.cursor.location),
            "camera":scene.camera.name if scene.camera else None,
            "collections":{c.name:sorted(o.name for o in c.objects) for c in bpy.data.collections},
            "meshes":sorted(m.name for m in bpy.data.meshes),
            "materials":sorted(m.name for m in bpy.data.materials),
            "collectionRefs":{c.name:{k:v.name for k,v in c.items() if isinstance(v,bpy.types.ID)} for c in bpy.data.collections},
            "materialObjectRefs":{m.name:sorted((n.name,n.object.name) for n in m.node_tree.nodes
                                                   if hasattr(n,"object") and n.object is not None)
                                  for m in bpy.data.materials if m.node_tree is not None}}
    # Witness actual native structural ID owner sets/counts before enabling
    # production acceptance, separate from production predicate.
    if "Target" in bpy.data.objects:
        target=bpy.data.objects["Target"];m=target.data;c=target.users_collection[0]
        users=bpy.data.user_map(subset={target,m,c})
        result["nativeOwnership"]={
            x.name:{"users":x.users,"ids":sorted((u.bl_rna.identifier,u.name,u.user_of_id(x))
                                                 for u in users.get(x,set()))}
            for x in (target,m,c)}
        result["nativeOwnership"]["master_count"]=scene.collection.user_of_id(c)
        result["nativeOwnership"]["scene_count"]=scene.user_of_id(c)
    with open(output,"w",encoding="utf-8") as f:
        json.dump(result,f,sort_keys=True)


if mode=="create":create(bool(extra and extra[0]=="final"))
elif mode=="oracle":native_oracle(extra[0])
elif mode=="inspect":inspect()
else:raise ValueError(mode)
