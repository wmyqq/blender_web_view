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
from native_nonmanifold import native_select_similar_direction
bpy.ops.wm.read_factory_settings(use_empty=True)
# Three disconnected edge groups: edges 0 and 1 point along +X, edge 2 is
# diagonal.  Native EDGE_DIR with a zero angular threshold must retain only
# the exact-direction pair, without mutating the original source mesh.
verts=[(0,0,0),(1,0,0), (3,0,0),(4,0,0), (6,0,0),(7,1,0)]
me=bpy.data.meshes.new('M78');me.from_pydata(verts,[(0,1),(2,3),(4,5)],[]);me.update()
ob=bpy.data.objects.new('M78',me);bpy.context.scene.collection.objects.link(ob);ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.context.view_layer.update()
# Keep a non-seed source edge selected as a zero-write witness.
me.edges[2].select=True;me.edges[2].hide=False
before=(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,tuple(e.vertices),e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons),ob.name,bpy.context.view_layer.objects.active.name)
r=native_select_similar_direction(ob,{'kind':'SIMILAR_EDGE_DIRECTION','mode':'e','ids':[0],'history':[0],'threshold':0.0,'compare':'EQUAL'},editable=lambda _:True,selectable=True,limit=1000)
assert r['ids']==[0,1],r
assert r['history']==[0],r
assert r['kind']=='SIMILAR_EDGE_DIRECTION' and r['mode']=='e' and r['extend'] is True and r['threshold']==0.0 and r['compare']=='EQUAL',r
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,tuple(e.vertices),e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons),ob.name,bpy.context.view_layer.objects.active.name)
try:
    native_select_similar_direction(ob,{'kind':'SIMILAR_EDGE_DIRECTION','mode':'e','ids':[],'history':[],'threshold':0.0,'compare':'EQUAL'},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('empty seed must be refused')
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,tuple(e.vertices),e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons),ob.name,bpy.context.view_layer.objects.active.name)
try:
    native_select_similar_direction(ob,{'kind':'SIMILAR_EDGE_DIRECTION','mode':'e','ids':[0],'history':[0],'threshold':0.0,'compare':'GREATER'},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('direction only accepts native EQUAL comparison')
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,tuple(e.vertices),e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons),ob.name,bpy.context.view_layer.objects.active.name)
print('MESH78_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-78 native Select Similar Edge Direction preserves source and refuses empty seeds',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh78-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH78_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})
