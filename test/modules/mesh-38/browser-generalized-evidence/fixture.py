import bpy,json
from mathutils import Vector
o=bpy.data.objects.get('Loose point');assert o is not None and o.type=='MESH';m=o.data
d={'object':o.name,'mesh':m.name,'users':m.users,'objects':sorted(bpy.data.objects.keys()),'matrix':[list(r) for r in o.matrix_world],'selectedObject':o.select_get(),'active':bpy.context.view_layer.objects.active.name if bpy.context.view_layer.objects.active else None,
 'version':bpy.app.version_string,'build':bpy.app.build_hash.decode(),'world':[list(o.matrix_world@v.co)for v in m.vertices],"bounds":[list(o.matrix_world@Vector(c))for c in o.bound_box],"faces":[list(p.vertices)for p in m.polygons],"edges":[list(e.vertices)for e in m.edges],"selected":[[v.index for v in seq if v.select]for seq in(m.vertices,m.edges,m.polygons)],"counts":[len(m.vertices),len(m.edges),len(m.polygons)]}
print("UI06_EDGE_NATIVE "+json.dumps(d))
