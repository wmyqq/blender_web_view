import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

const root=process.cwd()
const oracle=`import bpy,sys
from pathlib import Path
root=Path(sys.argv[-1])
sys.path[:0]=[str(root/'server/modules/mesh-select-nonmanifold'),str(root/'server/modules/mesh-23'),str(root/'server/modules/mesh-snap-cursor'),str(root/'server/modules/mesh-27')]
from native_nonmanifold import native_select_similar_vertex_normal
bpy.ops.wm.read_factory_settings(use_empty=True)

# Two disconnected CCW triangles (+Z vertex normals) and one reversed triangle (-Z).
verts=[];faces=[]
for x,reverse in ((0,False),(3,False),(6,True)):
    base=len(verts)
    verts += [(x,0,0),(x+1,0,0),(x,1,0)]
    faces.append((base,base+2,base+1) if reverse else (base,base+1,base+2))
me=bpy.data.meshes.new('MESH73 Vertex Normal');me.from_pydata(verts,[],faces);me.update()
ob=bpy.data.objects.new('MESH73 Vertex Normal',me)
bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob
ob.select_set(True)
for vertex in me.vertices: vertex.select=False
me.vertices[0].select=True
ob.update_tag()
bpy.context.view_layer.update()

coords=tuple(tuple(v.co) for v in me.vertices)
edges=tuple(tuple(e.vertices) for e in me.edges)
polys=tuple(tuple(p.vertices) for p in me.polygons)
vsel=tuple(bool(v.select) for v in me.vertices)
esel=tuple(bool(e.select) for e in me.edges)
fsel=tuple(bool(p.select) for p in me.polygons)
vhide=tuple(bool(v.hide) for v in me.vertices)
ehide=tuple(bool(e.hide) for e in me.edges)
fhide=tuple(bool(p.hide) for p in me.polygons)

def unchanged():
    assert bpy.context.view_layer.objects.active==ob and ob.select_get()
    assert tuple(tuple(v.co) for v in me.vertices)==coords
    assert tuple(tuple(e.vertices) for e in me.edges)==edges
    assert tuple(tuple(p.vertices) for p in me.polygons)==polys
    assert tuple(bool(v.select) for v in me.vertices)==vsel
    assert tuple(bool(e.select) for e in me.edges)==esel
    assert tuple(bool(p.select) for p in me.polygons)==fsel
    assert tuple(bool(v.hide) for v in me.vertices)==vhide
    assert tuple(bool(e.hide) for e in me.edges)==ehide
    assert tuple(bool(p.hide) for p in me.polygons)==fhide

r=native_select_similar_vertex_normal(
    ob,{'kind':'SIMILAR_VERT_NORMAL','mode':'v','ids':[0],'history':[0],
        'threshold':0.0,'compare':'EQUAL'},
    editable=lambda _:True,selectable=True,limit=1000)
# Blender's native VERT_NORMAL selects all vertices sharing +Z, preserving the seed history.
assert r['kind']=='SIMILAR_VERT_NORMAL' and r['mode']=='v' and r['extend'] is True,r
assert r['ids']==[0,1,2,3,4,5],r
assert r['history']==[0],r
unchanged()

for bad in (
    {'kind':'SIMILAR_VERT_NORMAL','mode':'v','ids':[],'history':[],
     'threshold':0.0,'compare':'EQUAL'},
    {'kind':'SIMILAR_VERT_NORMAL','mode':'v','ids':[0],'history':[0],
     'threshold':1.01,'compare':'GREATER'},
    {'kind':'SIMILAR_VERT_NORMAL','mode':'f','ids':[0],'history':[0],
     'threshold':0.0,'compare':'EQUAL'},
):
    try:
        native_select_similar_vertex_normal(ob,bad,editable=lambda _:True,selectable=True,limit=1000)
    except ValueError:
        pass
    else:
        raise AssertionError('invalid vertex-normal selection must be refused')
    unchanged()

print('MESH73_VERTEX_NORMAL_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-73 native Select Similar Vertex Normal preserves geometry and seed history',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh73-'))
  try{
    const p=path.join(dir,'oracle.py')
    await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH73_VERTEX_NORMAL_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})
