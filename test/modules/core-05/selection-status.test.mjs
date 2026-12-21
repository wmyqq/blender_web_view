import test from 'node:test'
import assert from 'node:assert/strict'
import {selectionStatus} from '../../../src/modules/core-05/selection-status.mjs'

const mesh={
  editable:true,count:[4,4,1],vertices:[[0,0,0],[0,1,0],[1,1,0],[1,0,0]],
  edges:[[0,1],[1,2],[2,3],[3,0]],faces:[[0,1,2,3]],
}
const editing={editing:true}
test('selection counts resolved by editable domain, without changing raw totals',()=>{
  assert.deepEqual(selectionStatus(mesh,'v',[0,0,1,-1,40],editing),{totals:[4,4,1],selected:[2,1,0]})
  assert.deepEqual(selectionStatus(mesh,'e',[0,1],editing).selected,[3,2,0])
  assert.deepEqual(selectionStatus(mesh,'f',[0],editing).selected,[4,4,1])
  assert.deepEqual(selectionStatus(mesh,'f',[],editing).selected,[0,0,0])
  assert.deepEqual(selectionStatus({...mesh,hidden:{v:[0],e:[0,3],f:[0]}},'v',[0,1,2,3],editing),{totals:[4,4,1],selected:[3,2,0]})
})
test('object and timeline modes do not display edit selection',()=>{
  assert.equal(selectionStatus(mesh,'f',[0]).selected,null)
  assert.equal(selectionStatus(mesh,'f',[0],{editing:true,previewing:true}).selected,null)
  assert.equal(selectionStatus({...mesh,editable:false},'f',[0],editing).selected,null)
})

test('face counts agree with domain switches across hidden and shared boundaries',async()=>{
  const {switchMeshSelection}=await import('../../../src/mesh-selection-domains.mjs')
  const graph={...mesh,count:[6,7,2],
    vertices:[...mesh.vertices,[2,0,0],[2,1,0]],
    edges:[...mesh.edges,[3,4],[4,5],[5,2]],
    faces:[mesh.faces[0],[3,4,5,2]],
  }
  for(const hidden of [{},{e:[2]},{v:[2],f:[1]},{v:[0,3],e:[4],f:[0]}]){
    const snapshot={...graph,hidden}
    for(const ids of [[],[0],[1],[0,1,0,23,-1]]){
      const valid=[...new Set(switchMeshSelection(snapshot,'f','f',ids))]
      const expected=['v','e','f'].map(to=>switchMeshSelection(snapshot,'f',to,valid).length)
      assert.deepEqual(selectionStatus(snapshot,'f',ids,editing).selected,expected)
    }
  }
})
