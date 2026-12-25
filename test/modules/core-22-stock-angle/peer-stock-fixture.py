"""Test-only direct official stock installation on an existing peer fixture."""
import bpy,math,sys
from pathlib import Path
out=Path(sys.argv[-1]);assert not out.exists()
layer=bpy.context.view_layer;ob=bpy.data.objects['Keep B']
active=layer.objects.active;selected={o for o in layer.objects if o.select_get(view_layer=layer)}
for o in layer.objects:o.select_set(o==ob,view_layer=layer)
layer.objects.active=ob
try:
    with bpy.context.temp_override(object=ob,active_object=ob,selected_objects=[ob],selected_editable_objects=[ob]):
        assert bpy.ops.object.shade_auto_smooth('EXEC_DEFAULT',angle=math.radians(30),use_auto_smooth=True)=={'FINISHED'}
finally:
    for o in layer.objects:o.select_set(o in selected,view_layer=layer)
    layer.objects.active=active
layer.update()
bpy.context.preferences.filepaths.save_version=0
assert bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)=={'FINISHED'}
