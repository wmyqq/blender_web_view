import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

const oracle=String.raw\`import bpy,sys
from pathlib import Path
root=Path(sys.argv[-1])
sys.path[:0]=[str(root/'server/modules/mesh-select-nonmanifold'),str(root/'server/modules/mesh-23'),str(root/'server/modules/mesh-snap-cursor'),str(root/'server/modules/mesh-27')]
from native_nonmanifold import native_select_similar_normal
bpy.ops.wm.read_factory_settings(use_empty=True)
verts=[]; faces=[]
for x in (0,4,8):
    n=len(verts); verts += [(x,0,0),(x+2,0,0),(x+2,2,0),(x,2,0)]; faces.append((n,n+1,n+2,n+3))
mesh=bpy.data.meshes.new('MESH52'); mesh.from_pydata(verts,[],faces); mesh.update()
ob=bpy.data.objects.new('MESH52',mesh); bpy.context.scene.collection.objects.link(ob)
ob.select_set(True); bpy.context.view_layer.objects.active=ob; ob.scale=(2,.5,1.75); ob.rotation_euler=(.2,.4,.7)
mesh.polygons[1].hide=True
req={'kind':'SIMILAR_FACE_NORMAL','mode':'f','ids':[0,1,2],'history':[1,0],'threshold':.01,'compare':'EQUAL'}
got=native_select_similar_normal(ob,req,editable=lambda _:True,selectable=True,limit=1000)
assert got['ids']==[0,2],got
assert got['history']==[0],got
try: native_select_similar_normal(ob,{**req,'ids':[0,0],'history':[0]},editable=lambda _:True,selectable=True,limit=1000)
except ValueError: pass
else: raise AssertionError('duplicate seed accepted')
print('MESH52_NATIVE_PASS',bpy.app.version_string)
\`

test('MESH-52 native Select Similar multi-seed hidden filtering', {timeout:120000}, async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'mesh52-'))
  try {
    const fixture=path.join(dir,'oracle.py'); await fs.writeFile(fixture,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',fixture,'--',process.cwd()],{encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH52_NATIVE_PASS 4\\.3\\.2/)
  } finally { await fs.rm(dir,{recursive:true,force:true}) }
})
