import test from 'node:test'
import assert from 'node:assert/strict'
import {similarFaceMaterials} from '../src/face-by-material.mjs'
test('face material selection matches resolved keys, not null, hidden faces or unrelated selections',()=>{
 const mesh={faceMaterialKeys:[0,0,1,null,0,1,null],hidden:{f:[4]}}
 assert.deepEqual(similarFaceMaterials(mesh,[0]),[0,1])
 assert.deepEqual(similarFaceMaterials(mesh,[0,2,3]),[0,1,2,5])
 assert.deepEqual(similarFaceMaterials(mesh,[3,4]),[])
 assert.equal(similarFaceMaterials({},[0]),null)
})
