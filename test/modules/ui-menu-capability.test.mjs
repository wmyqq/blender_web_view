import test from 'node:test'
import assert from 'node:assert/strict'
import {edgeMenuAllowed} from '../../src/modules/ui-edge-menu/edge-menu.mjs'
import {faceMenuAllowed} from '../../src/modules/ui-face-menu/face-menu.mjs'
import {vertexMenuAllowed} from '../../src/modules/ui-vertex-menu/vertex-menu.mjs'

test('UI-VISUAL-03 maps existing edge and face capabilities into native pointer menus',()=>{
  const edgeScope={mode:'e',mesh:{edges:[[0,1]],faces:[],hidden:{v:[],e:[],f:[]}},ids:[0]}
  const edge= edgeMenuAllowed(edgeScope,{screw:true,edgeSplit:true})
  assert.ok(edge.includes('SCREW'))
  assert.ok(edge.includes('EDGE_SPLIT'))
  const vertexScope={mode:'v',mesh:{vertices:[[0,0,0]],edges:[],faces:[],shapeKeysEnabled:true},ids:[0]}
  const vertex=vertexMenuAllowed(vertexScope,{blendShape:true})
  assert.ok(vertex.includes('BLEND_SHAPE'))
  const faceScope={mode:'f',mesh:{faces:[[0,1,2]],hidden:{v:[],e:[],f:[]}},ids:[0]}
  const face=faceMenuAllowed(faceScope,{wireframe:true,intersectBoolean:true})
  assert.ok(face.includes('WIREFRAME'))
  assert.ok(face.includes('INTERSECT_BOOLEAN'))
})

test('UI-VISUAL-03 keeps capability rows absent when flags are not granted',()=>{
  const edgeScope={mode:'e',mesh:{edges:[[0,1]],faces:[],hidden:{v:[],e:[],f:[]}},ids:[0]}
  const edge= edgeMenuAllowed(edgeScope)
  assert.ok(!edge.includes('SCREW'))
  assert.ok(!edge.includes('EDGE_SPLIT'))
  const faceScope={mode:'f',mesh:{faces:[[0,1,2]],hidden:{v:[],e:[],f:[]}},ids:[0]}
  const face=faceMenuAllowed(faceScope)
  assert.ok(!face.includes('WIREFRAME'))
  assert.ok(!face.includes('INTERSECT_BOOLEAN'))
})
