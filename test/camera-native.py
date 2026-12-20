"""Independent rendered-frame coordinates from Blender's camera helper."""
import bpy,json,sys
from bpy_extras.object_utils import world_to_camera_view
scene=bpy.context.scene
c=bpy.data.objects[sys.argv[-1]] if '--' in sys.argv else scene.camera
points={ob.name:[list(ob.matrix_world.translation),list(world_to_camera_view(scene,c,ob.matrix_world.translation))]
        for ob in scene.objects if ob.type=='MESH'}
print('CAMERA_CHECK '+json.dumps(points))
