import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

const root=process.cwd()
const oracle=`import bpy,sys,math
from pathlib import Path
root=Path(sys.argv[-1])
sys.path[:0]=[str(root/'server/modules/mesh-select-nonmanifold'),str(root/'server/modules/mesh-23'),str(root/'server/modules/mesh-snap-cursor'),str(root/'server/modules/mesh-27')]
from native_nonmanifold import native_select_similar_edge_angle
bpy.ops.wm.read_factory_settings(use_empty=True)
verts=[];faces=[];bases=[]
for x,theta in ((0,math.pi/2),(3,math.pi/2),(6,math.pi/4)):
    base=len(verts);bases.append(base)
    verts += [(x,0,0),(x,0,1),(x+1,0,0),(x+math.cos(theta),math.sin(theta),0)]
    faces += [(base,base+1,base+2),(base+1,base,base+3)]
me=bpy.data.meshes.new('M65');me.from_pydata(verts,[],faces);me.update()
ob=bpy.data.objects.new('M65',me);bpy.context.scene.collection.objects.link(ob);ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.context.view_layer.update()
def shared(base):
    return next(e.index for e in me.edges if set(e.vertices)=={base,base+1})
ids=[shared(b) for b in bases]
before=(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons))
r=native_select_similar_edge_angle(ob,{'kind':'SIMILAR_EDGE_FACE_ANGLE','mode':'e','ids':[ids[0]],'history':[ids[0]],'threshold':0.01,'compare':'EQUAL'},editable=lambda _:True,selectable=True,limit=1000)
assert r['ids']==ids[:2],(r,ids)
assert r['history']==[ids[0]],r
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons))
try:
    native_select_similar_edge_angle(ob,{'kind':'SIMILAR_EDGE_FACE_ANGLE','mode':'e','ids':[],'history':[],'threshold':0.01,'compare':'EQUAL'},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('empty seed must be refused')
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons))
print('MESH65_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-65 native Select Similar Edge Face Angle preserves mesh and refuses empty seeds',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh65-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH65_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})
