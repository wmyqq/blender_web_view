import test from 'node:test'
import assert from 'node:assert/strict'
import {convexHullPreflight} from '../../../src/modules/ui-face-menu/face-menu.mjs'
const mesh={vertices:[[0,0,0],[1,0,0],[0,1,0],[0,0,1]],hidden:{v:[]},modifierInfo:[]}
test('MESH92 Convex Hull preflight requires every visible vertex and no active blockers',()=>{
 assert.equal(convexHullPreflight(mesh,[0,1,2,3]),true)
 assert.equal(convexHullPreflight(mesh,[0,1,2]),false)
 assert.equal(convexHullPreflight({...mesh,hidden:{v:[3]}},[0,1,2,3]),false)
 assert.equal(convexHullPreflight({...mesh,modifierInfo:[{showViewport:true}]},[0,1,2,3]),false)
 assert.equal(convexHullPreflight({...mesh,shapeKeysEnabled:true},[0,1,2,3]),false)
})
