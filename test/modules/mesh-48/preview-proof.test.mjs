import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createTrisToQuadsPreviewProof} from '../../../server/modules/mesh-48/preview-proof.mjs'

const ctx = {entry:'archive',revision:13}
const object = 'Triangles'
const options = {faceThreshold:Math.PI * 2/9,shapeThreshold:Math.PI * 2/9,
  uvs:false,vcols:false,seam:false,sharp:false,materials:false}
const data = {mode:'f',ids:[1,0],...options}
const native = {object,kind:'TRIS_TO_QUADS',mode:'f',sourceIds:[0,1],options,
  before:[4,5,2],after:[4,4,1],vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],
  edges:[[0,1],[1,2],[2,3],[3,0]],faces:[[0,1,2,3]], selected:[0],
  selectedDomains:{v:[0,1,2,3],e:[0,1,2,3],f:[0]}, hidden:{v:[],e:[],f:[]},signature:'a'.repeat(64)}
const ready = (p, n = native, sequence = 1) => p.issue(ctx,object,sequence,data,n)
const confirm = (proof, patch = {}) => ({...data,confirm:true,sequence:1,proof,...patch})

test('one-use exact received native receipt (never caller geometry)',() => {
  const p = createTrisToQuadsPreviewProof()
  const n = structuredClone(native)
  const proof = ready(p,n)
  assert.match(proof,/^[a-f0-9]{64}$/)
  n.vertices[0][0] = 123
  assert.deepEqual(p.consume(ctx,object,confirm(proof)),{...data,ids:[0,1],confirm:true,expected:native})
  assert.equal(p.consume(ctx,object,confirm(proof)),null)
})
test('reject malformed, duplicate, no-op or non-authorized results',()=>{
  const p = createTrisToQuadsPreviewProof()
  for (const patch of [{ids:[0,0]},{ids:[0]},{faceThreshold:Math.PI+1e-8},{shapeThreshold:NaN},
    {uvs:1},{model:'Cube'}]) assert.equal(p.issue(ctx,object,1,{...data,...patch},native),null)
  for (const patch of [{object:'Elsewhere'},{mode:'e'},{sourceIds:[0,0]},{options:{...options,uvs:true}},
    {before:[4,4,1]},{after:[4,4,2]},{edges:[[0,1],[0,1],[2,3],[0,3]]},{faces:[[0,1,1,3]]},
    {hidden:{v:[],e:[0],f:[]}},{selected:[1]},{vertices:[[NaN,0,0],...native.vertices.slice(1)]}]) {
    assert.equal(ready(p,{...native,...patch}),null)
  }
})
test('cancel, changed revision/entry/object/selection/options and invalid confirmation',()=>{
  const p = createTrisToQuadsPreviewProof()
  let proof = ready(p)
  assert.equal(p.cancel(ctx,object,9,proof),false)
  assert.equal(p.cancel(ctx,object,1,proof),true)
  assert.equal(p.consume(ctx,object,confirm(proof)),null)
  for (const patch of [{ids:[1,2]},{materials:true},{confirm:false},{sequence:2},{expected:native}]) {
    proof = ready(p)
    assert.equal(p.consume(ctx,object,confirm(proof,patch)),null)
    assert.equal(p.consume(ctx,object,confirm(proof)),null)
  }
  assert.equal(p.consume({...ctx,revision:14},object,confirm(ready(p))),null)
  assert.equal(p.consume({...ctx,entry:'other'},object,confirm(ready(p))),null)
  assert.equal(p.consume(ctx,'Other',confirm(ready(p))),null)
  proof = ready(p); p.observeObject('Other')
  assert.equal(p.consume(ctx,object,confirm(proof)),null)
  proof = ready(p); p.invalidate()
  assert.equal(p.consume(ctx,object,confirm(proof)),null)
})
test('replacement preview retires earlier proof',()=>{
  const p = createTrisToQuadsPreviewProof()
  const older = ready(p)
  const fresh = ready(p,native,2)
  assert.notEqual(older,fresh)
  assert.equal(p.cancel(ctx,object,1,older),false)
  assert.equal(p.consume(ctx,object,confirm(fresh,{sequence:2})).expected.kind,'TRIS_TO_QUADS')
})
