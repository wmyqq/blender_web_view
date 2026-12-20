import bpy
import math
import sys
from mathutils import Matrix

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1
parent = bpy.data.objects.new('Nonuniform Parent', None)
scene.collection.objects.link(parent)
parent.scale = (2,1,1)
bpy.ops.mesh.primitive_cube_add(size=2)
child = bpy.context.object
child.name = 'Parented Negative Child'
for v in child.data.vertices:
    v.co.y *= .5
    v.co.z *= 1.5
child.parent = parent
child.matrix_parent_inverse = Matrix.Identity(4)
child.rotation_euler.z = math.pi/4
child.scale = (-.5,1,1)
bpy.context.view_layer.update()
assert abs(child.dimensions.x-math.sqrt(2.5)) < 1e-6
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index('--')+1])
