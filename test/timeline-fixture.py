# Usage: blender -b --factory-startup --python test/timeline-fixture.py -- output.blend
import bpy
import sys

scene = bpy.context.scene
scene.frame_start, scene.frame_end = 17, 197
scene.use_preview_range = True
scene.frame_preview_start, scene.frame_preview_end = 42, 135
scene.render.fps, scene.render.fps_base = 30, 1.001
cube = bpy.data.objects.get("Cube")
for time, x in [(17, -2), (87, 1), (197, 3)]:
    cube.location.x = x
    cube.keyframe_insert(data_path="location", index=0, frame=time)
cube.shape_key_add(name="Basis")
key = cube.shape_key_add(name="Animated corner")
key.data[0].co.z += 2
for frame, value in [(17,0),(87,0),(197,1)]:
    key.value = value
    key.keyframe_insert(data_path="value",frame=frame)
camera=scene.camera
for time,x in [(17,5),(197,9)]:
    camera.location.x=x
    camera.keyframe_insert(data_path="location",index=0,frame=time)
for time, label in [(42, "Preview begins"), (87, "Sample"), (135, "Preview ends")]:
    scene.timeline_markers.new(label, frame=time)
scene.frame_set(87, subframe=.25)
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index("--") + 1])
