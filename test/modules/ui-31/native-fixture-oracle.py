"""UI-31: independent native fixture and readback (no server implementation imports).

blender -b -t 2 --factory-startup -Y --python-exit-code 13 --python native-fixture-oracle.py -- make DIR
blender -b -t 2 --factory-startup -Y --python-exit-code 13 --python native-fixture-oracle.py -- inspect FILE OUTPUT
"""
import bpy
import bmesh
import math
import json
import sys
from pathlib import Path

SELECTED = (0,2,3,5,6,8)
ANGLES = (5,30,60)
NAME = "HingedStrip"

def vec(v):
    return [round(float(x),6) for x in v]

def freeze(v):
    return tuple(v)

def inspect():
    objects = {}
    for ob in sorted(bpy.context.scene.objects, key=lambda o:o.name):
        if ob.type != 'MESH':
            continue
        me=ob.data
        verts=[tuple(vec(v.co)) for v in me.vertices]
        edg=[]
        for e in me.edges:
            points=sorted([verts[i] for i in e.vertices])
            edg.append((points,bool(e.use_seam),bool(e.use_edge_sharp)))
        faces=[]
        for f in me.polygons:
            corners=[]
            for i in f.loop_indices:
                loop=me.loops[i]
                uv=[(layer.name,vec(layer.uv[i].vector),bool(layer.pin[i].value)) for layer in me.uv_layers]
                corners.append((verts[loop.vertex_index],uv))
            # Preserve winding, ignore polygon/loop initial index and record order.
            canonical=min(corners[n:]+corners[:n] for n in range(len(corners)))
            faces.append((f.material_index,bool(f.use_smooth),canonical))
        objects[ob.name]={
            'matrixWorld':[vec(row) for row in ob.matrix_world],
            'materials':[m.name if m else None for m in me.materials],
            'counts':[len(me.vertices),len(me.edges),len(me.polygons)],
            'vertices':sorted(verts),
            'edges':sorted(edg),
            'faces':sorted(faces),
        }
    return {'blender':bpy.app.version_string,'objects':objects}

def fixture():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    vs=[]; fs=[]; mi=[]; marker=[]
    def add(verts,faces,materials,selected):
        offset=len(vs);vs.extend(verts)
        fs.extend(tuple(v+offset for v in f) for f in faces)
        mi.extend(materials);marker.extend(selected)
    # Hinge pairs are disjoint; insert untouched polygon between each pair's
    # two faces so the selected IDs are deliberately not contiguous.
    for k,(y,theta) in enumerate([(-2,3),(0,20),(2,42)]):
        t=math.radians(theta)
        a=len(vs)
        vs.extend([(-1,y-.5,0),(0,y-.5,0),(0,y+.5,0),(-1,y+.5,0),
                   (math.cos(t),y-.5,math.sin(t)),(math.cos(t),y+.5,math.sin(t))])
        fs.append((a,a+1,a+2,a+3));mi.append(k%2);marker.append(True)
        add([(-3,y-.45,.2),(-2.1,y-.45,.2),(-2.1,y+.45,.2),(-3,y+.45,.2)],
            [(0,1,2,3)],[2],[False])
        fs.append((a+1,a+4,a+5,a+2));mi.append(k%2);marker.append(True)
    # unrelated bare wire proves scope preservation even without faces.
    a=len(vs);vs.extend([(2.4,-.5,.2),(2.8,-.5,.4)])
    mesh=bpy.data.meshes.new(NAME+"Mesh")
    mesh.from_pydata(vs,[(a,a+1)],fs);mesh.update()
    ob=bpy.data.objects.new(NAME,mesh);bpy.context.collection.objects.link(ob)
    ob.location=(.2,.1,.3);ob.rotation_euler=(.05,.02,.12);ob.scale=(1.1,.9,1.3)
    for n,col in [('PanelA',(.7,.2,.1,1)),('PanelB',(.1,.4,.7,1)),('Untouched',(.1,.8,.3,1))]:
        mat=bpy.data.materials.new(n);mat.diffuse_color=col;mesh.materials.append(mat)
    for f,i,s in zip(mesh.polygons,mi,marker):
        f.material_index=i;f.select=s;f.use_smooth=s
    for name,mul in [('Primary',.12),('Secondary',.075)]:
        layer=mesh.uv_layers.new(name=name)
        for f in mesh.polygons:
            for i in f.loop_indices:
                v=mesh.vertices[mesh.loops[i].vertex_index].co
                layer.uv[i].vector=((v.x+3.5)*mul,(v.y+3.0)*mul)
                layer.pin[i].value=f.index in (1,4,7) and i==f.loop_start
    # Only untouched boundary edges get seam/sharp tags; dissolvable
    # shared edges deliberately have matching UV/material/normal attributes.
    for e in mesh.edges:
        if all(mesh.vertices[i].co.x<-2 for i in e.vertices):
            e.use_seam=True;e.use_edge_sharp=True
    bpy.ops.mesh.primitive_cube_add(size=.6,location=(4,2,.4))
    extra=bpy.context.object;extra.name='Unrelated';extra.scale=(.8,1.2,.9)
    for o in bpy.context.scene.objects:o.select_set(o==ob)
    bpy.context.view_layer.objects.active=ob
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                v=area.spaces.active.region_3d
                if v:
                    v.view_location=(0,0,0);v.view_distance=11;v.view_perspective='PERSP'
    bpy.context.preferences.filepaths.save_version=0
    bpy.context.view_layer.update()
    assert tuple(i for i,s in enumerate(marker) if s)==SELECTED

def dissolve(angle):
    ob=bpy.data.objects[NAME]
    bm=bmesh.new()
    bm.from_mesh(ob.data)
    bm.faces.ensure_lookup_table()
    chosen=[bm.faces[i] for i in SELECTED]
    edges=[]
    for pair in range(3):
        shared=set(chosen[2*pair].edges)&set(chosen[2*pair+1].edges)
        assert len(shared)==1
        e=next(iter(shared))
        assert e.is_manifold
        edges.append(e)
    vertices=sorted({v for f in chosen for v in f.verts},key=lambda v:v.index)
    bm.normal_update()
    bmesh.ops.dissolve_limit(bm,angle_limit=math.radians(angle),
        use_dissolve_boundaries=False,verts=vertices,edges=sorted(edges,key=lambda e:e.index),
        delimit={'NORMAL','MATERIAL','SEAM','SHARP','UV'})
    bm.to_mesh(ob.data);bm.free();ob.data.update()
    bpy.context.view_layer.update()

def write(path,d):
    Path(path).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')

args=sys.argv[sys.argv.index('--')+1:]
if args[0]=='make':
    out=Path(args[1]).resolve();out.mkdir(parents=True,exist_ok=True)
    fixture();source=out/'source.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)
    original=inspect()
    write(out/'original.json',original)
    result={}
    for a in ANGLES:
        bpy.ops.wm.open_mainfile(filepath=str(source))
        dissolve(a)
        d=inspect();result[str(a)]=d
        assert d['objects'][NAME]['counts'][2]==9-ANGLES.index(a)-1, (a,d['objects'][NAME]['counts'])
        assert d['objects']['Unrelated']==original['objects']['Unrelated']
        assert d['objects'][NAME]['materials']==original['objects'][NAME]['materials']
        assert d['objects'][NAME]['matrixWorld']==original['objects'][NAME]['matrixWorld']
        write(out/f'angle-{a}.json',d)
        bpy.ops.wm.save_as_mainfile(filepath=str(out/f'angle-{a}.blend'),compress=True)
    print('UI31_NATIVE_ORACLE',json.dumps({a:d['objects'][NAME]['counts'] for a,d in result.items()}))
elif args[0]=='inspect':
    bpy.ops.wm.open_mainfile(filepath=str(Path(args[1]).resolve()))
    write(args[2],inspect())
else:
    raise ValueError(args)
