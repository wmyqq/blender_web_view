"""Planar quad strip with UVs, alternating materials and an optional front blocker."""
import sys
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
args = sys.argv[sys.argv.index("--") + 1:]

def mesh(name, vertices, faces):
    data=bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    ob=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(ob)
    return ob

strip=mesh("Open_Quad_Strip",[(x,y,0) for x in (-2,-1,0,1,2) for y in (-1,1)],
      [(2*i,2*i+2,2*i+3,2*i+1) for i in range(4)])
for name in ("Even", "Odd"):
    strip.data.materials.append(bpy.data.materials.new(name))
uv=strip.data.uv_layers.new(name="FixtureUV")
for face in strip.data.polygons:
    face.material_index=face.index % 2
    for i in face.loop_indices:
        x,y,_=strip.data.vertices[strip.data.loops[i].vertex_index].co
        if "seams" in args:
            col=face.index
            v=(y+1)/2
            uv.data[i].uv=((col+.1+.8*(x-(col-2)))/4,1-v if col%2 else v)
        else:
            uv.data[i].uv=((x+2)/4,(y+1)/2)
if "blocked" in args:
    mesh("Opaque_Foreground", [(-1.45,-1.45,1),(-.55,-1.45,1),(-.55,1.45,1),(-1.45,1.45,1)], [(0,1,2,3)])
strip.select_set(True)
bpy.context.view_layer.objects.active=strip
bpy.ops.wm.save_as_mainfile(filepath=args[0])
