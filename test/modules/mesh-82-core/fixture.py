import bpy, json, sys
args = sys.argv[sys.argv.index("--")+1:]
ob = bpy.data.objects["Cube"]
me = ob.data
if args[0] == "create":
    a = me.attributes.new("crease_vert", "FLOAT", "POINT")
    a.data[3].value = .625
    edge = me.attributes.new("crease_edge", "FLOAT", "EDGE")
    edge.data[0].value = .25
    me.vertices[7].hide = True
    bpy.ops.wm.save_as_mainfile(filepath=args[1])
else:
    result = {"vertices": [list(v.co) for v in me.vertices],
              "edges": [list(e.vertices) for e in me.edges],
              "faces": [list(p.vertices) for p in me.polygons],
              "hidden": [v.hide for v in me.vertices],
              "uv": [[[float(x) for x in uv.uv] for uv in layer.data] for layer in me.uv_layers],
              "edgeCrease": [v.value for v in me.attributes["crease_edge"].data],
              "vertexCrease": [v.value for v in me.attributes["crease_vert"].data]}
    print("MESH82_CORE " + json.dumps(result))
