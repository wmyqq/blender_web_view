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
from native_nonmanifold import native_select_similar_edge_freestyle,native_freestyle_available
bpy.ops.wm.read_factory_settings(use_empty=True)
verts=[];faces=[]
for x in (0,4,8):
    base=len(verts);verts += [(x,0,0),(x+2,0,0),(x+2,2,0),(x,2,0)];faces.append((base,base+1,base+2,base+3))
me=bpy.data.meshes.new('M69');me.from_pydata(verts,[],faces);me.update()
ob=bpy.data.objects.new('M69',me);bpy.context.scene.collection.objects.link(ob);ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.context.view_layer.update()
if not native_freestyle_available('EDGE_FREESTYLE'):
    print('MESH69_NATIVE_SKIP',bpy.app.version_string);raise SystemExit(0)
me.edges[0].use_freestyle_mark=True;me.edges[4].use_freestyle_mark=True
flags=tuple(bool(e.use_freestyle_mark) for e in me.edges)
topo=tuple(tuple(e.vertices) for e in me.edges)
selection=tuple(bool(e.select) for e in me.edges)
r=native_select_similar_edge_freestyle(ob,{'kind':'SIMILAR_EDGE_FREESTYLE','mode':'e','ids':[0],'history':[0]},editable=lambda _:True,selectable=True,limit=1000)
assert r['ids']==[0,4],r
assert r['history']==[0],r
assert r['kind']=='SIMILAR_EDGE_FREESTYLE' and r['mode']=='e',r
assert tuple(bool(e.use_freestyle_mark) for e in me.edges)==flags
assert tuple(tuple(e.vertices) for e in me.edges)==topo
assert tuple(bool(e.select) for e in me.edges)==selection
try:
    native_select_similar_edge_freestyle(ob,{'kind':'SIMILAR_EDGE_FREESTYLE','mode':'e','ids':[],'history':[]},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('empty seed must be refused')
assert tuple(bool(e.use_freestyle_mark) for e in me.edges)==flags
assert tuple(tuple(e.vertices) for e in me.edges)==topo
print('MESH69_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-69 native Select Similar Edge Freestyle preserves marks and refuses empty seeds',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh69-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH69_NATIVE_(?:PASS|SKIP) 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})
