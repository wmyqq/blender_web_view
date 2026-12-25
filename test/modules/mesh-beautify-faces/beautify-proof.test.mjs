import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createBeautifyProofStore,validStockCertificate } from '../../../server/modules/mesh-beautify-faces/beautify-proof.mjs'
const data=JSON.parse(readFileSync(new URL('./v6-actual-diagnostic-records.json',import.meta.url),'utf8'))
const clone=x=>structuredClone(x)
function setup(rt='53'){
 const c=clone(data[rt+'/single-ac'].validatedCertificate),r=clone(c.request)
 const s={revision:2,entry:'archive-2',worker:{},focus:{},session:'server-session',epoch:1,scene:'S',layer:'ViewLayer',frame:7,
    subframeBits:'0000803e',object:c.object,mesh:c.mesh,sourceDigest:c.sourceDigest,archiveSha256:c.sourceArchiveSha256,
    publicBeforeDigest:'a'.repeat(64),runtime:rt==='53'?'5.3.1/6dba84d904e6':'4.3.2/Unknown'}
 let t=1
 const create=(opts={})=>createBeautifyProofStore({enabled:true,qualified:()=>true,now:()=>t,...opts})
 return {c,r,s,create,time:a=>{t=a}}
}
test('actual dual v6 changed certificates structurally accepted; no-op/zero no proof',()=>{
 for(const rt of ['43','53']){
  const {c,r,s,create}=setup(rt)
  assert.equal(validStockCertificate(c,s,r),true)
  const p=create(),t=p.issue(s,r,1,c)
  assert.match(t,/^[0-9a-f]{64}$/)
  assert.deepEqual(p.consume(s,r,1,t,true),c)
  assert.equal(p.verifyAndFinish(s,c),true)
  assert.equal(p.verifyAndFinish(s,c),false)
  for(const caseName of ['single-bd','angle-zero-ac']){
   const no=data[rt+'/'+caseName].validatedCertificate
   assert.equal(p.issue(s,r,2,no),null)
  }
 }
})
test('default gate off and qualification required',()=>{
 const {c,r,s}=setup()
 assert.equal(createBeautifyProofStore().issue(s,r,1,c),null)
 assert.equal(createBeautifyProofStore({enabled:true}).issue(s,r,1,c),null)
})
test('one-use consume wrong request or nonce and stale scope fail closed',()=>{
 const {c,r,s,create}=setup()
 for(const mutation of [{revision:3},{entry:'other'},{worker:{}},{focus:{}},{session:'other'},{epoch:2},{scene:'Other'},
   {layer:'Other'},{frame:8},{subframeBits:'00000000'},{object:'Wrong'},{mesh:'Wrong'},{archiveSha256:'b'.repeat(64)},
   {sourceDigest:'c'.repeat(64)},{publicBeforeDigest:'b'.repeat(64)},{runtime:'4.3.2/Unknown'}]){
  const p=create(),t=p.issue(s,r,1,c);assert.ok(t)
  assert.equal(p.consume({...s,...mutation},r,1,t,true),null)
  assert.equal(p.consume(s,r,1,t,true),null)
 }
 for(const [q,n,tok,confirm] of [[{...r,ids:[1,0]},1,null,true],[r,2,null,true],[r,1,'a'.repeat(64),true],[r,1,null,false]]){
  const p=create(),t=p.issue(s,r,1,c)
  assert.equal(p.consume(s,q,n,tok??t,confirm),null)
  assert.equal(p.consume(s,r,1,t,true),null)
 }
})
test('late cancel cannot clear newer proof, own cancel works; observe ABA terminal',()=>{
 const {c,r,s,create}=setup(),p=create()
 const t1=p.issue(s,r,1,c),t2=p.issue(s,r,2,c)
 assert.notEqual(t1,t2)
 assert.equal(p.cancel(s,1,t1),false)
 assert.equal(p.consume(s,r,2,t2,true).wouldWrite,true)
 assert.equal(p.verifyAndFinish(s,c),true)
 const t3=p.issue(s,r,3,c);assert.equal(p.cancel(s,3,t3),true);assert.equal(p.consume(s,r,3,t3,true),null)
 const t4=p.issue(s,r,4,c);p.observe({...s,focus:{}});p.observe(s)
 assert.equal(p.consume(s,r,4,t4,true),null)
})
test('expiration/backwards clock and consumed scope retirement',()=>{
 const {c,r,s,create,time}=setup()
 const p=create({ttlMs:20});let t=p.issue(s,r,1,c)
 time(22);assert.equal(p.consume(s,r,1,t,true),null)
 time(23);t=p.issue(s,r,2,c);assert.ok(t);time(20);assert.equal(p.consume(s,r,2,t,true),null)
 time(24);t=p.issue(s,r,3,c);p.consume(s,r,3,t,true);p.observe({...s,worker:{}});p.observe(s)
 assert.equal(p.verifyAndFinish(s,c),false)
})
test('immutable stored expected and actual post-result must match',()=>{
 const {c,r,s,create}=setup(),p=create(),original=clone(c),t=p.issue(s,r,1,c)
 c.afterDigest='b'.repeat(64)
 const expected=p.consume(s,r,1,t,true);assert.deepEqual(expected,original)
 assert.throws(()=>{expected.pairs[0].vertices.push(5)},TypeError)
 assert.equal(p.verifyAndFinish(s,c),false)
 assert.equal(p.verifyAndFinish(s,original),false)
})
test('corrupted native structural certificate cannot issue',()=>{
 const {c,r,s,create}=setup()
 const mutators=[
  x=>{x.publicationAuthorized=true},
  x=>{x.sourceArchiveSha256='c'.repeat(64)},
  x=>{x.runtime='4.3.2/Unknown'},
  x=>{x.pairs[0].sourceFaces=[0,0]},
  x=>{x.afterDigest=x.sourceDigest},
  x=>{x.pairs[0].actualDiagonal=x.pairs[0].oldDiagonal},
  x=>{x.pairs[0].vertices=[0,0,2,3]},
  x=>{x.pairs[0].newFaceKeys[0].reverse()},
  x=>{x.pairs[0].actualDiagonal=[0,1]},
  x=>{x.selectedDomains.v=[0,1,2]},
  x=>{x.nativeEditAfter.activeFace=9},
  x=>{x.nativeEditAfter.history=[['e',1]]},
  x=>{x.objectAutoSmoothAngle={}},
  x=>{x.changedPairs=0},
  x=>{x.counts[0]=3}
 ]
 for(const mutate of mutators){const bad=clone(c);mutate(bad);assert.equal(validStockCertificate(bad,s,r),false);assert.equal(create().issue(s,r,1,bad),null)}
})
