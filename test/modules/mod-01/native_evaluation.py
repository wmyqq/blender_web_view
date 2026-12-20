"""Exercise native bisect filtering and weld topology before and after a .blend roundtrip."""
import math
import sys
from pathlib import Path

import bpy


def cage(name, vertices, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(ob)
    return ob


def evaluated(obj):
    bpy.context.view_layer.update()
    snapshot = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = snapshot.to_mesh()
    try:
        co = sorted(tuple(round(c, 6) for c in v.co) for v in mesh.vertices)
        return (len(mesh.vertices), len(mesh.edges), len(mesh.polygons)), co
    finally:
        snapshot.to_mesh_clear()


def fixture():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # Two disjoint input quads occupy opposite sides of a reference shifted by +1.
    # Different heights identify the kept source half even after reflection.
    ob = cage("Offset and reverse", [(-1,0,1),(0,0,1),(0,1,1),(-1,1,1),
                                    (2,0,3),(3,0,3),(3,1,3),(2,1,3)], [(0,1,2,3),(4,5,6,7)])
    ref = bpy.data.objects.new("Offset plane X=1", None)
    bpy.context.collection.objects.link(ref)
    ref.location.x=1
    m = ob.modifiers.new("Bisect with offset", "MIRROR")
    m.mirror_object=ref
    m.use_axis=(True,False,False)
    m.use_bisect_axis=(True,False,False)
    m.use_bisect_flip_axis=(False,False,False)
    m.use_mirror_merge=False
    half = cage("Welded seam", [(0,0,0),(2,0,0),(2,0,2),(0,0,2)],[(0,1,2,3)])
    weld=half.modifiers.new("Weld","MIRROR")
    weld.use_axis=(True,False,False)
    weld.use_mirror_merge=True
    weld.merge_threshold=.001


def smoke():
    ob=bpy.data.objects["Offset and reverse"]
    half=bpy.data.objects["Welded seam"]
    m=ob.modifiers[0]
    weld=half.modifiers[0]
    assert tuple(m.use_bisect_axis)==(True,False,False)
    assert tuple(m.use_bisect_flip_axis)==(False,False,False)
    assert m.mirror_object.name=="Offset plane X=1" and math.isclose(m.mirror_object.location.x,1)
    assert weld.use_mirror_merge and math.isclose(weld.merge_threshold,.001,abs_tol=1e-8)
    states=[]
    for reverse in (False, True):
        m.use_bisect_flip_axis=(reverse,False,False)
        result,points=evaluated(ob)
        assert result==(8,8,2), (result, points)
        assert all(math.isclose(a[0]+b[0],2) for a,b in zip(sorted(points),reversed(sorted(points))))
        states.append(sorted({p[2] for p in points}))
    assert states==[[3],[1]],states
    m.use_bisect_flip_axis=(False,False,False)
    weld.use_mirror_merge=False
    separated,without=evaluated(half)
    weld.use_mirror_merge=True
    joined,with_weld=evaluated(half)
    assert separated==(8,8,2) and joined==(6,7,2),(separated,joined)
    assert sum(p[0]==0 for p in without)==4
    assert sum(p[0]==0 for p in with_weld)==2
    assert len(half.data.vertices)==4 and len(ob.data.vertices)==8
    print("NATIVE EVALUATION", bpy.app.version_string, states, separated, joined)
    return states


folder=Path(sys.argv[sys.argv.index("--")+1])
folder.mkdir(parents=True,exist_ok=True)
fixture()
states=smoke()
dest=folder/"mod-01-native-evaluation.blend"
assert bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=False)=={"FINISHED"}
assert bpy.ops.wm.open_mainfile(filepath=str(dest),use_scripts=False)=={"FINISHED"}
assert smoke()==states
