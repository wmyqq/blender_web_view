"""Run in Blender: blender -b --factory-startup --python make-browser-rims.py -- /tmp/rims.blend wire|face"""
import bpy
import math
import sys

path, kind = sys.argv[sys.argv.index("--") + 1:]
assert kind in ("wire", "face")
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
pts, edges, faces = [], [], []
for k, n in enumerate([4, 6]):
    start = len(pts)
    if kind == "face":
        faces.append(tuple(range(start, start+n)))
    for i in range(n):
        a = math.tau*i/n
        pts.append((math.cos(a), math.sin(a), k*2))
        edges.append((start+i, start+(i+1)%n))
mesh = bpy.data.meshes.new("Rims")
mesh.from_pydata(pts, edges, faces)
mesh.update()
obj = bpy.data.objects.new("Cube", mesh)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=path)
