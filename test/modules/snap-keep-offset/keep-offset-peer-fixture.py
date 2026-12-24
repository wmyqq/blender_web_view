"""Synthetic six-peer fixture, no native operation implementation."""
import bpy
import runpy
import sys
from pathlib import Path
out=Path(sys.argv[-1])
peer=Path(__file__).resolve().parent.parent/'core-14'/'five-peer-fixture.py'
original_argv=sys.argv[:]
try:
    sys.argv=original_argv[:original_argv.index('--')+1]+[str(out)]
    runpy.run_path(str(peer),run_name='__main__')
finally:
    sys.argv=original_argv
s=bpy.context.scene
for name,location in [('Keep A',(-5.,1.,0.)),('Keep B',(1.,4.,1.))]:
    m=bpy.data.meshes.new(name+'Mesh')
    m.from_pydata([(0,0,0),(1,0,0),(0,1,0),(0,0,1)],[],[(0,2,1),(0,1,3),(1,2,3),(2,0,3)])
    m.update()
    o=bpy.data.objects.new(name,m)
    s.collection.objects.link(o)
    o.location=location
s.tool_settings.transform_pivot_point='MEDIAN_POINT'
for key in ('use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto'):
    setattr(s.tool_settings,key,False)
s.cursor.location=(8.,-3.,4.)
bpy.context.view_layer.update()
assert bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)=={'FINISHED'}
