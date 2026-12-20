import assert from 'node:assert/strict'
import test from 'node:test'
import {linkedSelection} from '../src/linked-select.mjs'
const m={vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[2,0,0],[2,-1,0],[1,-1,0],
                   [0,0,.5],[1,0,.5],[1,1,.5],[0,1,.5],[2,.4,0],[3,.4,0]],
 edges:[[0,1],[1,2],[2,3],[3,0],[1,6],[6,5],[5,4],[4,1],[7,8],[8,9],[9,10],[10,7],[4,11],[11,12]],
 faces:[[0,1,2,3],[1,6,5,4],[7,8,9,10]]}
const sort=a=>[...a].sort((x,y)=>x-y)
test('connected vertices and edges reach a point-join but not a visually overlapping island',()=>{
  assert.deepEqual(sort(linkedSelection(m,'v',[0])),[0,1,2,3,4,5,6,11,12])
  assert.deepEqual(sort(linkedSelection(m,'e',[0])),[0,1,2,3,4,5,6,7,12,13])
  assert.deepEqual(linkedSelection(m,'f',[0]),[0])
  assert.deepEqual(sort(linkedSelection(m,'v',[0,7])),[0,1,2,3,4,5,6,7,8,9,10,11,12])
})
test('hidden bridges never select concealed geometry or its isolated neighbor',()=>{
  assert.deepEqual(sort(linkedSelection({...m,hidden:{v:[1]}},'v',[0])),[0,2,3])
  assert.deepEqual(linkedSelection({...m,hidden:{f:[2]}},'f',[2]),[])
  assert.deepEqual(linkedSelection({...m,hidden:{e:[0]}},'e',[0]),[])
  assert.deepEqual(linkedSelection(m,'v',[999]),[])
})
test('adjacent visible faces connect across an edge, not across a hidden edge',()=>{
  const n={...m,faces:[[0,1,2,3],[0,1,6,5]],edges:m.edges.concat([[5,0]])}
  assert.deepEqual(linkedSelection(n,'f',[0]),[0,1])
  assert.deepEqual(linkedSelection({...n,hidden:{e:[0]}},'f',[0]),[0])
})

test('an edge fan with 16,000 spokes expands the common hub only once',()=>{
  const count=16000
  const fan={vertices:Array(count+1).fill([0,0,0]),edges:Array.from({length:count},(_,i)=>[0,i+1]),faces:[]}
  const linked=linkedSelection(fan,'e',[0])
  assert.equal(linked.length,count)
  assert.equal(linked[count-1],count-1)
})
