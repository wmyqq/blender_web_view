"""Validate native selected edge and original corner attributes after save."""
import bpy
import math,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import knife_uv53_fixture as compat
obj=bpy.data.objects["Knife · 主体"]
mesh=obj.data
expected=(8,10,3,13)
assert tuple(map(len,(mesh.vertices,mesh.edges,mesh.polygons,mesh.loops)))==expected
assert tuple(bpy.context.scene.tool_settings.mesh_select_mode)==(False,True,False)
es=[e for e in mesh.edges if e.select]
assert len(es)==1
e=es[0]
ps=sorted(tuple(mesh.vertices[i].co) for i in e.vertices)
assert math.dist(ps[0],(.5,0,0))<1e-6 and math.dist(ps[1],(2,1.2,0))<1e-6
assert {v.index for v in mesh.vertices if v.select}==set(e.vertices)
assert not any(p.select for p in mesh.polygons)
f=[p for p in mesh.polygons if p.material_index==0]
other=[p for p in mesh.polygons if p.material_index==1]
assert len(f)==2 and len(other)==1
assert sorted(len(p.vertices) for p in f)==[3,5]
assert sorted(round(p.area,6) for p in f)==[.9,3.1]
assert len(other[0].vertices)==5 and math.isclose(other[0].area,4,abs_tol=1e-6)
assert all(p.use_smooth for p in f) and not other[0].use_smooth
assert [uv.name for uv in mesh.uv_layers]==['SeamUV','DetailUV']
assert mesh.uv_layers.active_index==1 and mesh.uv_layers[0].active_render
assert sorted(a.value for a in mesh.attributes["shape_id"].data)==[234,234,235]
assert mesh.attributes.active.name=="generic focus EDGE bool"
colors=mesh.color_attributes
assert colors.active_color.name=="Corner byte RGBA"
assert colors[colors.render_color_index].name=="Point float RGBA"
assert colors.default_color_name=="Point float RGBA"
for v,c in zip(mesh.vertices,colors["Point float RGBA"].data,strict=True):
    x,y,_=v.co
    assert math.dist(c.color,(.1+x*.1,.09+y*.17,.27,.66))<1e-6
for p in mesh.polygons:
    rgba=(.11+.46*p.material_index,.22,.41,.79)
    for i in p.loop_indices:
        assert math.dist(colors["Corner byte RGBA"].data[i].color_srgb,rgba)<4/255
assert len([i for i in mesh.edges if i.use_seam and i.use_edge_sharp])==2
for j,uv in enumerate(mesh.uv_layers):
    for p in mesh.polygons:
        off=2*j+5*p.material_index
        for i in p.loop_indices:
            v=mesh.vertices[mesh.loops[i].vertex_index]
            x,y,_=v.co
            coord=mesh.attributes[uv.name].data[i].vector if compat.IS_53 else uv.uv[i].vector
            assert math.dist(coord,(.23*x+.13*y+off,.41*y-.16*x-off))<1e-6
            if v.index<6:
                pinned=mesh.attributes['.pn.'+uv.name].data[i].value if compat.IS_53 else uv.pin[i].value
                assert pinned==(v.index in {0,2})
for value in (40000,65536,-1):
    other=bpy.data.objects[f'Knife · 材质索引 {value}'].data
    assert other.attributes['material_index'].data[1].value==value
normal_mesh=bpy.data.objects["Knife · 自定义角法线"].data
assert normal_mesh.has_custom_normals and len(normal_mesh.polygons)==3
corner=next(i for i in normal_mesh.polygons[0].loop_indices if normal_mesh.loops[i].vertex_index==2)
assert math.dist(normal_mesh.corner_normals[corner].vector,
    (-.3290548026561737,-.41773244738578796,.8468899130821228))<1e-5
compat.assert_output(mesh)
compat.assert_refusals("Knife53 · ",(6,7,2,8))
print("MESH21_NATIVE_ARCHIVE_PASS",bpy.app.version_string)
