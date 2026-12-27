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
from native_nonmanifold import native_select_similar_edge_faces
bpy.ops.wm.read_factory_settings(use_empty=True)
# Two disconnected pairs of triangles sharing one edge each (two incident faces),
# plus one isolated triangle. Native EDGE_FACES should match only the two interior
# pair edges, while boundary edges have one incident face.
verts=[];faces=[]
def pair(x):
    b=len(verts)
    verts.extend([(x,0,0),(x+1,0,0),(x,1,0),(x,0,1)])
    faces.extend([(b,b+1,b+2),(b,b+1,b+3)])
pair(0);pair(3)
b=len(verts);verts.extend([(6,0,0),(7,0,0),(6,1,0)]);faces.append((b,b+1,b+2))
me=bpy.data.meshes.new('M77');me.from_pydata(verts,[],faces);me.update()
ob=bpy.data.objects.new('M77',me);bpy.context.scene.collection.objects.link(ob);ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.context.view_layer.update()
# Mark a non-seed element to prove the source selection is not touched.
me.edges[2].select=True;me.edges[2].hide=False
before=(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons),ob.name,bpy.context.view_layer.objects.active.name)
r=native_select_similar_edge_faces(ob,{'kind':'SIMILAR_EDGE_FACES','mode':'e','ids':[1],'history':[1],'compare':'EQUAL'},editable=lambda _:True,selectable=True,limit=1000)
assert r['ids']==[1,6],r
assert r['history']==[1],r
assert r['kind']=='SIMILAR_EDGE_FACES' and r['mode']=='e' and r['extend'] is True and r['compare']=='EQUAL',r
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons),ob.name,bpy.context.view_layer.objects.active.name)
try:
    native_select_similar_edge_faces(ob,{'kind':'SIMILAR_EDGE_FACES','mode':'e','ids':[],'history':[],'compare':'EQUAL'},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('empty seed must be refused')
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons),ob.name,bpy.context.view_layer.objects.active.name)
print('MESH77_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-77 native Select Similar Edge Faces preserves source connectivity and refuses empty seeds',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh77-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH77_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})
