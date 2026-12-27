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
from native_nonmanifold import native_select_similar_vertex_groups
bpy.ops.wm.read_factory_settings(use_empty=True)
me=bpy.data.meshes.new('M67');me.from_pydata([(0,0,0),(1,0,0),(0,1,0),(3,0,0),(4,0,0),(3,1,0)],[],[(0,1,2),(3,4,5)]);me.update()
ob=bpy.data.objects.new('M67',me);bpy.context.scene.collection.objects.link(ob);ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.context.view_layer.update()
g=ob.vertex_groups.new(name='Group');g.add([0,1,3,4],1.0,'REPLACE')
before=(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((v.index,tuple(sorted((m.group,m.weight) for m in v.groups))) for v in me.vertices),tuple((p.index,p.select,p.hide) for p in me.polygons),tuple((e.index,e.select,e.hide) for e in me.edges))
r=native_select_similar_vertex_groups(ob,{'kind':'SIMILAR_VERT_GROUPS','mode':'v','ids':[0],'history':[0]},editable=lambda _:True,selectable=True,limit=1000)
assert r['ids']==[0,1,3,4],r
assert r['history']==[0],r
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((v.index,tuple(sorted((m.group,m.weight) for m in v.groups))) for v in me.vertices),tuple((p.index,p.select,p.hide) for p in me.polygons),tuple((e.index,e.select,e.hide) for e in me.edges))
try:
    native_select_similar_vertex_groups(ob,{'kind':'SIMILAR_VERT_GROUPS','mode':'v','ids':[],'history':[]},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('empty seed must be refused')
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((v.index,tuple(sorted((m.group,m.weight) for m in v.groups))) for v in me.vertices),tuple((p.index,p.select,p.hide) for p in me.polygons),tuple((e.index,e.select,e.hide) for e in me.edges))
print('MESH67_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-67 native Select Similar Vertex Groups preserves weights and refuses empty seeds',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh67-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH67_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})
