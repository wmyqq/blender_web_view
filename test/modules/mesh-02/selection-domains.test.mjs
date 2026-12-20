import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {test} from 'node:test'
import {pickMeshElement,switchMeshSelection} from '../../../src/mesh-selection-domains.mjs'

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
  const hiddenLine=out.split('\n').find(line=>line.startsWith('MESH02_HIDDEN '))
  assert.ok(hiddenLine,'missing Blender hidden-selection case')
  const [v,edgePairs,f]=JSON.parse(hiddenLine.slice('MESH02_HIDDEN '.length))
  const e=mesh.edges.flatMap((edge,i)=>edgePairs.some(pair=>pair.every(x=>edge.includes(x)))?[i]:[])
  assert.deepEqual(switchMeshSelection({...mesh,hidden:{v,e,f}},'v','f',[0,1,2,4,5]),[1])
})

test('selection domain switch excludes hidden source and target elements',()=>{
  const masked={...mesh,hidden:{v:[0],e:[4],f:[1]}}
  assert.deepEqual(switchMeshSelection(masked,'v','e',[0,1,2,4]),[1])
  assert.deepEqual(switchMeshSelection(masked,'f','v',[1]),[])
  assert.deepEqual(switchMeshSelection(masked,'e','v',[4,5]),[2,5])
})

test('point, edge and face explicit history survives only valid SET and XOR picks',()=>{
  for(const mode of ['v','e','f']){
    const first=pickMeshElement(mesh,mode,[],[],0,false)
    const added=pickMeshElement(mesh,mode,first.selected,first.history,1,true)
    assert.deepEqual(added,{selected:[0,1],history:[0,1]},mode)
    assert.deepEqual(pickMeshElement(mesh,mode,added.selected,added.history,1,true),first,mode)
    assert.deepEqual(pickMeshElement(mesh,mode,[0],[],1,true),{selected:[0,1],history:[1]},mode)
    assert.equal(pickMeshElement({...mesh,hidden:{[mode]:[1]}},mode,[0],[0],1,true),null,mode)
    assert.equal(pickMeshElement(mesh,mode,[0],[0],null,true),null,mode)
    assert.deepEqual(pickMeshElement(mesh,mode,[0],[0],null,false),{selected:[],history:[]},mode)
  }
})
