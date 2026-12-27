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
from native_nonmanifold import native_select_similar_vertex_edges
bpy.ops.wm.read_factory_settings(use_empty=True)
# Two disconnected degree-2 centers (0 and 3), plus one degree-3
# center; the native connectivity count is therefore observable.
verts=[(0,0,0),(1,0,0),(-1,0,0),(3,0,0),(4,0,0),(2,0,0),(6,0,0),(7,0,0),(5,0,0),(6,1,0)]
edges=[(0,1),(0,2),(3,4),(3,5),(6,7),(6,8),(6,9)]
me=bpy.data.meshes.new('M74');me.from_pydata(verts,edges,[]);me.update()
ob=bpy.data.objects.new('M74',me);bpy.context.scene.collection.objects.link(ob);ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.context.view_layer.update()
me.vertices[1].select=True;me.vertices[4].select=True
before=(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons),ob.name,bpy.context.view_layer.objects.active.name)
r=native_select_similar_vertex_edges(ob,{'kind':'SIMILAR_VERT_EDGES','mode':'v','ids':[0],'history':[0],'compare':'EQUAL'},editable=lambda _:True,selectable=True,limit=1000)
assert r['ids']==[0,3],r
assert r['history']==[0],r
assert r['kind']=='SIMILAR_VERT_EDGES' and r['mode']=='v' and r['extend'] is True,r
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons),ob.name,bpy.context.view_layer.objects.active.name)
try:
    native_select_similar_vertex_edges(ob,{'kind':'SIMILAR_VERT_EDGES','mode':'v','ids':[],'history':[],'compare':'EQUAL'},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('empty seed must be refused')
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons),ob.name,bpy.context.view_layer.objects.active.name)
print('MESH74_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-74 native Select Similar Vertex Edges preserves connectivity and refuses empty seeds',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh74-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH74_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})
