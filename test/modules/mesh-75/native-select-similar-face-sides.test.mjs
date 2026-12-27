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
from native_nonmanifold import native_select_similar_face_sides
bpy.ops.wm.read_factory_settings(use_empty=True)
# Two disconnected quads and one disconnected triangle. FACE_SIDES/EQUAL
# must select exactly the two four-sided faces, using Blender's native operator.
verts=[
    (0,0,0),(1,0,0),(1,1,0),(0,1,0),
    (3,0,0),(4,0,0),(4,1,0),(3,1,0),
    (6,0,0),(7,0,0),(6.5,1,0),
]
faces=[(0,1,2,3),(4,5,6,7),(8,9,10)]
me=bpy.data.meshes.new('M75');me.from_pydata(verts,[],faces);me.update()
ob=bpy.data.objects.new('M75',me);bpy.context.scene.collection.objects.link(ob);ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.context.view_layer.update()
# Deliberately nonuniform source markers to prove this is read-only.
me.polygons[0].select=True;me.polygons[2].select=True
me.edges[0].select=True;me.edges[-1].hide=True
before=(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.loop_total,p.select,p.hide) for p in me.polygons),ob.name,bpy.context.view_layer.objects.active.name)
r=native_select_similar_face_sides(ob,{'kind':'SIMILAR_FACE_SIDES','mode':'f','ids':[0],'history':[0],'compare':'EQUAL'},editable=lambda _:True,selectable=True,limit=1000)
assert r['ids']==[0,1],r
assert r['history']==[0],r
assert r['kind']=='SIMILAR_FACE_SIDES' and r['mode']=='f' and r['extend'] is True and r['compare']=='EQUAL',r
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.loop_total,p.select,p.hide) for p in me.polygons),ob.name,bpy.context.view_layer.objects.active.name)
# Empty seeds are an invalid native similarity query and must not write state.
try:
    native_select_similar_face_sides(ob,{'kind':'SIMILAR_FACE_SIDES','mode':'f','ids':[],'history':[],'compare':'EQUAL'},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('empty face seed must be refused')
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.loop_total,p.select,p.hide) for p in me.polygons),ob.name,bpy.context.view_layer.objects.active.name)
print('MESH75_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-75 native Select Similar Face Sides preserves geometry and refuses empty seeds',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh75-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH75_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})
