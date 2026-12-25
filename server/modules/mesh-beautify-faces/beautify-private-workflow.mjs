// Detached server-private workflow. No route/import in index/worker. Host
// callbacks are trusted future server code, not JSON or client authority.
// Current production default OFF. Only fixed measured official53 single-pair.
// Apply freshly reruns actual stock/reopen after consuming the preview proof;
// never promotes the preview candidate or uses predicted edge flipping.
import {createHash,randomBytes} from 'node:crypto'
import {createBeautifyProofStore} from './beautify-proof.mjs'
import {createBeautifyPublicProjectionDraft} from './beautify-public-projection-draft.mjs'
import {actualSelection,verifyPrivateNativeJob,privateNativeEvidenceAvailable,nativeDigest,nativeSame,plain,keys,sha,nat} from './beautify-private-native-receipt.mjs'
const need=(ok,m)=>{if(!ok)throw Error(m)}
const text=x=>typeof x==='string'&&x.length>0&&x.length<=256&&Array.from(x).every(c=>c.codePointAt(0)>=32&&c.codePointAt(0)!==127)
const ref=x=>plain(x)
const dense=(x,n)=>Array.isArray(x)&&x.length===n&&Object.keys(x).length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(x,i)).every(Boolean)
const scopeKeys=['revision','entry','worker','focus','session','epoch','scene','layer','frame','subframeBits','object','mesh','sourceDigest','archiveSha256','publicBeforeDigest','runtime']
const journal=new Set(['revision','undo','redo','cursor','history','lastAdd','token','selected'])
export const peerReceipts=Object.freeze(['collapseWire','deleteEdgeLoop','subdivideWire','extrudeVertex','objectDeletion','objectKeepOffset','objectIndividualSnap','objectActiveSnap','objectGeometryOrigin','objectAutoSmooth','objectAutoSmoothAngle','objectOriginToGeometry','objectOriginToSurface','objectOriginToVolume','objectShading','individualInset','shrinkFatten','bisect','extrudeNormals','planarizeFaces','splitNonplanar','deleteLoose','degenerateDissolve','solidifyFaces','spinWire','outset','individualExtrude','vertexBevel','gridFill','knifeFoldedPathResult','knifePathResult','knifeResult','toSphere','proportionalMove','materialSlotCreateBind','materialSlotBind','materialSlotEmptyAdd','materialSlotLinkMode','materialSlotMove','materialSlotRename','materialSlotRemove','materialSlotAttach','materialSlotColor','materialSlotCreate','materialSlotAssign','materialSlotActivate','uvReset','uvPin','uvRename','uvAverage','uvPack','uvActivate','uvCreate','uvUnwrap','selectionRename'])
const prior=new Set([...peerReceipts,'meshBeautifyFaces'])
function canon(x){
 let n=0
 function go(v,d){
  need(++n<=2000000&&d<=32,'public witness budget')
  if(v===null||typeof v==='boolean'||typeof v==='string')return JSON.stringify(v)
  if(typeof v==='number'&&Number.isFinite(v))return Object.is(v,-0)?'-0':JSON.stringify(v)
  if(Array.isArray(v)){need(v.length<=120000&&dense(v,v.length),'sparse public array');return '['+v.map(x=>go(x,d+1)).join(',')+']'}
  need(plain(v)&&Object.keys(v).length<=100000,'public witness object')
  return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+go(v[k],d+1)).join(',')+'}'
 }return go(x,0)
}
const same=(a,b)=>canon(a)===canon(b)
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x)}return x}
const copy=x=>freeze(JSON.parse(canon(x)))
const digest=x=>createHash('sha256').update(canon(x)).digest('hex')
export function publicProjection(state){
 need(plain(state),'actual public state object')
 return copy(Object.fromEntries(Object.entries(state).filter(([k])=>!journal.has(k)&&!prior.has(k))))
}
export const publicProjectionDigest=state=>digest(publicProjection(state))
const projectionSchema='PUBLIC_EXPECTED_V1'
const cap={schema:'BEAUTIFY_FACES_PUBLIC_V1',version:'5.3.1',buildHash:'6dba84d904e6',certifiedPairCount:1,projection:projectionSchema}
const eligibility=(s,d,o)=>s?.mesh?.beautifyFacesEligibility&&keys(s.mesh.beautifyFacesEligibility,['block','sourceDigest','ownershipDigest','pairCount'])&&
 s.mesh.beautifyFacesEligibility.block===null&&s.mesh.beautifyFacesEligibility.sourceDigest===d&&s.mesh.beautifyFacesEligibility.ownershipDigest===o&&s.mesh.beautifyFacesEligibility.pairCount===1
function capability(s,d,o){
 return plain(s)&&s.beautifyFacesEnabled===true&&same(s.beautifyFacesCapability,cap)&&s.version===cap.version&&s.buildHash===cap.buildHash&&eligibility(s,d,o)
}
export function parsePreflight(x){
 return keys(x,['object','revision','sequence','selection'])&&text(x.object)&&nat(x.revision)&&nat(x.sequence)&&x.sequence>0&&actualSelection(x.selection)?copy(x):null
}
export function parseCancel(x){
 return keys(x,['object','revision','sequence','proof'])&&text(x.object)&&nat(x.revision)&&nat(x.sequence)&&x.sequence>0&&sha(x.proof)?copy(x):null
}
export function parseCommit(x){
 if(!keys(x,['op','object','revision','data'])||x.op!=='beautify_faces'||!text(x.object)||!nat(x.revision)||
  !keys(x.data,['mode','ids','activeFace','angle','sequence','proof','confirm'])||x.data.confirm!==true||!sha(x.data.proof)||!nat(x.data.sequence)||x.data.sequence===0)return null
 const {sequence,proof,confirm,...selection}=x.data
 if(!actualSelection(selection))return null
 return copy({object:x.object,revision:x.revision,sequence,selection,proof,confirm})
}
function scopeValid(s){
 return keys(s,scopeKeys)&&nat(s.revision)&&text(s.entry)&&ref(s.worker)&&ref(s.focus)&&text(s.session)&&nat(s.epoch)&&text(s.scene)&&text(s.layer)&&
  Number.isSafeInteger(s.frame)&&!Object.is(s.frame,-0)&&typeof s.subframeBits==='string'&&/^[a-f0-9]{8}$/.test(s.subframeBits)&&text(s.object)&&text(s.mesh)&&
  sha(s.sourceDigest)&&sha(s.archiveSha256)&&sha(s.publicBeforeDigest)&&s.runtime==='5.3.1/6dba84d904e6'
}
const scopeSame=(a,b)=>scopeValid(a)&&scopeValid(b)&&scopeKeys.every(k=>Object.is(a[k],b[k]))
function snap(v,r){
 if(!keys(v,['scope','generation','intentEpoch','anchor','ownershipDigest','publicState'])||!scopeValid(v.scope)||!nat(v.generation)||!nat(v.intentEpoch)||!ref(v.anchor)||
  !sha(v.ownershipDigest)||v.ownershipDigest===v.scope.sourceDigest||v.scope.revision!==r.revision||v.scope.object!==r.object||
  v.publicState?.revision!==r.revision||!capability(v.publicState,v.scope.sourceDigest,v.ownershipDigest)||publicProjectionDigest(v.publicState)!==v.scope.publicBeforeDigest)return null
 return Object.freeze({scope:Object.freeze({...v.scope}),generation:v.generation,intentEpoch:v.intentEpoch,anchor:v.anchor,ownershipDigest:v.ownershipDigest,publicState:copy(v.publicState)})
}
const stable=(a,b)=>a&&b&&scopeSame(a.scope,b.scope)&&a.generation===b.generation&&a.intentEpoch===b.intentEpoch&&a.anchor===b.anchor&&a.ownershipDigest===b.ownershipDigest&&same(publicProjection(a.publicState),publicProjection(b.publicState))
const topologyKeys=['count','vertices','edges','faces','hidden','tri']
function topology(s){
 const m=s?.mesh
 need(plain(m)&&topologyKeys.every(k=>Object.hasOwn(m,k)),'actual worker indexed geometry missing')
 return Object.fromEntries(topologyKeys.map(k=>[k,m[k]]))
}
const omit=(x,ks)=>Object.fromEntries(Object.entries(x).filter(([k])=>!ks.has(k)))
const meshMutable=new Set(['edges','faces','tri','edgeFaceCounts','nonManifoldEdges','looseGeometry','beautifyFacesEligibility'])
const edge=(a,b)=>a<b?a+':'+b:b+':'+a
function diagnostics(m){
 if(!plain(m)||!same(m.count,[4,5,2])||!dense(m.edges,5)||!dense(m.faces,2)||!dense(m.edgeFaceCounts,5))return false
 const edges=new Map()
 for(let i=0;i<m.edges.length;i++){const r=m.edges[i];if(!dense(r,2)||new Set(r).size!==2||r.some(v=>!nat(v)||v>=4)||edges.has(edge(...r)))return false;edges.set(edge(...r),i)}
 const counts=Array(5).fill(0),dirs=Array.from({length:5},()=>[])
 for(const f of m.faces){if(!dense(f,3)||new Set(f).size!==3||f.some(v=>!nat(v)||v>=4))return false
  for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],i=edges.get(edge(a,b));if(i===undefined)return false;counts[i]++;dirs[i].push(a<b)}}
 const d=counts.indexOf(2);return d>=0&&counts.filter(n=>n===2).length===1&&counts.filter(n=>n===1).length===4&&dirs[d][0]!==dirs[d][1]&&
 same(m.edgeFaceCounts,counts)&&same(m.nonManifoldEdges,counts.flatMap((n,i)=>n===1?[i]:[]))&&same(m.looseGeometry,{v:[],e:[],f:[]})
}
function publicExpected(before,after,plan){
 need(capability(after,plan.expectedDigest,plan.ownershipDigest)&&!peerReceipts.some(k=>Object.hasOwn(after,k))&&!Object.hasOwn(after,'meshBeautifyFaces')&&!Object.hasOwn(after,'token'),'actual candidate public capability or competing receipt differs')
 const a=publicProjection(before),b=publicProjection(after)
 need(same(omit(a,new Set(['mesh'])),omit(b,new Set(['mesh'])))&&same(omit(a.mesh,meshMutable),omit(b.mesh,meshMutable))&&same(topology(b),plan.afterTopology)&&diagnostics(b.mesh),'actual full candidate public projection differs')
 return b
}
const publicReceipt=(p)=>copy({object:p.object,revision:p.revision+1,sequence:p.sequence,proof:p.proof,nativeStatus:'FINISHED',sourceDigest:p.sourceDigest,ownershipDigest:p.ownershipDigest,actualDigest:p.expectedDigest,selectedAfter:p.selectedAfter,historyAfter:p.historyAfter,activeAfter:p.activeAfter})
const privateHostFns=['capture','qualifyRuntime','attestSource','retirePeers','runNative','attestNative','projectCandidate','attestProjection','discard','publishUnpublished','attestLoaded','attestPublication','currentPublicationIdentity','attestCommitted']
export function createBeautifyPrivateWorkflow({enabled=false,host=null,now=()=>performance.now(),ttlMs=15000}={}){
 const method=k=>Object.getOwnPropertyDescriptor(host,k)
 const active=privateNativeEvidenceAvailable()&&enabled===true&&plain(host)&&privateHostFns.every(k=>{const v=method(k);return v&&Object.hasOwn(v,'value')&&typeof v.value==='function'})
 let epoch=0,busy=false,pending=null,qualified=null,projectionPermit=null,poisoned=false
 const ownedJobs=new WeakMap(),usedHandles=new WeakSet(),liveOwners=new Set(),quarantine=new Set()
 const proofs=createBeautifyProofStore({enabled:active,now,ttlMs,qualified(s,c){return qualified?.scope===s&&qualified?.certificate===c}})
 const projector=createBeautifyPublicProjectionDraft({qualified(x){return projectionPermit!==null&&canon(x)===projectionPermit}})
 function invalidate(){epoch++;pending=null;qualified=null;projectionPermit=null;proofs.invalidate()}
 function callHost(k,...args){
  need(!poisoned,'private workflow permanently poisoned')
  const d=method(k)
  need(d&&Object.hasOwn(d,'value')&&typeof d.value==='function'&&!poisoned,'private host callback unavailable or poisoned')
  return Reflect.apply(d.value,host,args)
 }
 // Unknown subprocess ownership/reaping or failed private disposal is a
 // permanent per-workflow fault. No successor host calls or implicit restart.
 function poison(){
  // Keep the actual known job descriptor/opaque handle plus its request
  // context strongly quarantined. Restoring the old identity later cannot
  // authorize cleanup or a new host callback. Unknown returned launches
  // are quarantined separately by run(). No implicit recovery/reset.
  for(const owner of liveOwners)quarantine.add(owner)
  liveOwners.clear()
  if(!poisoned){poisoned=true;invalidate()}
 }
 async function capture(r,q=null){
  if(poisoned)return null
  if(q)assertRegisteredOwner(q.job,q.ctx)
  const raw=await callHost('capture',r)
  if(poisoned)return null
  if(q)assertRegisteredOwner(q.job,q.ctx)
  const v=snap(raw,r)
  if(!v)return null
  const runtimeQualified=callHost('qualifyRuntime',v)
  if(poisoned)return null
  if(q)assertRegisteredOwner(q.job,q.ctx)
  if(runtimeQualified!==true)return null
  const sourceAttested=await callHost('attestSource',v,r)
  if(poisoned)return null
  if(q)assertRegisteredOwner(q.job,q.ctx)
  return sourceAttested===true?v:null
 }
 async function fresh(v,r,mark,q=null){
  // Invalidation may arrive while capture/attestSource is awaiting actual
  // host I/O, even if the host subsequently returns a byte-identical scope.
  // Recheck own generation AND any registered private job after the await.
  if(q)assertRegisteredOwner(q.job,q.ctx)
  if(epoch!==mark)return false
  const current=await capture(r,q)
  if(q)assertRegisteredOwner(q.job,q.ctx)
  return epoch===mark&&stable(v,current)
 }
 function registerJob(job,ctx){
  // A job may be rejected by the native receipt validator yet still own a
  // private child needing cleanup. Only the actual returned handle for this
  // request/anchor may be disposed; a missing/foreign/reused handle cannot
  // establish OS reaping or safe disposal.
  need(plain(job)&&ref(job.handle)&&job.anchor===ctx.anchor&&job.jobNonce===ctx.jobNonce&&!usedHandles.has(job.handle)&&!ownedJobs.has(job),'private native job ownership unproven')
  const tracked=['preparedBytes','stagedBytes','reopenedBytes','sourceBeforeSha256','sourceAfterSha256','candidateSha256','disposition','launchAttestation']
  const owner={job,ctx,handle:job.handle,anchor:ctx.anchor,nonce:ctx.jobNonce,disposing:false,refs:Object.freeze(Object.fromEntries(tracked.map(k=>[k,job[k]]))),pins:null}
  usedHandles.add(owner.handle);ownedJobs.set(job,owner)
  if(poisoned)quarantine.add(owner);else liveOwners.add(owner)
 }
 function assertRegisteredOwner(job,ctx=null,disposing=false){
  try{
   need(!poisoned&&plain(job),'private job ownership missing or quarantined')
   const owner=ownedJobs.get(job)
   need(owner&&owner.job===job&&(!ctx||owner.ctx===ctx)&&owner.disposing===disposing&&job.handle===owner.handle&&job.anchor===owner.anchor&&job.jobNonce===owner.nonce&&
      Object.keys(owner.refs).every(k=>Object.is(job[k],owner.refs[k])),'private job ownership or receipt identity drift')
   if(owner.pins)for(const k of Object.keys(owner.pins)){
    const raw=job[k],pin=owner.pins[k]
    need(pin===null?raw===null:Buffer.isBuffer(raw)&&createHash('sha256').update(raw).digest('hex')===pin,'private verified child receipt bytes drift')
   }
   return owner
  }catch(e){poison();throw e}
 }
 function bindVerifiedJob(job,ctx){
  const owner=assertRegisteredOwner(job,ctx)
  owner.pins=Object.freeze(Object.fromEntries(['preparedBytes','stagedBytes','reopenedBytes'].map(k=>[k,job[k]===null?null:createHash('sha256').update(job[k]).digest('hex')])))
  assertRegisteredOwner(job,ctx)
 }
 async function discard(job){
  try{
   need(!poisoned,'private cleanup forbidden after permanent quarantine')
   const owner=assertRegisteredOwner(job)
   owner.disposing=true
   // Trusted host true is an explicit verified all-child reap and private
   // cleanup attestation, not merely success removing a pathname.
   const clean=await callHost('discard',owner.handle,job)
   need(assertRegisteredOwner(job,owner.ctx,true)===owner&&clean===true,'private job cleanup/reaping not proved')
   ownedJobs.delete(job);liveOwners.delete(owner)
  }catch(e){poison();throw e}
 }
 async function run(v,r,phase){
  const ctx=Object.freeze({scope:v.scope,request:r.selection,anchor:v.anchor,ownershipDigest:v.ownershipDigest,jobNonce:randomBytes(32).toString('hex'),generation:v.generation,intentEpoch:v.intentEpoch,phase})
  let job
  try{job=await callHost('runNative',ctx);registerJob(job,ctx)}
  catch(e){
   // If native launch did not return its authenticated own descriptor, keep
   // the context (and any returned opaque object) for external recovery.
   // Never hand a missing/foreign handle to host cleanup.
   if(!job||!ownedJobs.has(job))quarantine.add(Object.freeze({ctx,returnedJob:job&&typeof job==='object'?job:null,unprovenLaunch:true}))
   poison();throw e
  }
  assertRegisteredOwner(job,ctx)
  const n=verifyPrivateNativeJob(job,ctx,{attest:(j,c,h)=>{
   assertRegisteredOwner(j,c)
   const yes=callHost('attestNative',j,c,h)
   assertRegisteredOwner(j,c)
   return yes
  }})
  assertRegisteredOwner(job,ctx)
  if(!n){await discard(job);return null}
  bindVerifiedJob(job,ctx)
  return {ctx,job,n}
 }
 async function projection(v,r,q){
  assertRegisteredOwner(q.job,q.ctx)
  const n=q.n, before=v.publicState
  let after=before
  if(n.changed){
   const read=await callHost('projectCandidate',n.jobHandle,n,q.ctx)
   assertRegisteredOwner(q.job,q.ctx)
   if(!keys(read,['state','candidateSha256','reader','attestation'])||read.candidateSha256!==n.candidateArchiveSha256||!ref(read.reader)||read.reader===v.scope.worker||!ref(read.attestation))return null
   const yes=callHost('attestProjection',read,q.job,q.ctx,n)
   assertRegisteredOwner(q.job,q.ctx)
   if(yes!==true)return null
   after=copy(read.state)
  }
  const x={object:r.object,revision:r.revision,sequence:r.sequence,nativeVersion:'5.3.1',buildHash:'6dba84d904e6',request:r.selection,sourceDigest:v.scope.sourceDigest,
   ownershipDigest:v.ownershipDigest,sourceArchiveSha256:v.scope.archiveSha256,candidateArchiveSha256:n.candidateArchiveSha256,disposition:n.disposition,
   certificate:n.certificate,beforeRaw:n.beforeRaw,afterRaw:n.afterRaw,editAfter:n.editAfter,beforeTopology:topology(before),afterTopology:topology(after),actualIndexedWitness:n.actualIndexedWitness,storedSelection:n.storedSelection}
  need(diagnostics(before.mesh),'actual source public incidence differs')
  projectionPermit=canon(x)
  let draft
  try{draft=projector.prepare(x)}finally{projectionPermit=null}
  if(!draft)return null
  if(!n.changed)return {draft,expectedPublic:null}
  return {draft,expectedPublic:publicExpected(before,after,draft)}
 }
 async function preflight(raw){
  if(!active||poisoned||busy)return null
  invalidate();const r=parsePreflight(raw)
  if(!r)return null
  busy=true;const mark=epoch;let q=null
  try{
   // Same authenticated server serial lane; peer intent retires all fourteen
   // established proof families before actual private preview work.
   if(await callHost('retirePeers','beautify-preview')!==true||epoch!==mark)return null
   const v=await capture(r);if(!v||epoch!==mark)return null
   q=await run(v,r,'preview');if(!q||!await fresh(v,r,mark,q))return null
   const p=await projection(v,r,q);if(!p||!await fresh(v,r,mark,q))return null
   // Preview candidate is discarded BEFORE issuing the proof. Apply must run
   // independently from still-current immutable source; no stale private path.
   const completed=q;const n=completed.n;q=null;await discard(completed.job)
   if(!await fresh(v,r,mark))return null
   if(!n.changed){const plan=projector.finalize(p.draft,null);return plan?copy({schema:'BEAUTIFY_FACES_PUBLIC_PREVIEW_V1',plan,expectedPublic:null}):null}
   qualified={scope:v.scope,certificate:n.certificate}
   let token;try{token=proofs.issue(v.scope,r.selection,r.sequence,n.certificate)}finally{qualified=null}
   if(!token||epoch!==mark){proofs.invalidate();return null}
   const plan=projector.finalize(p.draft,token)
   if(!plan||epoch!==mark){proofs.invalidate();return null}
   pending={v,r,plan,expectedPublic:p.expectedPublic,certificate:n.certificate,protectedBeforeDigest:nativeDigest(n.protectedBefore),protectedAfterDigest:n.protectedAfterDigest,
    nativeAfterDigest:nativeDigest(n.actualAfter),previewCandidateSha:n.candidateArchiveSha256}
   return copy({schema:'BEAUTIFY_FACES_PUBLIC_PREVIEW_V1',plan,expectedPublic:p.expectedPublic})
  }catch{return null}
  finally{if(q)try{await discard(q.job)}catch{invalidate()}busy=false}
 }
 async function cancel(raw){
  if(!active||poisoned||busy)return false
  const x=parseCancel(raw),p=pending,mark=epoch
  if(!x||!p||x.object!==p.r.object||x.revision!==p.r.revision||x.sequence!==p.r.sequence||x.proof!==p.plan.proof)return false
  let v;try{v=await capture(p.r)}catch{return false}
  if(epoch!==mark||pending!==p||busy)return false
  if(!stable(p.v,v)){invalidate();return false}
  if(!proofs.cancel(v.scope,x.sequence,x.proof))return false
  invalidate();return true
 }
 function publicationIdentity(x,v){
  return keys(x,['scopeRefs','generation','intentEpoch','anchor','sourceSha256','unpublishedCandidateSha256'])&&
   keys(x.scopeRefs,['revision','entry','worker','focus','session','epoch','scene','layer','object','mesh'])&&
   Object.keys(x.scopeRefs).every(k=>Object.is(x.scopeRefs[k],v.scope[k]))&&
   x.generation===v.generation&&x.intentEpoch===v.intentEpoch&&x.anchor===v.anchor&&x.sourceSha256===v.scope.archiveSha256
 }
 async function apply(raw){
  if(!active||poisoned||busy)return {ok:false,resyncRequired:false}
  busy=true;const p=pending;pending=null;const mark=epoch;let q=null,gateUsed=false
  try{
   const c=parseCommit(raw);if(!p||!c||c.object!==p.r.object||c.revision!==p.r.revision||c.sequence!==p.r.sequence||!same(c.selection,p.r.selection)||c.proof!==p.plan.proof){proofs.invalidate();return {ok:false,resyncRequired:false}}
   const v=await capture(p.r)
   if(!stable(p.v,v)||callHost('qualifyRuntime',v)!==true||epoch!==mark){proofs.invalidate();return {ok:false,resyncRequired:false}}
   const consumed=proofs.consume(v.scope,c.selection,c.sequence,c.proof,c.confirm)
   if(!consumed||epoch!==mark||!nativeSame(consumed,p.certificate))return {ok:false,resyncRequired:false}
   // Host must retire all other proof families without incrementing own
   // current intent anchor; its serialized journal lane prevents a peer.
   if(await callHost('retirePeers','beautify-apply')!==true||!await fresh(v,p.r,mark))return {ok:false,resyncRequired:false}
   q=await run(v,p.r,'commit')
   if(!q||!q.n.changed||!await fresh(v,p.r,mark,q)||!nativeSame(q.n.certificate,p.certificate)||
    nativeDigest(q.n.protectedBefore)!==p.protectedBeforeDigest||q.n.protectedAfterDigest!==p.protectedAfterDigest||
    nativeDigest(q.n.actualAfter)!==p.nativeAfterDigest)return {ok:false,resyncRequired:false}
   const actual=await projection(v,p.r,q)
   if(!actual||!same(actual.expectedPublic,p.expectedPublic)||!same(actual.draft,omit(p.plan,new Set(['proof'])))||!await fresh(v,p.r,mark,q))return {ok:false,resyncRequired:false}
   assertRegisteredOwner(q.job,q.ctx)
   const receipt=publicReceipt(p.plan)
   let loaded=false
   // Future atomic host implementation copies *this* verified candidate
   // SHA to an unpublished versionFile, really LOADs same main worker and
   // captures after raw/protected/public witness. It may not publish unless
   // callbacks explicitly qualify the load and final journal rename.
   const spec=Object.freeze({candidateHandle:q.n.jobHandle,candidateSha256:q.n.candidateArchiveSha256,sourceSha256:v.scope.archiveSha256,entry:v.scope.entry,revision:v.scope.revision,worker:v.scope.worker,
      expectedPublic:p.expectedPublic,expectedNativeAfterDigest:p.nativeAfterDigest,expectedProtectedDigest:p.protectedAfterDigest,
      verifyLoaded(read){
       try{
        assertRegisteredOwner(q.job,q.ctx)
        if(loaded||gateUsed||epoch!==mark||!keys(read,['identity','nativeAfterDigest','protectedDigest','state','attestation'])||
         !publicationIdentity(read.identity,v)||read.identity.unpublishedCandidateSha256!==q.n.candidateArchiveSha256||
         read.nativeAfterDigest!==p.nativeAfterDigest||read.protectedDigest!==p.protectedAfterDigest||!plain(read.state)||
         peerReceipts.some(k=>Object.hasOwn(read.state,k))||Object.hasOwn(read.state,'meshBeautifyFaces')||Object.hasOwn(read.state,'token')||
         !same(publicProjection(read.state),p.expectedPublic)||!ref(read.attestation))return null
        const yes=callHost('attestLoaded',read,q.job,q.ctx)
        assertRegisteredOwner(q.job,q.ctx)
        if(yes!==true||epoch!==mark)return null
        loaded=true;return receipt
       }catch{return null}
      },
      beforePublish(){
       // Synchronous guard inside journal's post-fsync pre-rename callback.
       try{
        assertRegisteredOwner(q.job,q.ctx)
        if(!loaded||gateUsed||epoch!==mark)return false
        const i=callHost('currentPublicationIdentity')
        assertRegisteredOwner(q.job,q.ctx)
        if(!publicationIdentity(i,v)||i.unpublishedCandidateSha256!==q.n.candidateArchiveSha256)return false
        const yes=callHost('attestPublication',i,q.job,q.ctx)
        assertRegisteredOwner(q.job,q.ctx)
        if(yes!==true||epoch!==mark||!proofs.verifyAndFinish(v.scope,q.n.certificate)||epoch!==mark)return false
        assertRegisteredOwner(q.job,q.ctx)
        gateUsed=true;return true
       }catch{return false}
      }})
   assertRegisteredOwner(q.job,q.ctx)
   const publication=await callHost('publishUnpublished',spec)
   assertRegisteredOwner(q.job,q.ctx)
   // A valid pre-rename callback is not proof that the atomic rename actually
   // committed. Require independent persisted journal + real current worker
   // result attestation from the trusted host after the rename.
   if(epoch!==mark||!gateUsed||!keys(publication,['state','journal','attestation'])||!ref(publication.attestation))return {ok:false,resyncRequired:gateUsed}
   const result=publication.state,j=publication.journal
   if(!keys(j,['entry','previousEntry','revision','previousRevision','archiveSha256','sourceSha256','worker','generation','session','sourceEpoch'])||
      !text(j.entry)||j.entry===v.scope.entry||j.previousEntry!==v.scope.entry||j.revision!==p.r.revision+1||j.previousRevision!==p.r.revision||
      j.archiveSha256!==q.n.candidateArchiveSha256||j.sourceSha256!==v.scope.archiveSha256||j.worker!==v.scope.worker||j.generation!==v.generation||j.session!==v.scope.session||j.sourceEpoch!==v.scope.epoch)return {ok:false,resyncRequired:true}
   const committedAttested=callHost('attestCommitted',publication,q.job,q.ctx)
   assertRegisteredOwner(q.job,q.ctx)
   if(committedAttested!==true||epoch!==mark||!plain(result)||result.revision!==p.r.revision+1||!same(result.meshBeautifyFaces,receipt)||!same(result.selected,receipt.selectedAfter)||
      peerReceipts.some(k=>Object.hasOwn(result,k))||Object.hasOwn(result,'token')||!same(publicProjection(result),p.expectedPublic))return {ok:false,resyncRequired:true}
   const committed=q;q=null;await discard(committed.job)
   if(epoch!==mark)return {ok:false,resyncRequired:true}
   return {ok:true,state:copy(result),resyncRequired:false}
  }catch{return {ok:false,resyncRequired:gateUsed}}
  finally{proofs.invalidate();if(q)try{await discard(q.job)}catch{invalidate()}busy=false}
 }
 return Object.freeze({preflight,cancel,apply,invalidate,isPoisoned:()=>poisoned,quarantinedCount:()=>quarantine.size})
}
