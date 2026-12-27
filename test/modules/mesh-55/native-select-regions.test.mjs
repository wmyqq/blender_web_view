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
from native_nonmanifold import native_select_similar_face_regions
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add(size=2, location=(0,0,0))
o=bpy.context.object
before=(tuple((v.co.x,v.co.y,v.co.z) for v in o.data.vertices),tuple((p.index,p.select,p.hide) for p in o.data.polygons),tuple((e.index,e.select,e.hide) for e in o.data.edges))
r=native_select_similar_face_regions(o,{'kind':'SIMILAR_FACE_REGIONS','mode':'f','ids':[0,1,4,5],'history':[0,1,4,5]},editable=lambda _:True,selectable=True,limit=1000)
assert r['ids']==[0,1,2,3,4,5],r
assert r['history']==[0,1,4,5],r
assert r['extend'] is True
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in o.data.vertices),tuple((p.index,p.select,p.hide) for p in o.data.polygons),tuple((e.index,e.select,e.hide) for e in o.data.edges))
try:
    native_select_similar_face_regions(o,{'kind':'SIMILAR_FACE_REGIONS','mode':'f','ids':[0],'history':[0]},editable=lambda _:True,selectable=True,limit=1000)
except ValueError as e:
    assert '至少两个' in str(e),e
else:
    raise AssertionError('single seed must be refused')
print('MESH55_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-55 native Select Similar Face Regions expands a multi-face seed and refuses underspecified input',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh55-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH55_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})
