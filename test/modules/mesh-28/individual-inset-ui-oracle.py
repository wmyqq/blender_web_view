"""Generate browser certificate fixtures directly from Blender, not project code."""
import json
import sys
from pathlib import Path
import bpy

def snap(mesh):
    return dict(name='Inset quads',
                vertices=[[round(value, 7) for value in v.co] for v in mesh.vertices],
                edges=[list(x.vertices) for x in mesh.edges],
                faces=[list(x.vertices) for x in mesh.polygons],
                count=[len(mesh.vertices), len(mesh.edges), len(mesh.polygons)],
                hidden={'v': [], 'e': [], 'f': []}, individualInsetBlock=None)

def run(thickness, even, interpolate, adjacent=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m = bpy.data.meshes.new('Oracle')
    # Trapezoid, non-axis-aligned planar rectangle, untouched triangle.
    m.from_pydata(
        [(-4,-1,0),(0,-1,0),(-1,1,0),(-4,1,0), (2,-1,0),(4,-1,0),(4,1,1),(2,1,1),
         (7,0,1),(8,0,1),(8,1,2)],
        [], [(0,1,2,3),(4,5,6,7),(8,9,10)])
    if adjacent:
        m.clear_geometry()
        m.from_pydata([(x,y,0) for x in (-3,-1,1,3) for y in (-1,1)],[],
                      [(0,2,3,1),(2,4,5,3),(4,6,7,5)])
    o = bpy.data.objects.new('Inset quads', m)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.context.tool_settings.mesh_select_mode = (False, False, True)
    for p in m.polygons:
        p.select = p.index in (0,1)
    before = snap(m)
    bpy.ops.object.mode_set(mode='EDIT')
    assert bpy.ops.mesh.inset('EXEC_DEFAULT',use_individual=True,thickness=thickness,depth=0,
                             use_even_offset=even,use_relative_offset=False,use_edge_rail=False,
                             use_interpolate=interpolate,use_outset=False) == {'FINISHED'}
    bpy.ops.object.mode_set(mode='OBJECT')
    after = snap(m)
    caps = [p.index for p in m.polygons if p.select]
    new_vertices = {v for i in caps for v in after['faces'][i]}
    new_edges = [e.index for e in m.edges if set(e.vertices) <= new_vertices]
    rims = [p.index for p in m.polygons if not p.select and set(p.vertices) & new_vertices]
    assert len(caps) == 2 and len(new_vertices) == len(new_edges) == len(rims) == 8
    return dict(source=before, reply=dict(revision=7, mesh=after, selected=caps,
                individualInset=dict(sourceFaces=[0,1],thickness=thickness,even=even,
                                     interpolate=interpolate,faces=caps,vertices=sorted(new_vertices),
                                     edges=new_edges,sideFaces=rims)))

output = Path(sys.argv[sys.argv.index('--')+1])
output.write_text(json.dumps({'even':run(.25,True,True),
                             'bisector':run(.35,False,False), 'adjacent':run(.25,True,True,True)},
                             separators=(',',':'))+'\n',encoding='utf-8')
