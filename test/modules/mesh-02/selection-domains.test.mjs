import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {test} from 'node:test'
import {switchMeshSelection} from '../../../src/mesh-selection-domains.mjs'

const mesh={
  vertices:Array.from({length:6},(_,i)=>[i%3,Math.floor(i/3),0]),
  edges:[[0,1],[1,4],[4,3],[3,0],[1,2],[2,5],[5,4]],
  faces:[[0,1,4,3],[1,2,5,4]],
}
const cases={
  vert_pair_edge:['v','e',[0,1]],
  vert_partial_face:['v','f',[0,1,4]],
  vert_full_face:['v','f',[0,1,4,3]],
  edge_partial_face:['e','f',[0,1,2]],
  edge_full_face:['e','f',[0,1,2,3]],
  edge_to_vert:['e','v',[0,1]],
  face_to_vert:['f','v',[0]],
  face_to_edge:['f','e',[0]],
}
test('ordinary selection domain switches match installed Blender on directed cases',()=>{
  const path=fileURLToPath(new URL('native-mode-switch.py',import.meta.url))
  const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','-Y','-t','2','--python-exit-code','13','--python',path],{encoding:'utf8',timeout:30_000})
  const seen=new Set()
  for(const line of out.split('\n').filter(v=>v.startsWith('MESH02 '))){
    const [name,,verts,edges,faces]=JSON.parse(line.slice(7))
    const [from,to,ids]=cases[name]
    const result=switchMeshSelection(mesh,from,to,ids)
    const actual=to==='e'?result.map(i=>[...mesh.edges[i]].sort()).sort():result
    assert.deepEqual(actual,{v:verts,e:edges,f:faces}[to],name)
    seen.add(name)
  }
  assert.deepEqual([...seen].sort(),Object.keys(cases).sort())
})

test('selection domain switch excludes hidden source and target elements',()=>{
  const masked={...mesh,hidden:{v:[0],e:[4],f:[1]}}
  assert.deepEqual(switchMeshSelection(masked,'v','e',[0,1,2,4]),[1])
  assert.deepEqual(switchMeshSelection(masked,'f','v',[1]),[])
  assert.deepEqual(switchMeshSelection(masked,'e','v',[4,5]),[2,5])
})
