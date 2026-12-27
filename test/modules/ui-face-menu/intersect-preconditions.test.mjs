import test from 'node:test'
import assert from 'node:assert/strict'
import {intersectFacesPreflight} from '../../../src/modules/ui-face-menu/face-menu.mjs'
const mesh={faces:[[0,1,2],[3,4,5]],hidden:{f:[]},uvInfo:{maps:[]}}
test('MESH91 Intersect Knife preflight requires ordered two visible triangles without UV',()=>{
 assert.equal(intersectFacesPreflight(mesh,[0,1]),true)
 assert.equal(intersectFacesPreflight(mesh,[1,0]),false)
 assert.equal(intersectFacesPreflight(mesh,[0]),false)
 assert.equal(intersectFacesPreflight({...mesh,hidden:{f:[1]}},[0,1]),false)
 assert.equal(intersectFacesPreflight({...mesh,uvInfo:{maps:['UVMap']}},[0,1]),false)
})
