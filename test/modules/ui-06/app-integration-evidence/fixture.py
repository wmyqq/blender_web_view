import bpy,json
from mathutils import Vector
def cap(o):
 m=o.data;return {"world":[list(o.matrix_world@v.co) for v in m.vertices],"bounds":[list(o.matrix_world@Vector(c))for c in o.bound_box],"local":[list(v.co)for v in m.vertices],"edges":[list(e.vertices)for e in m.edges],"faces":[list(p.vertices)for p in m.polygons],"selected":[[v.index for v in seq if v.select]for seq in(m.vertices,m.edges,m.polygons)],"counts":[len(m.vertices),len(m.edges),len(m.polygons)],"matrix":[list(r)for r in o.matrix_world]}
a=cap(bpy.data.objects['A']);b=cap(bpy.data.objects['B'])
print("UI06_EDGE_NATIVE "+json.dumps({**a,"A":a,"B":b,"mode":list(bpy.context.scene.tool_settings.mesh_select_mode),"version":bpy.app.version_string,"build":bpy.app.build_hash.decode()}))
