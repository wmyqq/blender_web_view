import bpy,json
o=bpy.context.view_layer.objects.active
m=o.data
d={"version":bpy.app.version_string,"build":bpy.app.build_hash.decode(),"world":[list(o.matrix_world@v.co) for v in m.vertices],"bounds":[list(o.matrix_world @ __import__('mathutils').Vector(c)) for c in o.bound_box],"faces":[list(p.vertices) for p in m.polygons],"edges":[list(e.vertices) for e in m.edges],"selected":[e.index for e in m.polygons if e.select],"counts":[len(m.vertices),len(m.edges),len(m.polygons)],"mode":list(bpy.context.scene.tool_settings.mesh_select_mode)}
print("UI06_EDGE_NATIVE "+json.dumps(d))
