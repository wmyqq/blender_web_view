// Pure replay of exact sanitized native/HTTP diagnostic fixtures. No new
// native execution: repaired plan adds the independently computed actual
// stock projection certificate; original recorded receipt remains unchanged.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as c from '../../../src/modules/core-25-origin-to-volume/origin-to-volume-contract.mjs'
import {createOriginToVolumeWorkflow} from '../../../server/modules/core-25-origin-to-volume/origin-to-volume-workflow.mjs'
const replay=JSON.parse(readFileSync(new URL('./actual-stock-topology-replay.json',import.meta.url),'utf8'),(_k,v)=>v&&typeof v==='object'&&Object.keys(v).length===1&&v.__core25ExactNumericNegativeZero__===true?-0:v)
const hash=x=>createHash('sha256').update(Buffer.from(x,'hex')).digest('hex')
const clone=structuredClone
const nativeCert=replay.provenance.derivedStockTopology
const plan=()=>({...clone(replay.originalPlan),stockTopology:clone(nativeCert)})
const scope=p=>({account:'fixture-account',workspace:'fixture-workspace',session:'fixture-session',entry:'fixture-checkpoint',revision:replay.publicBefore.revision,object:p.object,generation:{},focusGeneration:{},epoch:2,scene:p.scene,frame:p.frame,subframe:p.subframe,selection:{active:p.object,selected:[p.object]}})
function issue(p,raw=replay.rawBefore,pub=replay.publicBefore){
 const wf=createOriginToVolumeWorkflow({enabled:true,certifiedRuntimes:[{version:p.nativeVersion,buildHash:p.buildHash}]})
 const ctx=scope(p),request={object:p.object,revision:ctx.revision,sequence:70,selection:{target:p.target,object:p.object}}
 const issued=wf.issue(ctx,request,p,raw,pub)
 return {wf,ctx,request,issued}
}
function consume(t){
 const {wf,ctx,request,issued}=t
 assert.ok(issued)
 return wf.consume(ctx,{op:c.originToVolumeOp,object:request.object,revision:request.revision,data:{...request.selection,sequence:request.sequence,proof:issued.proof,confirm:true}})
}
test('actual original diagnostic exact typed digest before/predicted/actual and genuine raw/public Volume proof replay',()=>{
 assert.equal(replay.provenance.oldAccepted,false)
 assert.equal(hash(replay.nativeTypedProjection.before),nativeCert.before)
 assert.equal(hash(replay.nativeTypedProjection.expected),nativeCert.afterExpected)
 assert.equal(hash(replay.nativeTypedProjection.after),nativeCert.afterExpected)
 assert.equal(replay.nativeTypedProjection.expected,replay.nativeTypedProjection.after)
 assert.equal(replay.rawBefore.mesh.objectAutoSmooth.topologyDigest,nativeCert.before)
 assert.equal(replay.rawAfter.mesh.objectAutoSmooth.topologyDigest,nativeCert.afterExpected)
 assert.equal(c.validateOriginToVolumePlan(replay.originalPlan,{target:replay.originalPlan.target,object:replay.originalPlan.object}),null)
 const p=plan(),t=issue(p),consumed=consume(t)
 assert.ok(consumed)
 assert.deepEqual(consumed.worker.expected.stockTopology,nativeCert)
 assert.equal(t.wf.verify(replay.rawAfter,replay.publicAfter,consumed,t.ctx.revision,t.ctx),true)
 assert.equal(t.wf.verify(replay.rawAfter,replay.publicAfter,consumed,t.ctx.revision,t.ctx),false)
})
test('actual diagnostic correlated before/after stock digest spoof, unknown peer and missing/surplus certificate fail closed',()=>{
 for(const invalid of [null,{before:nativeCert.before,afterExpected:nativeCert.before},{...nativeCert,forged:true},{...nativeCert,before:'0'.repeat(64)},{...nativeCert,before:'h'.repeat(64)}]){
  const p={...plan(),stockTopology:invalid};assert.equal(issue(p).issued,null)
 }
 const p=plan()
 // Healthy metadata before must bind the genuine issued digest in both raw/shaped.
 const raw=clone(replay.rawBefore),pub=clone(replay.publicBefore)
 raw.mesh.objectAutoSmooth.topologyDigest=pub.mesh.objectAutoSmooth.topologyDigest='9'.repeat(64)
 assert.equal(issue(p,raw,pub).issued,null)
 // Both metadata variants must be absent/blocked with null certificate.
 const rBlocked=clone(replay.rawBefore),uBlocked=clone(replay.publicBefore)
 for(const x of [rBlocked,uBlocked])x.mesh.objectAutoSmooth={block:'Blocked native source',canAdd:false}
 assert.equal(issue(p,rBlocked,uBlocked).issued,null)
 assert.equal(!!issue({...p,stockTopology:null},rBlocked,uBlocked).issued,true)
 const rAbsent=clone(replay.rawBefore),uAbsent=clone(replay.publicBefore)
 for(const x of [rAbsent,uAbsent]){
  delete x.mesh.objectAutoSmooth;delete x.mesh.objectAutoSmoothAngleStock;delete x.objectAutoSmoothContext;delete x.objectAutoSmoothCapability
  delete x.objectAutoSmoothEnabled;delete x.objectAutoSmoothAngleEnabled
 }
 assert.equal(issue(p,rAbsent,uAbsent).issued,null)
 assert.equal(!!issue({...p,stockTopology:null},rAbsent,uAbsent).issued,true)
 assert.equal(issue({...p,stockTopology:null}).issued,null)
 for(const change of [
  s=>{s.mesh.objectAutoSmooth.topologyDigest=nativeCert.before},
  s=>{s.mesh.objectAutoSmooth.topologyDigest='0'.repeat(64)},
  s=>{s.mesh.objectAutoSmooth.topologyDigest='0'.repeat(64);s.mesh.objectAutoSmooth.sourceDigest='1'.repeat(64);s.mesh.objectAutoSmooth.protectedDigest='2'.repeat(64)},
  s=>{s.mesh.objectAutoSmooth.smoothBefore++},
  s=>{s.mesh.objectAutoSmooth.forged=true},
  s=>{s.mesh.objectAutoSmooth={block:'Blocked native source',canAdd:false}},
  s=>{s.objects.find(x=>x.name!==p.object).hidden=true},
  s=>{s.context.find(x=>x.name!==p.object).matrix[3]++},
  s=>{s.mesh.originToGeometry.protectedDigest='f'.repeat(64)}
 ]){
  const t=issue(p),got=consume(t),r=clone(replay.rawAfter),u=clone(replay.publicAfter)
  assert.ok(got);change(r);change(u)
  assert.equal(t.wf.verify(r,u,got,t.ctx.revision,t.ctx),false)
  assert.equal(t.wf.verify(replay.rawAfter,replay.publicAfter,got,t.ctx.revision,t.ctx),false)
 }
})
