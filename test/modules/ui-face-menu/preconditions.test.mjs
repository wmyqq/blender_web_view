import test from 'node:test'
import assert from 'node:assert/strict'
import {beautifyFacesPreflight} from '../../../src/modules/ui-face-menu/face-menu.mjs'

const mesh={vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],edges:[[0,1],[1,2],[2,3],[3,0],[0,2]],faces:[[0,1,2],[0,2,3]],hidden:{v:[],e:[],f:[]},uvInfo:{maps:[]}}
test('MESH84 Beautify Faces preflight requires exactly two visible triangles sharing one edge',()=>{
 assert.equal(beautifyFacesPreflight(mesh,[0,1]),true)
 assert.equal(beautifyFacesPreflight(mesh,[0]),false)
 assert.equal(beautifyFacesPreflight(mesh,[0,0]),false)
 assert.equal(beautifyFacesPreflight({...mesh,hidden:{v:[2],e:[],f:[]}},[0,1]),false)
 assert.equal(beautifyFacesPreflight({...mesh,hidden:{v:[],e:[4],f:[]}},[0,1]),false)
 assert.equal(beautifyFacesPreflight({...mesh,uvInfo:{maps:['UVMap']}},[0,1]),false)
 assert.equal(beautifyFacesPreflight({...mesh,faces:[[0,1,2],[0,1,2]]},[0,1]),false)
 assert.equal(beautifyFacesPreflight({...mesh,faces:[[0,1,2],[0,2,3],[0,1,3]]},[0,1]),true)
})
