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
from native_nonmanifold import native_select_similar_edge_sharpness
bpy.ops.wm.read_factory_settings(use_empty=True)
verts=[];faces=[]
for x in (0,3,6):
    base=len(verts);verts += [(x,0,0),(x+1,0,0),(x+1,1,0),(x,1,0)];faces.append((base,base+1,base+2,base+3))
me=bpy.data.meshes.new('M59');me.from_pydata(verts,[],faces);me.update()
ob=bpy.data.objects.new('M59',me);bpy.context.scene.collection.objects.link(ob);ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.context.view_layer.update()
me.edges[0].use_edge_sharp=True;me.edges[4].use_edge_sharp=True
before=(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.use_edge_sharp,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons))
r=native_select_similar_edge_sharpness(ob,{'kind':'SIMILAR_EDGE_SHARPNESS','mode':'e','ids':[0],'history':[0]},editable=lambda _:True,selectable=True,limit=1000)
assert r['ids']==[0,4],r
assert r['history']==[0],r
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.use_edge_sharp,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons))
try:
    native_select_similar_edge_sharpness(ob,{'kind':'SIMILAR_EDGE_SHARPNESS','mode':'e','ids':[],'history':[]},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('empty seed must be refused')
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.use_edge_sharp,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons))
print('MESH59_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-59 native Select Similar Edge Sharpness preserves sharp flags and refuses empty seeds',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh59-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH59_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})
