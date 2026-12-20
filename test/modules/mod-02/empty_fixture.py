"""Add a zero-face cutter to an isolated copy of a known valid plate."""
import sys
from pathlib import Path
import bpy

source, dest = [Path(x).resolve() for x in sys.argv[sys.argv.index('--') + 1:]]
assert source != dest
bpy.ops.wm.open_mainfile(filepath=str(source))
mesh = bpy.data.meshes.new('Empty Cutter Mesh')
mesh.from_pydata([(0, 0, 0), (1, 0, 0)], [(0, 1)], [])
obj = bpy.data.objects.new('Empty Cutter', mesh)
bpy.context.collection.objects.link(obj)
bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)
