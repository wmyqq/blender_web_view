"""Synthetic fixtures for Blender's non-destructive planar Decimate mode."""
import json
import math
import sys
import bpy

V = [(x, y, 0) for y in range(3) for x in range(3)]
F = [(i, i + 1, i + 4, i + 3) for i in (0, 1, 3, 4)]


def mesh_object(name, vertices, x, distinct_material=False):
    mesh = bpy.data.meshes.new(name + " Cage")
    mesh.from_pydata(vertices, [], F)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location.x = x
    for mat in ("Left", "Right"):
        mesh.materials.append(bpy.data.materials.get(mat) or bpy.data.materials.new(mat))
    for i in (1, 3):
        mesh.polygons[i].material_index = int(distinct_material)
    return obj


def create():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    flat = mesh_object("Flat", V, 0)
    mesh_object("Material Seam", V, -3, True)
    kink = list(V)
    kink[1] = (1, -0.25, 0)
    mesh_object("Kink Outline", kink, 6)
    fold = [(1, y, 1) if x == 2 else (x, y, z) for x, y, z in V]
    mesh_object("Right Angle", fold, 3)
    bpy.context.view_layer.objects.active = flat
    flat.select_set(True)


def counts(mesh):
    return [len(mesh.vertices), len(mesh.edges), len(mesh.polygons), len(mesh.loops)]


def probe():
    create()
    flat, seam, fold = (bpy.data.objects[n] for n in ("Flat", "Material Seam", "Right Angle"))
    ev = bpy.context.evaluated_depsgraph_get()
    result = {}
    for obj in (flat, seam, fold):
        m = obj.modifiers.new("Planar", "DECIMATE")
        m.decimate_type = "DISSOLVE"
        m.delimit = {"MATERIAL"}
        row = {}
        for angle in (5, 100):
            m.angle_limit = math.radians(angle)
            bpy.context.view_layer.update()
            row[str(angle)] = [round(math.degrees(m.angle_limit), 4), counts(obj.evaluated_get(ev).data)]
        row["cage"] = counts(obj.data)
        result[obj.name] = row
    assert result["Flat"]["5"][1][2] == 1, result
    assert result["Material Seam"]["5"][1][2] == 2, result
    assert result["Right Angle"]["5"][1][2] == 2, result
    for row in result.values():
        assert row["cage"] == [9, 12, 4, 16], result
    def evaluate(obj):
        bpy.context.view_layer.update()
        mesh = obj.evaluated_get(ev).data
        mesh.calc_loop_triangles()
        return {"counts": counts(mesh), "triangles": len(mesh.loop_triangles),
                "kink": any(v.co.y < -0.1 for v in mesh.vertices)}

    seam_mod = seam.modifiers[0]
    seam_mod.angle_limit = math.radians(5)
    seam_mod.delimit = set()
    seam_open = evaluate(seam)
    seam_mod.delimit = {"MATERIAL"}
    seam_protected = evaluate(seam)
    assert seam_open["counts"] == [4, 4, 1, 4] and seam_open["triangles"] == 2
    assert seam_protected["counts"] == [6, 7, 2, 8] and seam_protected["triangles"] == 4
    kink = bpy.data.objects["Kink Outline"]
    kink_mod = kink.modifiers.new("Planar", "DECIMATE")
    kink_mod.decimate_type = "DISSOLVE"
    kink_mod.angle_limit = math.radians(5)
    outline = evaluate(kink)
    kink_mod.use_dissolve_boundaries = True
    collapsed = evaluate(kink)
    assert outline == {"counts": [5, 5, 1, 5], "triangles": 3, "kink": True}
    assert collapsed == {"counts": [2, 1, 0, 0], "triangles": 0, "kink": False}
    assert counts(seam.data) == counts(kink.data) == [9, 12, 4, 16]
    result["paired"] = {"seamOpen": seam_open, "seamProtected": seam_protected,
                        "outline": outline, "allBoundaries": collapsed}
    p = flat.modifiers[0].bl_rna.properties["angle_limit"]
    print("MOD12", json.dumps({"hard_angle_degrees": [math.degrees(p.hard_min), math.degrees(p.hard_max)], "witness": result}))


def inspect():
    result = {}
    dg = bpy.context.evaluated_depsgraph_get()
    for obj in bpy.context.scene.objects:
        mod = next((m for m in obj.modifiers if m.type == "DECIMATE"), None)
        if mod is None:
            continue
        mesh = obj.evaluated_get(dg).data
        mesh.calc_loop_triangles()
        result[obj.name] = {"cage": counts(obj.data), "evaluated": counts(mesh),
                            "triangles": len(mesh.loop_triangles),
                            "delimit": sorted(mod.delimit), "render": mod.show_render,
                            "view": mod.show_viewport}
    print("MOD12", json.dumps(result))


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:]
    if args == ["probe"]:
        probe()
    elif args == ["inspect"]:
        inspect()
    elif len(args) in (2, 3) and args[0] == "create":
        create()
        if len(args) == 3:
            assert args[2] in {"unprotected", "protected"}
            seam = bpy.data.objects["Material Seam"]
            mod = seam.modifiers.new("Imported Planar", "DECIMATE")
            mod.decimate_type = "DISSOLVE"
            mod.delimit = {"MATERIAL"} if args[2] == "protected" else set()
            mod.show_render = False
            bpy.context.view_layer.objects.active.select_set(False)
            bpy.context.view_layer.objects.active = seam
            seam.select_set(True)
        bpy.ops.wm.save_as_mainfile(filepath=args[1])
    else:
        raise ValueError(args)
