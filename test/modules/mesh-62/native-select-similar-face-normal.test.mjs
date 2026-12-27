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
from native_nonmanifold import native_select_similar_normal
bpy.ops.wm.read_factory_settings(use_empty=True)
verts=[];faces=[]
for x,reverse in ((0,False),(3,False),(6,True)):
    base=len(verts);verts += [(x,0,0),(x+1,0,0),(x+1,1,0),(x,1,0)]
    faces.append((base,base+1,base+2,base+3) if not reverse else (base+3,base+2,base+1,base))
me=bpy.data.meshes.new('M62');me.from_pydata(verts,[],faces);me.update()
ob=bpy.data.objects.new('M62',me);bpy.context.scene.collection.objects.link(ob);ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.context.view_layer.update()
before=(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((p.index,p.select,p.hide) for p in me.polygons),tuple((e.index,e.select,e.hide) for e in me.edges))
r=native_select_similar_normal(ob,{'kind':'SIMILAR_FACE_NORMAL','mode':'f','ids':[0],'history':[0],'threshold':0.0,'compare':'EQUAL'},editable=lambda _:True,selectable=True,limit=1000)
assert r['ids']==[0,1],r
assert r['history']==[0],r
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((p.index,p.select,p.hide) for p in me.polygons),tuple((e.index,e.select,e.hide) for e in me.edges))
try:
    native_select_similar_normal(ob,{'kind':'SIMILAR_FACE_NORMAL','mode':'f','ids':[],'history':[],'threshold':0.0,'compare':'EQUAL'},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('empty seed must be refused')
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((p.index,p.select,p.hide) for p in me.polygons),tuple((e.index,e.select,e.hide) for e in me.edges))
print('MESH62_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-62 native Select Similar Face Normal preserves mesh and refuses empty seeds',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh62-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH62_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})
