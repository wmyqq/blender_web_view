import test from 'node:test'
import assert from 'node:assert/strict'
import {sharpnessAnglePreflight,offsetEdgeLoopsPreflight} from '../../../src/modules/ui-edge-menu/edge-menu.mjs'
const mesh={vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],edges:[[0,1],[1,2],[2,3],[3,0]],faces:[[0,1,2,3]],edgeFaceCounts:[2,2,2,2],hidden:{v:[],e:[],f:[]},uvInfo:{maps:[]},modifierInfo:[]}
test('MESH87 sharpness by angle admits only all visible edges',()=>{
 assert.equal(sharpnessAnglePreflight(mesh,[0,1,2,3]),true)
 assert.equal(sharpnessAnglePreflight(mesh,[0,1]),false)
 assert.equal(sharpnessAnglePreflight({...mesh,hidden:{v:[],e:[1],f:[]}},[0,1,2,3]),false)
})
test('MESH88 offset edge loops admits bounded visible quad topology and rejects UV/modifier/hidden states',()=>{
 assert.equal(offsetEdgeLoopsPreflight(mesh,[1]),true)
 assert.equal(offsetEdgeLoopsPreflight({...mesh,uvInfo:{maps:['UVMap']}},[1]),false)
 assert.equal(offsetEdgeLoopsPreflight({...mesh,modifierInfo:[{showViewport:true}]},[1]),false)
 assert.equal(offsetEdgeLoopsPreflight({...mesh,faces:[[0,1,2]]},[1]),false)
 assert.equal(offsetEdgeLoopsPreflight({...mesh,hidden:{v:[],e:[1],f:[]}},[1]),false)
})
