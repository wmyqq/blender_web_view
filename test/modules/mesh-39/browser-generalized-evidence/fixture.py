import bpy,json
from mathutils import Vector
o=bpy.data.objects['Degenerate witness'];m=o.data
d={'object':o.name,'mesh':m.name,'version':bpy.app.version_string,'build':bpy.app.build_hash.decode(),'world':[list(o.matrix_world@v.co)for v in m.vertices],"bounds":[list(o.matrix_world@Vector(c))for c in o.bound_box],"faces":[list(p.vertices)for p in m.polygons],"edges":[list(e.vertices)for e in m.edges],"selected":[[v.index for v in seq if v.select]for seq in(m.vertices,m.edges,m.polygons)],"counts":[len(v)for v in(m.vertices,m.edges,m.polygons)]}
print("UI06_EDGE_NATIVE "+json.dumps(d))
