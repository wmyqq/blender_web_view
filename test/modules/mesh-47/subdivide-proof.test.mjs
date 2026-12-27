import assert from 'node:assert/strict'
import test from 'node:test'
import {createSubdivideMeshPreviewProof} from '../../../server/modules/mesh-47/preview-proof.mjs'

const options = {cuts:1,smoothness:0,ngon:true,quadcorner:'STRAIGHT_CUT',fractal:0,fractalAlongNormal:0,seed:0}
const d = {mode:'e',ids:[0],...options}
const result = {object:'Cube',kind:'SUBDIVIDE_MESH',mode:'e',sourceIds:[0],options,
 before:[2,1,0],after:[3,2,0],vertices:[[0,0,0],[1,0,0],[.5,0,0]],edges:[[0,2],[2,1]],faces:[],
 selectedDomains:{v:[0,1,2],e:[0,1],f:[]},selected:[0,1],hidden:{v:[],e:[],f:[]},signature:'a'.repeat(64)}
const ctx = {entry:'disk.blend',revision:3}

function issued() {
  const p = createSubdivideMeshPreviewProof()
  const proof = p.issue(ctx,'Cube',7,d,result)
  assert.match(proof,/^[0-9a-f]{64}$/)
  return {p,w:{...d,sequence:7,confirm:true,proof}}
}

for (const changed of [{mode:'v'},{ids:[1]},{cuts:2},{smoothness:.1},{ngon:false},{quadcorner:'PATH'},
 {fractal:.2},{fractalAlongNormal:.4},{seed:1},{confirm:false},{sequence:8},{proof:'b'.repeat(64)},{expected:result}]) {
  test('tampered '+Object.keys(changed)[0]+' retires the receipt',()=>{
    const {p,w}=issued()
    assert.equal(p.consume(ctx,'Cube',{...w,...changed}),null)
    assert.equal(p.consume(ctx,'Cube',w),null)
  })
}

for(const [name,context,object] of [
 ['entry',{...ctx,entry:'other.blend'},'Cube'],['revision',{...ctx,revision:4},'Cube'],
 ['object',ctx,'Other']
]) {
  test('mismatched '+name+' invalidates proof',()=>{
    const {p,w}=issued()
    assert.equal(p.consume(context,object,w),null)
    assert.equal(p.consume(ctx,'Cube',w),null)
  })
}

test('cancel requires the exact current confirmation envelope',()=>{
  const {p,w}=issued()
  assert.equal(p.cancel(ctx,'Cube',8,w.proof),false)
  assert.equal(p.cancel(ctx,'Cube',7,w.proof),true)
  assert.equal(p.consume(ctx,'Cube',w),null)
})
test('observing another active object invalidates proof',()=>{
  const {p,w}=issued()
  p.observeObject('Other')
  assert.equal(p.consume(ctx,'Cube',w),null)
})
test('genuine current proof commits exactly the trusted native result once',()=>{
  const {p,w}=issued()
  assert.deepEqual(p.consume(ctx,'Cube',w),{...d,confirm:true,expected:result})
  assert.equal(p.consume(ctx,'Cube',w),null)
})

for(const changed of [{selected:[1]},{hidden:{v:[0],e:[],f:[]}},{after:[3,3,1]},
 {edges:[[0,2],[2,0]]},{vertices:[[0,0,0],[1,0,0],[NaN,0,0]]},{signature:'0'},{before:[2,0,0]}]) {
  test('reject invalid worker result: '+Object.keys(changed)[0],()=>{
    const p=createSubdivideMeshPreviewProof()
    assert.equal(p.issue(ctx,'Cube',7,d,{...result,...changed}),null)
  })
}
