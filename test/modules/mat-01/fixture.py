"""A Blender-native material-slot witness independent of the web worker."""
import json
import math
from pathlib import Path
import sys

import bpy


TARGET = "Mat active object slots, sparse face IDs"
SHARED = "Mat shared mesh with different object overrides"
DIRECT = "Mat independent original-face legacy selection"
EMPTY = "Mat valid empty slots and nonzero raw face value"
NO_SLOTS = "Mat no slots, raw index still exists"
NO_FACES = "Mat slots on a mesh with no faces"
HIDDEN = "Mat hidden original object"
LOCKED = "Mat original visible collection-select lock"
READONLY = "Mat directly unselectable original object"
LINKED = "Mat true linked noneditable object"
LINKED_ON_LOCAL = "Mat linked material on local object"
TWIN_NAMES = "Mat exact same material name from two libraries"
OVERRIDDEN_MATERIAL = "Mat library material override on local object"
MODIFIER = "Mat original faces versus evaluated modifier faces"
NONFINITE = "Mat invalid diffuse_color"
CAP = "Mat exactly 128 named slots"
TOO_MANY = "Mat over 128 named slots"
CONTROL = "Mat original third selected object"
RED = " 槽基材 · 重复 "
BLUE = "覆写材质 · Object 青"
GREEN = "Second override"
ORANGE = "Library diffuse only"
BAD = "Invalid swatch values"


def material(name, rgba, shader=None):
    m = bpy.data.materials.new(name)
    m.diffuse_color = rgba
    if shader is not None:
        m.use_nodes = True
        node = m.node_tree.nodes.get("Principled BSDF")
        assert node is not None
        node.inputs["Base Color"].default_value = shader
    return m


def mesh_object(name, x=0, *, count=5):
    me = bpy.data.meshes.new(name + " mesh")
    # Separate quads give raw and evaluated faces stable, easily distinguished indices.
    verts = [(2*i+dx,dy,0) for i in range(count) for dx,dy in ((0,0),(1,0),(1,1),(0,1))]
    me.from_pydata(verts,[],[tuple(range(4*i,4*i+4)) for i in range(count)])
    me.update()
    ob = bpy.data.objects.new(name,me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location.x = x
    return ob


def material_names(items):
    return [m.name if m is not None else None for m in items]


def tag(me, values):
    for p,n in zip(me.polygons,values):
        p.material_index=n
    # RNA writes the original integer even when no material exists at that index.
    assert [p.material_index for p in me.polygons] == list(values)


def create(file):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    libpath = str(Path(file).with_name("external-native-material.blend").resolve())
    twinpath = str(Path(file).with_name("second-native-material.blend").resolve())
    lib = mesh_object(LINKED, 14, count=2)
    mat = material(ORANGE,(.75,.375,.25,1))
    lib.data.materials.append(mat)
    tag(lib.data,[0,4])
    bpy.data.libraries.write(libpath,{lib},path_remap='ABSOLUTE',compress=True)
    libmesh=lib.data
    bpy.data.objects.remove(lib,do_unlink=True)
    bpy.data.meshes.remove(libmesh,do_unlink=True)
    bpy.data.materials.remove(mat,do_unlink=True)
    twin_material=material(ORANGE,(.25,.875,.125,.625))
    assert twin_material.name==ORANGE
    bpy.data.libraries.write(twinpath,{twin_material},path_remap='ABSOLUTE',compress=True)
    bpy.data.materials.remove(twin_material,do_unlink=True)
    with bpy.data.libraries.load(libpath,link=True,relative=False) as (available, linked):
        assert LINKED in available.objects
        linked.objects = [LINKED]
    libob = linked.objects[0]
    bpy.context.scene.collection.objects.link(libob)
    assert libob.library and libob.data.library and not libob.is_editable and not libob.data.is_editable
    library_material=libob.material_slots[0].material
    assert library_material and library_material.library
    mesh_object(LINKED_ON_LOCAL,22,count=1).data.materials.append(library_material)
    with bpy.data.libraries.load(twinpath,link=True,relative=False) as (available,twin):
        assert ORANGE in available.materials
        twin.materials=[ORANGE]
    other_instance=twin.materials[0]
    assert other_instance.name==library_material.name and other_instance!=library_material
    assert other_instance.library != library_material.library and tuple(other_instance.diffuse_color)!=tuple(library_material.diffuse_color)
    twin_mesh=mesh_object(TWIN_NAMES,23,count=2)
    twin_mesh.data.materials.append(library_material)
    twin_mesh.data.materials.append(other_instance)
    tag(twin_mesh.data,[0,1])
    material_override=library_material.override_create(remap_local_usages=False)
    assert material_override is not None and material_override.override_library and material_override.library is None
    material_override.diffuse_color=(.125,.25,.375,.625)
    mesh_object(OVERRIDDEN_MATERIAL,24,count=1).data.materials.append(material_override)

    red = material(RED,(.125,.375,.625,.5),shader=(1,0,1,1))
    blue = material(BLUE,(.25,.625,.875,1),shader=(0,1,0,1))
    green = material(GREEN,(2.,.625,.125,1.375))
    assert tuple(green.diffuse_color)==(2.,.625,.125,1.375)
    target = mesh_object(TARGET,count=6)
    me = target.data
    for m in [red,red,blue,None,green]:
        me.materials.append(m)
    target.material_slots[1].link = 'OBJECT'
    target.material_slots[1].material = blue
    target.material_slots[4].link = 'OBJECT'
    target.material_slots[4].material = None
    target.active_material_index = 2
    tag(me,[0,1,2,3,4,1])
    assert material_names(me.materials) == [RED,RED,BLUE,None,GREEN]
    assert [(s.link,s.material.name if s.material else None) for s in target.material_slots] == [
        ('DATA',RED),('OBJECT',BLUE),('DATA',BLUE),('DATA',None),('OBJECT',None)]
    # Indices 1 and 2 resolve to the same Material, but are not the same slot.
    for sequence in (me.polygons,me.edges,me.vertices):
        for elem in sequence:
            elem.select=False
    me.polygons[1].hide = True
    me.polygons[0].select = True
    me.polygons[4].select = True
    direct=target.copy()
    direct.name=DIRECT
    direct.data=me.copy()
    bpy.context.scene.collection.objects.link(direct)
    direct.location.y=-3
    assert direct.data.users==1 and direct.data != me
    assert material_names(s.material for s in direct.material_slots)==[RED,BLUE,BLUE,None,None]

    shared = bpy.data.objects.new(SHARED,me)
    bpy.context.scene.collection.objects.link(shared)
    shared.location.y = 3
    shared.material_slots[1].link = 'OBJECT'
    shared.material_slots[1].material = red
    shared.material_slots[3].link = 'OBJECT'
    shared.material_slots[3].material = green
    shared.active_material_index = 3
    assert shared.data == target.data and target.data.users == 2
    assert material_names(s.material for s in shared.material_slots) == [RED,RED,BLUE,GREEN,GREEN]

    empty = mesh_object(EMPTY, 2,count=3)
    empty.data.materials.append(None)
    empty.data.materials.append(red)
    empty.material_slots[1].link='OBJECT'
    empty.material_slots[1].material=None
    empty.active_material_index=1
    tag(empty.data,[0,1,27])
    none = mesh_object(NO_SLOTS, 4,count=2)
    tag(none.data,[0,32767])
    assert not none.material_slots and none.active_material_index == 0
    points=mesh_object(NO_FACES,5,count=0)
    points.data.materials.append(red)
    assert len(points.data.polygons)==0

    hidden=mesh_object(HIDDEN,6,count=2)
    hidden.data.materials.append(red)
    hidden.hide_set(True)
    locked=mesh_object(LOCKED,8,count=2)
    locked.data.materials.append(blue)
    collection=bpy.data.collections.new("Visible but unselectable")
    bpy.context.scene.collection.children.link(collection)
    collection.objects.link(locked)
    bpy.context.scene.collection.objects.unlink(locked)
    collection.hide_select=True
    readonly=mesh_object(READONLY,10,count=2)
    readonly.data.materials.append(green)
    readonly.hide_select=True
    modified=mesh_object(MODIFIER,12,count=2)
    modified.data.materials.append(red)
    modified.data.materials.append(blue)
    tag(modified.data,[1,0])
    modified.modifiers.new("Native actual triangles","TRIANGULATE")
    malformed=mesh_object(NONFINITE,16,count=1)
    bad=material(BAD,(float("nan"),.25,.5,.75))
    assert not math.isfinite(bad.diffuse_color[0])
    malformed.data.materials.append(bad)
    cap=mesh_object(CAP,18,count=2)
    excess=mesh_object(TOO_MANY,20,count=2)
    for _ in range(128):
        cap.data.materials.append(red)
        excess.data.materials.append(red)
    excess.data.materials.append(blue)
    cap.active_material_index=127
    excess.active_material_index=128
    tag(cap.data,[127,0])
    tag(excess.data,[128,0])
    ctrl=mesh_object(CONTROL,-5,count=1)
    ctrl.select_set(True)
    bpy.context.view_layer.objects.active=ctrl
    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
    bpy.context.scene.frame_end=8
    bpy.context.view_layer.update()
    assert locked.visible_get() and not locked.hide_select and locked not in bpy.context.selectable_objects
    assert hidden.hide_get() and hidden not in bpy.context.selectable_objects
    ev=modified.evaluated_get(bpy.context.evaluated_depsgraph_get())
    assert len(ev.data.polygons)==4 and sorted(p.material_index for p in ev.data.polygons)==[0,0,1,1]
    bpy.ops.wm.save_as_mainfile(filepath=file,compress=True,relative_remap=False)


def inspect(obj):
    me = obj.data
    slots=[]
    for i,s in enumerate(obj.material_slots):
        m=s.material
        shader=None
        if m is not None and m.node_tree is not None:
            node=m.node_tree.nodes.get("Principled BSDF")
            shader=list(node.inputs["Base Color"].default_value) if node is not None else None
        swatch=[float(c) if math.isfinite(c) else str(c) for c in m.diffuse_color] if m else None
        slots.append({"index":i,"link":s.link,"resolved":m.name if m else None,
                      "diffuse":swatch,"shader":shader,
                      "materialLinked":bool(m is not None and m.library is not None),
                      "materialOverride":bool(m is not None and m.override_library is not None),
                      "useNodes":bool(m is not None and m.use_nodes)})
    return {
        "slots":slots,"dataSlots":material_names(me.materials),
        "activeIndex":obj.active_material_index,
        "activeMaterial":obj.active_material.name if obj.active_material is not None else None,
        "faces":[{"id":p.index,"index":p.material_index,"hidden":bool(p.hide),"selected":bool(p.select)}
                 for p in me.polygons],
        "meshName":me.name,"meshUsers":me.users,"meshEditable":bool(me.is_editable),
        "objEditable":bool(obj.is_editable),"linkedObject":bool(obj.library is not None),
        "linkedMesh":bool(me.library is not None),"visible":bool(obj.visible_get()),
        "directlyUnselectable":bool(obj.hide_select),"selectable":obj in bpy.context.selectable_objects,
        "sceneSelected":sorted(o.name for o in bpy.context.selected_objects),
        "sceneActive":bpy.context.view_layer.objects.active.name,
        "faceVertices":[list(p.vertices) for p in me.polygons],
        "timelineFrame":bpy.context.scene.frame_current,
    }


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    if args[0]=='create':
        create(args[1])
    elif args[0]=='inspect':
        result={name:inspect(bpy.data.objects[name]) for name in args[1:]}
        print('MAT01_NATIVE '+json.dumps(result,ensure_ascii=True,separators=(',',':'),allow_nan=False))
    else:
        raise ValueError(args[0])
