import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createBeautifyPublicProjectionDraft} from '../../../server/modules/mesh-beautify-faces/beautify-public-projection-draft.mjs'
const historical=JSON.parse(readFileSync(new URL('./v6-actual-diagnostic-records.json',import.meta.url),'utf8'))
const copy=structuredClone
const actualArchiveSha43='2b880651d928231e332b6535c8a16dcb6aa4e0c9497a0867e95f2eaeafa504b9'
const actualArchiveSha53='83c0ba7552e8e203e0fe2a96b18caeaeab120ea1316f6d0164b93f35988a5e22'
const hash=x=>createHash('sha256').update(x).digest('hex')
function mockPublic(raw){
 // Actual native raw positions here are integer values, and these mocks
 // re-express measured indexed Mesh rows. They are NOT actual worker /api
 // display_bits responses, product candidate leases, nor native/browser runs.
 return {count:[4,5,2],vertices:raw.vertices.map(v=>v.co.map(x=>Buffer.from(x.f32,'hex').readFloatLE(0))),
  edges:raw.edges.map(e=>e.v),faces:raw.faces.map(f=>f.v),hidden:{v:[],e:[],f:[]},tri:raw.triangles}
}
function fixture(rt='53',changed=true){
 const k=rt+'/'+(changed?'single-ac':'single-bd'),data=historical[k]
 for(const [field,s]of Object.entries(data.raw))assert.equal(hash(s),data.hashes[field])
 const before=JSON.parse(data.raw.before),record=JSON.parse(data.raw.native),reopened=JSON.parse(data.raw.reopened),c=copy(data.validatedCertificate)
 assert.deepEqual(record.after,reopened)
 const b=before.meshes[c.mesh],a=reopened.meshes[c.mesh]
 return {object:c.object,revision:7,sequence:1,proof:changed?'a'.repeat(64):null,nativeVersion:rt==='53'?'5.3.1':'4.3.2',buildHash:rt==='53'?'6dba84d904e6':null,
  request:copy(c.request),sourceDigest:c.sourceDigest,ownershipDigest:hash(JSON.stringify(before.targetOwnership)), // diagnostic-only mock digest, not production extended project digest
  sourceArchiveSha256:c.sourceArchiveSha256,candidateArchiveSha256:changed?(rt==='53'?actualArchiveSha53:actualArchiveSha43):null,
  disposition:changed?'PRIVATE_CANDIDATE_VERIFIED':'DISCARDED_NO_WRITE', // mock future disposition; old no-op direct diagnostic saved separate archive
  certificate:c,beforeRaw:b,afterRaw:a,editAfter:record.editAfter,beforeTopology:mockPublic(b),afterTopology:mockPublic(a)}
}
function run(mapper,x){const {proof,...privateInput}=x;const p=mapper.prepare(privateInput);return p?mapper.finalize(p,proof):null}
const mock=x=>run(createBeautifyPublicProjectionDraft({qualified:()=>true}),x) // never production authority
test('default disabled/missing or false future trusted qualification always refuse',()=>{
 const x=fixture()
 assert.equal(run(createBeautifyPublicProjectionDraft(),x),null)
 assert.equal(run(createBeautifyPublicProjectionDraft({qualified:()=>false}),x),null)
 assert.equal(run(createBeautifyPublicProjectionDraft({qualified:()=>1}),x),null)
 assert.equal(run(createBeautifyPublicProjectionDraft({qualified:null}),x),null)
})
for(const rt of ['43','53'])test('actual v6 '+rt+' changed raw/certificate mapping uses real archived indexes/winding (synthetic public projection and qualification)',()=>{
 const x=fixture(rt),y=mock(x);assert.ok(y)
 assert.equal(y.changed,true);assert.equal(y.nativeStatus,'FINISHED')
 assert.deepEqual(y.selection,{mode:'f',ids:[0,1],activeFace:1,angle:'DEFAULT_180'})
 assert.deepEqual(y.afterTopology.faces,[[2,3,1],[3,0,1]])
 assert.deepEqual(y.pairs,[{beforeFaces:[0,1],oldEdge:[0,2],newEdge:[1,3],afterFaces:[[2,3,1],[3,0,1]]}])
 assert.notDeepEqual(y.afterTopology.faces,x.certificate.pairs[0].newFaceKeys)
 assert.deepEqual(y.historyAfter,[]);assert.equal(y.activeAfter,0);assert.deepEqual(y.selectedAfter,[0,1])
 assert.equal(y.expectedDigest,x.certificate.afterDigest)
 assert.ok(Object.isFrozen(y)&&Object.isFrozen(y.afterTopology.faces[0]))
 assert.equal(Object.hasOwn(y,'candidateArchiveSha256'),false);assert.equal(Object.hasOwn(y,'beforeRaw'),false)
})
for(const rt of ['43','53'])test('actual v6 '+rt+' native FINISHED unchanged pair maps to terminal no-proof no-op only with disposal attestation mock',()=>{
 const x=fixture(rt,false),y=mock(x);assert.ok(y)
 assert.equal(y.changed,false);assert.equal(y.proof,null);assert.equal(y.nativeStatus,'FINISHED')
 assert.deepEqual(y.pairs,[]);assert.deepEqual(y.afterTopology,x.beforeTopology)
 assert.deepEqual(y.historyAfter,[1]);assert.equal(y.activeAfter,1)
 // Product no-write/disposal not actually proven by old diagnostic, it saved candidate.
 for(const mutate of [z=>z.proof='a'.repeat(64),z=>z.disposition='PRIVATE_CANDIDATE_VERIFIED',z=>z.candidateArchiveSha256=actualArchiveSha53,z=>z.certificate.pairs[0].changed=true,z=>z.certificate.pairs[0].actualDiagonal=[0,2]]){const z=copy(x);mutate(z);assert.equal(mock(z),null)}
})
test('synthetic legitimate native live face reorder maps actual active/history via cyclic keys into persisted ID order',()=>{
 const x=fixture()
 x.editAfter.faces.reverse();x.editAfter.faces.forEach((f,i)=>f.id=i)
 x.editAfter.activeFace=0;x.editAfter.selectHistory=[['f',0],['f',1]]
 x.certificate.nativeEditAfter.activeFace=0;x.certificate.nativeEditAfter.history=[['f',0],['f',1]]
 const y=mock(x);assert.ok(y);assert.deepEqual(y.selectedAfter,[0,1]);assert.equal(y.activeAfter,1);assert.deepEqual(y.historyAfter,[1,0]);assert.deepEqual(y.afterTopology.faces,[[2,3,1],[3,0,1]])
})
test('strict cross-index native/public correlation rejects equal counts with wrong row/cycle/tri/coords or live selection drift',()=>{
 for(const mutate of [
  x=>{x.afterTopology.faces=copy(x.certificate.pairs[0].newFaceKeys);x.afterTopology.tri=x.afterTopology.faces.map((f,i)=>[...f,i])},
  x=>x.afterTopology.edges.reverse(),x=>x.afterTopology.tri.reverse(),x=>x.afterTopology.faces[0].reverse(),
  x=>{x.afterTopology.vertices[0][0]=.1;x.beforeTopology.vertices[0][0]=.1},
  x=>x.afterRaw.vertices[0].co[0].f64='000000000000f03f',x=>x.afterRaw.loops[0][1]=99,
  x=>x.editAfter.faces[0].v.reverse(),x=>x.editAfter.faces[0].v=copy(x.editAfter.faces[1].v),
  x=>x.editAfter.faces[0].select=false,x=>x.editAfter.faces[0].id=1,x=>x.editAfter.edges[0].v=[0,2],
  x=>x.certificate.nativeEditAfter.activeFace=1,x=>x.certificate.nativeEditAfter.history=[['f',0]],
  x=>x.certificate.selectedDomains.f=[1,0],x=>x.certificate.pairs[0].actualDiagonal=[0,2],x=>x.certificate.pairs[0].newFaceKeys[0].reverse()
 ]){const x=fixture();mutate(x);assert.equal(mock(x),null)}
})
test('wrong archive/source/owner/angle/runtime/proof disposition/zero diagnostic refused; no caller attestation alias',()=>{
 for(const mutate of [
  x=>x.candidateArchiveSha256=null,x=>x.candidateArchiveSha256=x.sourceArchiveSha256,x=>x.sourceArchiveSha256='b'.repeat(64),
  x=>x.ownershipDigest=null,x=>x.ownershipDigest=x.sourceDigest,x=>x.proof=null,x=>x.disposition='DISCARDED_NO_WRITE',x=>x.request.ids.reverse(),
  x=>x.nativeVersion='4.3.2',x=>x.buildHash=null,x=>x.certificate.schema='BEAUTIFY_ZERO_DIAGNOSTIC_ONLY',
  x=>x.certificate.publicationAuthorized=true,x=>x.certificate.nativeStatus=['CANCELLED'],x=>x.certificate.changedPairs=0
 ]){const x=fixture();mutate(x);assert.equal(mock(x),null)}
 const x=fixture(),p=createBeautifyPublicProjectionDraft({qualified:s=>{assert.ok(Object.isFrozen(s.afterRaw.faces[0]));return false}})
 assert.equal(run(p,x),null)
})


test('validate private indexed projection before real proof issue; no fabricated token and issued prepared ref exact one-use',()=>{
 const {proof,...x}=fixture(),p=createBeautifyPublicProjectionDraft({qualified:()=>true})
 const pre=p.prepare(x);assert.ok(pre);assert.equal(Object.hasOwn(pre,'proof'),false)
 assert.equal(p.finalize(copy(pre),proof),null)
 assert.equal(p.finalize(pre,null),null);assert.equal(p.finalize(pre,proof),null)
 const z=p.prepare(x);assert.ok(z);const result=p.finalize(z,proof);assert.equal(result.proof,proof);assert.equal(p.finalize(z,proof),null)
 const {proof:empty,...n}=fixture('53',false);const no=p.prepare(n);assert.ok(no);assert.equal(p.finalize(no,proof),null);assert.equal(p.finalize(no,empty),null)
})
