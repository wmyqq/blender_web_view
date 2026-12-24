import test from 'node:test'
import assert from 'node:assert/strict'
import {linkedPickSelection,linkedSelection} from '../../../src/linked-select.mjs'
const mesh={vertices:[[0,0,0],[1,0,0],[2,0,0],[5,0,0],[6,0,0],[10,0,0]],edges:[[0,1],[1,2],[3,4]],faces:[],hidden:{v:[],e:[],f:[]}}
test('hover L adds and Shift+L removes only hovered component, preserving unrelated selection and existing pick history',()=>{
 const set=[4,5],history=[4,5]
 assert.deepEqual(linkedPickSelection(mesh,'v',0,set,history),{selected:[4,5,0,1,2],history:[4,5],component:[0,1,2]})
 assert.deepEqual(linkedPickSelection(mesh,'v',1,[4,1,0,2,5],[1,4,0,5],true),{selected:[4,5],history:[4,5],component:[1,0,2]})
 assert.deepEqual(linkedPickSelection(mesh,'e',0,[2],[2]),{selected:[2,0,1],history:[2],component:[0,1]})
 assert.deepEqual(linkedPickSelection(mesh,'e',1,[0,1,2],[0,2],true),{selected:[2],history:[2],component:[1,0]})
 assert.deepEqual(set,[4,5]);assert.deepEqual(history,[4,5])
 // Ctrl+L remains the existing selected-seed expansion, including loose points.
 assert.deepEqual(linkedSelection(mesh,'v',[5]),[5])
})
test('face/default seam, isolated point, hidden seed and endpoint, stale invalid or duplicate selection fail closed',()=>{
 for(const [m,mode,seed,selected] of [[mesh,'f',0,[]],[mesh,'v',5,[]],[mesh,'v',-1,[]],
  [{...mesh,hidden:{v:[0]}},'v',0,[]],[{...mesh,hidden:{v:[0]}},'e',0,[]],
  [{...mesh,hidden:{e:[0]}},'v',0,[]],[{...mesh,hidden:{e:[0]}},'e',0,[]],
  [{...mesh,hidden:{v:[4]}},'v',0,[4]],[mesh,'v',0,[4,4]],[mesh,'v',0,[99]]])assert.equal(linkedPickSelection(m,mode,seed,selected,[]),null)
 const hidden={...mesh,hidden:{e:[1]}}
 assert.deepEqual(linkedPickSelection(hidden,'v',0,[4],[4]),{selected:[4,0,1],history:[4],component:[0,1]})
 assert.deepEqual(linkedPickSelection(hidden,'e',0,[2],[2]),{selected:[2,0],history:[2],component:[0]})
})
