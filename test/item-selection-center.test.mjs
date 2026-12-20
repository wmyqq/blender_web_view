import test from 'node:test'
import assert from 'node:assert/strict'
import {itemSelectionCenter} from '../src/item-selection-center.mjs'
const mesh={vertices:[[0,0,0],[2,0,0],[0,2,0],[8,2,2]],faces:[[0,1,2],[1,2,3]],edges:[[0,1],[1,2]],
 matrix:[0,-2,0,20,3,0,0,-1,0,0,4,5,0,0,0,1]}
test('face median weights each vertex once and transforms the point in object world axes',()=>{
 assert.deepEqual(itemSelectionCenter(mesh,'f',[0,1]),{count:4,local:[2.5,1,.5],world:[18,6.5,7]})
})
test('edge median deduplicates the shared endpoint and ignores hide-mask entries',()=>{
 const hidden={...mesh,hidden:{e:[1]}}
 assert.deepEqual(itemSelectionCenter(hidden,'e',[0,1]),{count:2,local:[1,0,0],world:[20,2,5]})
 assert.equal(itemSelectionCenter({...mesh,hidden:{v:[0]}},'v',[0]),null)
 assert.equal(itemSelectionCenter(mesh,'f',[4]),null)
})
