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
from native_nonmanifold import native_select_similar_face_freestyle,native_freestyle_available
bpy.ops.wm.read_factory_settings(use_empty=True)
verts=[];faces=[]
for x in (0,3,6):
    base=len(verts);verts += [(x,0,0),(x+1,0,0),(x,1,0)];faces.append((base,base+1,base+2))
me=bpy.data.meshes.new('M72');me.from_pydata(verts,[],faces);me.update()
ob=bpy.data.objects.new('M72',me);bpy.context.scene.collection.objects.link(ob);ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.context.view_layer.update()
if not native_freestyle_available('FACE_FREESTYLE'):
    print('MESH72_NATIVE_SKIP',bpy.app.version_string);raise SystemExit(0)
me.polygons[0].use_freestyle_mark=True;me.polygons[1].use_freestyle_mark=True
flags=tuple(bool(f.use_freestyle_mark) for f in me.polygons)
topo=tuple(tuple(f.vertices) for f in me.polygons)
selection=tuple(bool(f.select) for f in me.polygons)
r=native_select_similar_face_freestyle(ob,{'kind':'SIMILAR_FACE_FREESTYLE','mode':'f','ids':[0],'history':[0]},editable=lambda _:True,selectable=True,limit=1000)
assert r['ids']==[0,1],r
assert r['history']==[0],r
assert r['kind']=='SIMILAR_FACE_FREESTYLE' and r['mode']=='f' and r['extend'] is True,r
assert tuple(bool(f.use_freestyle_mark) for f in me.polygons)==flags
assert tuple(tuple(f.vertices) for f in me.polygons)==topo
assert tuple(bool(f.select) for f in me.polygons)==selection
try:
    native_select_similar_face_freestyle(ob,{'kind':'SIMILAR_FACE_FREESTYLE','mode':'f','ids':[],'history':[]},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('empty seed must be refused')
assert tuple(bool(f.use_freestyle_mark) for f in me.polygons)==flags
assert tuple(tuple(f.vertices) for f in me.polygons)==topo
print('MESH72_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-72 native Select Similar Face Freestyle preserves marks and refuses empty seeds',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh72-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH72_NATIVE_(?:PASS|SKIP) 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})
