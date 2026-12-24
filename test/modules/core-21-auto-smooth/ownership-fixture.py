"""Synthetic stock-source ownership negatives; no production imports."""
import bpy
import runpy
import sys
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:]
assert args[0]=='create'
variant,out=args[1:]
old=sys.argv[:]
try:
    sys.argv=old[:old.index('--')+1]+['create','rich',out]
    runpy.run_path(str(Path(__file__).with_name('native-fixture.py')),run_name='__main__')
finally:sys.argv=old
a=bpy.data.objects['Auto smooth proof']
if variant in ('orphan-mesh','fake-mesh'):
    m=bpy.data.meshes.new('Unowned Mesh Probe');m.from_pydata([(2,0,0)],[],[])
    if variant=='fake-mesh':m.use_fake_user=True
elif variant in ('orphan-material','fake-material'):
    m=bpy.data.materials.new('Unowned Material Probe')
    if variant=='fake-material':m.use_fake_user=True
elif variant=='object-override':
    a.material_slots[0].link='OBJECT';a.material_slots[0].material=a.data.materials[1]
elif variant=='complex-node':
    m=a.data.materials[0];m.use_nodes=True;m.node_tree.nodes.new('ShaderNodeTexImage')
else:raise AssertionError(variant)
bpy.context.view_layer.update();bpy.context.preferences.filepaths.save_version=0
assert bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)=={'FINISHED'}
