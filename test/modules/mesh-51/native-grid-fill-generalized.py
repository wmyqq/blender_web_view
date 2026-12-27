"""MESH-51 native Grid Fill oracle: concave and non-planar closed rims."""
import bpy, bmesh, json, sys
from pathlib import Path

CONCAVE = [(-2,-2,0),(0,-2,0),(0,-1,0),(2,-1,0),(2,2,0),(-2,2,0),(-2,1,0),(-1,1,0)]
NONPLANAR = [(-2,-2,0),(0,-2,.4),(0,-1,0),(2,-1,.5),(2,2,0),(-2,2,-.3),(-2,1,0),(-1,1,.2)]
CASES = {"MESH51 Concave": CONCAVE, "MESH51 Nonplanar": NONPLANAR}

def create_object(name, coords):
    mesh = bpy.data.meshes.new(name + " Mesh")
    mesh.from_pydata(coords, [(i,(i+1)%len(coords)) for i in range(len(coords))], [])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj

def snap(obj):
    mesh = obj.data
    return {
        "coords": [list(v.co) for v in mesh.vertices],
        "edges": [list(e.vertices) for e in mesh.edges],
        "faces": [list(p.vertices) for p in mesh.polygons],
        "counts": [len(mesh.vertices), len(mesh.edges), len(mesh.polygons)],
        "selected": {
            "vertices": [v.index for v in mesh.vertices if v.select],
            "edges": [e.index for e in mesh.edges if e.select],
            "faces": [p.index for p in mesh.polygons if p.select],
        },
    }

def run_native(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
    assert bpy.ops.object.mode_set(mode="EDIT") == {'FINISHED'}
    bm = bmesh.from_edit_mesh(obj.data)
    bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    for v in bm.verts: v.select = False
    for e in bm.edges: e.select = True
    bm.select_flush_mode()
    bm.select_history.clear(); bm.select_history.add(bm.verts[0])
    bmesh.update_edit_mesh(obj.data, loop_triangles=False, destructive=False)
    result = bpy.ops.mesh.fill_grid('EXEC_DEFAULT', span=2, offset=0, use_interp_simple=False)
    assert result == {'FINISHED'}, (obj.name, result)
    assert bpy.ops.object.mode_set(mode="OBJECT") == {'FINISHED'}
    return snap(obj)

def main():
    action, *args = sys.argv[sys.argv.index("--") + 1:]
    if action == "create":
        bpy.ops.wm.read_factory_settings(use_empty=True)
        objects = [create_object(name, coords) for name, coords in CASES.items()]
        # Two disjoint loops are intentionally present only as a negative safety witness.
        multi_coords = CONCAVE + [(x+8,y,z) for x,y,z in CONCAVE]
        multi = create_object("MESH51 MultiLoop", multi_coords)
        control = create_object("MESH51 Control", [(8,8,0)])
        bpy.ops.object.select_all(action="DESELECT")
        control.select_set(True); bpy.context.view_layer.objects.active = control
        bpy.context.scene.tool_settings.mesh_select_mode = (False, True, False)
        bpy.ops.wm.save_as_mainfile(filepath=args[0], compress=True)
        print("MESH51_NATIVE_CREATE_PASS", bpy.app.version_string)
    elif action == "oracle":
        bpy.ops.wm.open_mainfile(filepath=args[0], load_ui=False)
        result = {"version": bpy.app.version_string, "old": {}, "new": {}}
        for name in CASES:
            obj = bpy.data.objects[name]
            result["old"][name] = snap(obj)
            result["new"][name] = run_native(obj)
        with open(args[1], "w", encoding="utf-8") as f:
            json.dump(result, f, indent=2, sort_keys=True)
        print("MESH51_NATIVE_ORACLE_PASS", bpy.app.version_string)
    else:
        raise SystemExit("usage: -- create BLEND | oracle BLEND JSON")

main()
