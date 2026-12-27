import test from 'node:test'
import assert from 'node:assert/strict'
import {unsubdividePreflight} from '../../../src/modules/ui-edge-menu/edge-menu.mjs'
const cube={vertices:[[0,0,0]],edges:Array.from({length:12},(_,i)=>[i%8,(i+1)%8]),faces:Array.from({length:6},()=>[0,1,2,3]),edgeFaceCounts:Array(12).fill(2),hidden:{v:[],e:[],f:[]},uvInfo:{maps:[]}}
test('MESH86 Un-Subdivide preflight requires all visible closed-manifold quad edges',()=>{
 assert.equal(unsubdividePreflight(cube,cube.edges.map((_,i)=>i)),true)
 assert.equal(unsubdividePreflight(cube,cube.edges.map((_,i)=>i).slice(1)),false)
 assert.equal(unsubdividePreflight({...cube,edgeFaceCounts:Array(12).fill(1)},cube.edges.map((_,i)=>i)),false)
 assert.equal(unsubdividePreflight({...cube,hidden:{v:[],e:[0],f:[]}},cube.edges.map((_,i)=>i)),false)
 assert.equal(unsubdividePreflight({...cube,uvInfo:{maps:['UVMap']}},cube.edges.map((_,i)=>i)),false)
 assert.equal(unsubdividePreflight({...cube,faces:[[0,1,2]]},cube.edges.map((_,i)=>i)),false)
})
