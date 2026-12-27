import bpy,sys,math
from mathutils import Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add(size=2)
o=bpy.context.object;o.name='QuadAsymmetric';o.data.transform(Matrix.Diagonal((.65,1.3,1.95,1)))
# True native cage; world axes remain aligned for three independently
# distinguishable silhouettes.
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
