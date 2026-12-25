// Detached trusted child receipt validator. Never parse these from HTTP/body.
// Default workflow authority is OFF; this does not attest process/filesystem
// execution by itself. Host must attest exact isolated launch and actual FDs.
import {createHash} from 'node:crypto'
import {validStockCertificate} from './beautify-proof.mjs'
const own=(x,k)=>Object.hasOwn(x,k)
export const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)
export const keys=(x,ks)=>plain(x)&&Object.keys(x).length===ks.length&&ks.every(k=>own(x,k))
export const sha=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
export const nat=x=>Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0)
const dense=(x,n)=>Array.isArray(x)&&x.length===n&&Object.keys(x).length===n&&Array.from({length:n},(_,i)=>own(x,i)).every(Boolean)
const need=(ok,m)=>{if(!ok)throw Error(m)}
const bytesSHA=b=>createHash('sha256').update(b).digest('hex')
const unicodeOrder=(a,b)=>{
 const aa=Array.from(a,x=>x.codePointAt(0)),bb=Array.from(b,x=>x.codePointAt(0))
 for(let i=0;i<Math.min(aa.length,bb.length);i++)if(aa[i]!==bb[i])return aa[i]-bb[i]
 return aa.length-bb.length
}
const ascii=x=>{const q=JSON.stringify(x);let out='';for(let i=0;i<q.length;i++){const n=q.charCodeAt(i);out+=n>=127?String.fromCharCode(92)+'u'+n.toString(16).padStart(4,'0'):q[i]}return out}
// Verified actual child receipts contain only integers (float values are
// losslessly typed f32/f64 strings). Do NOT hash JSON.stringify of arbitrary
// JS numbers as if it were Python ensure_ascii/sort_keys canonical JSON.
export function nativeCanonical(value){
 let cells=0
 function enc(v,d){
  need(++cells<=2000000&&d<=64,'native receipt budget')
  if(v===null||typeof v==='boolean')return JSON.stringify(v)
  if(typeof v==='string'){need(v.length<=32768,'native scalar budget');return ascii(v)}
  if(typeof v==='number'){need(Number.isSafeInteger(v)&&!Object.is(v,-0),'native receipt untyped numeric value');return String(v)}
  if(Array.isArray(v)){need(v.length<=120000&&dense(v,v.length),'native sparse array');return '['+v.map(x=>enc(x,d+1)).join(',')+']'}
  need(plain(v)&&Object.keys(v).length<=100000,'native receipt unknown object')
  return '{'+Object.keys(v).sort(unicodeOrder).map(k=>ascii(k)+':'+enc(v[k],d+1)).join(',')+'}'
 }
 return enc(value,0)
}
export const nativeDigest=v=>bytesSHA(nativeCanonical(v))
export const nativeSame=(a,b)=>nativeCanonical(a)===nativeCanonical(b)
function readBytes(raw){
 need(Buffer.isBuffer(raw)&&raw.length>0&&raw.length<=32*1024*1024,'bounded child receipt bytes')
 const snapshot=Buffer.from(raw),str=new TextDecoder('utf-8',{fatal:true}).decode(snapshot),v=JSON.parse(str)
 // Python child writes exactly canonical UTF-8 ASCII JSON. Exact byte
 // equality catches duplicate object keys, unknown number types/float
 // representations, sparse/different ordering, and malformed provenance.
 need(nativeCanonical(v)===str,'noncanonical or duplicated child receipt')
 const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x)}return x}
 return {value:freeze(v),hash:bytesSHA(snapshot)}
}
const requestKeys=['mode','ids','activeFace','angle']
export function actualSelection(r){return keys(r,requestKeys)&&r.mode==='f'&&r.angle==='DEFAULT_180'&&dense(r.ids,2)&&r.ids.every(nat)&&r.ids[0]===0&&r.ids[1]===1&&r.activeFace===1}
const processKeys=['pid','nonce']
const process=x=>keys(x,processKeys)&&nat(x.pid)&&x.pid>0&&sha(x.nonce)
const distinct=(a,b)=>process(a)&&process(b)&&a.pid!==b.pid&&a.nonce!==b.nonce
const leaseKeys=['schema','jobDir','sourceSha256','entry','revision','jobNonce']
const preparedKeys=['schema','lease','object','request','history','referenceProcess','summary','protection','plan','publicationAuthorized']
const stagedKeys=['schema','lease','object','request','history','process','referenceProcess','native','protectedBefore','protectedAfter','plan','inMemory','candidateSha256','publicationAuthorized']
const reopenKeys=['schema','lease','candidateSha256','sourceSha256','referenceProcess','operationProcess','reopenProcess','actualCertificate','actualAfter','protectedDigest','actualIndexedWitness','publicationAuthorized']
const certKeys=['schema','object','mesh','sourceDigest','sourceArchiveSha256','runtime','request','counts','pairs','changedPairs','wouldWrite','nativeStatus','selectedDomains','nativeEditAfter','afterDigest','publicationAuthorized']
const hist=r=>[['f',r.activeFace]]
const domain={v:[0,1,2,3],e:[0,1,2,3,4],f:[0,1]}
const cycle=f=>{need(dense(f,3)&&new Set(f).size===3&&f.every(x=>nat(x)&&x<4),'native actual face');const i=f.indexOf(Math.min(...f));return f.slice(i).concat(f.slice(0,i)).join(':')}
const ownDigest=(summary,protection)=>nativeDigest({target:summary.targetOwnership,ids:protection.ids,owner:protection.owner,materialsAndOwners:protection.materialsAndOwners})
function rawShape(summary,s){
 need(plain(summary)&&nativeSame(summary.version,[5,3,1])&&summary.build==='6dba84d904e6'&&summary.scene===s.scene&&nativeSame(summary.frame,[s.frame,{f32:s.subframeBits,f64:summary.frame?.[1]?.f64}])&&
  plain(summary.meshes)&&plain(summary.meshes[s.mesh])&&plain(summary.objects)&&plain(summary.objects[s.object]),'raw native current scene/object/mesh')
 const m=summary.meshes[s.mesh]
 need(m.name===s.mesh&&dense(m.vertices,4)&&dense(m.edges,5)&&dense(m.faces,2)&&dense(m.loops,6)&&dense(m.triangles,2)&&nativeSame(m.UV,{active:-1,layers:[]}), 'strict native target scope or UV withheld')
 return m
}
function refLease(a,s,ctx){
 const {request,jobNonce}=ctx
 const l=a.lease
 need(keys(l,leaseKeys)&&l.schema==='BEAUTIFY_ARCHIVE_LEASE_V1'&&typeof l.jobDir==='string'&&l.jobDir.startsWith('/')&&/^beautify-job-[a-zA-Z0-9_-]+$/.test(l.jobDir.split('/').at(-1))&&
  l.jobNonce===jobNonce&&sha(l.jobNonce)&&l.sourceSha256===s.archiveSha256&&l.entry===s.entry&&l.revision===s.revision&&a.object===s.object&&nativeSame(a.request,request)&&nativeSame(a.history,hist(request))&&a.publicationAuthorized===false,'trusted actual source lease binding')
 return l
}
function checkStored(m,edit,stored){
 const faceIndex=new Map(m.faces.map((f,i)=>[cycle(f.v),i]))
 need(faceIndex.size===2&&dense(edit.faces,2),'actual live/persisted face bijection')
 const map=edit.faces.map((f,i)=>{need(f.id===i&&faceIndex.has(cycle(f.v)),'actual live face index');return faceIndex.get(cycle(f.v))})
 need(new Set(map).size===2&&keys(stored,['activeFace','domains','history'])&&nativeSame(stored.domains,domain),'actual archive selected domains')
 const active=edit.activeFace===null?null:map[edit.activeFace]
 need(Array.isArray(edit.selectHistory)&&edit.selectHistory.every(h=>dense(h,2)&&h[0]==='f'&&nat(h[1])&&h[1]<2),'actual native history')
 need(active===stored.activeFace&&nativeSame(stored.history,edit.selectHistory.map(h=>['f',map[h[1]]])),'actual stored history differs')
 return stored
}
// This distribution holds no private measured source authorization.
// Never allow receipt content, environment or attestation to replace it.
export const privateNativeEvidenceAvailable=()=>false
function safeProtection(){
 need(false,'private measured protection unavailable in source-only distribution')
}
export function verifyPrivateNativeJob(job,ctx,options){
 if(!privateNativeEvidenceAvailable())return null // no reading receipt or attestation
 const {attest=()=>false}=options??{}
 try{
  const s=ctx.scope,r=ctx.request
  if(!actualSelection(r)||!keys(job,['handle','anchor','jobNonce','preparedBytes','stagedBytes','reopenedBytes','sourceBeforeSha256','sourceAfterSha256','candidateSha256','disposition','launchAttestation'])||
   !plain(job.handle)||!plain(job.launchAttestation)||job.anchor!==ctx.anchor||job.jobNonce!==ctx.jobNonce||
   job.sourceBeforeSha256!==s.archiveSha256||job.sourceAfterSha256!==s.archiveSha256||
   s.runtime!=='5.3.1/6dba84d904e6')return null
  const ar=readBytes(job.preparedBytes),br=readBytes(job.stagedBytes),a=ar.value,b=br.value
  let cr=null
  need(keys(a,preparedKeys)&&a.schema==='BEAUTIFY_PREPARED_V1'&&keys(b,stagedKeys)&&b.schema==='BEAUTIFY_STAGED_V1','exact child phase schema')
  const l=refLease(a,s,ctx)
  need(nativeSame(refLease(b,s,ctx),l)&&nativeSame(a.referenceProcess,b.referenceProcess)&&distinct(a.referenceProcess,b.process),'child phase/independent process identity')
  const before=rawShape(a.summary,s)
  need(nativeDigest(a.summary)===s.sourceDigest&&ownDigest(a.summary,a.protection)===ctx.ownershipDigest&&
   nativeSame(a.protection,b.protectedBefore)&&nativeSame(a.plan,b.plan)&&a.plan.schema==='BEAUTIFY_SOURCE_V1'&&a.plan.sourceDigest===s.sourceDigest&&a.plan.object===s.object&&a.plan.mesh===s.mesh&&nativeSame(a.plan.request,r)&&nativeSame(a.plan.counts,[4,5,2,6])&&nativeSame(a.plan.seedDomains,domain),'actual source plan or raw digest differs')
  safeProtection(a.protection,s);safeProtection(b.protectedAfter,s)
  const n=b.native
  need(plain(n)&&n.operator==='mesh.beautify_fill'&&n.poll===true&&n.dispatched===true&&n.prevalidated===true&&n.postvalidated===true&&n.nativeError===null&&nativeSame(n.nativeResult,['FINISHED'])&&n.independentBaseMatched===true&&n.inputSha256===s.archiveSha256&&n.expectedArchiveSha256===s.archiveSha256&&nativeSame(n.before,a.summary),'actual sole native stock result')
  const after=rawShape(n.after,s)
  need(nativeSame(before.vertices,after.vertices)&&ownDigest(n.after,b.protectedAfter)===ctx.ownershipDigest&&
   nativeSame(Object.fromEntries(Object.entries(b.protectedBefore).filter(([k])=>k!=='storedSelection')),
               Object.fromEntries(Object.entries(b.protectedAfter).filter(([k])=>k!=='storedSelection')))&&
   nativeSame(Object.fromEntries(Object.entries(b.protectedBefore.storedSelection).filter(([k])=>k!==s.mesh)),
              Object.fromEntries(Object.entries(b.protectedAfter.storedSelection).filter(([k])=>k!==s.mesh))),'actual protected scene/source owner differs')
  const stored=checkStored(after,n.editAfter,b.protectedAfter.storedSelection[s.mesh])
  const im=b.inMemory
  need(keys(im,certKeys)&&im.schema==='BEAUTIFY_IN_MEMORY_ONLY_V1'&&im.object===s.object&&im.mesh===s.mesh&&im.sourceDigest===s.sourceDigest&&
       im.sourceArchiveSha256===s.archiveSha256&&im.runtime===s.runtime&&nativeSame(im.request,r)&&nativeSame(im.counts,[4,5,2,6])&&
       im.afterDigest===nativeDigest(n.after)&&nativeSame(im.nativeStatus,['FINISHED'])&&im.publicationAuthorized===false&&
       typeof im.wouldWrite==='boolean'&&im.changedPairs===(im.wouldWrite?1:0)&&dense(im.pairs,1),'in-memory native certificate')
  let certificate,readback=null,indexed=null
  if(im.wouldWrite){
   need(sha(b.candidateSha256)&&b.candidateSha256===job.candidateSha256&&job.candidateSha256!==s.archiveSha256&&job.disposition==='PRIVATE_CANDIDATE_VERIFIED','actual private candidate bytes not anchored')
   cr=readBytes(job.reopenedBytes);const c=cr.value
   need(keys(c,reopenKeys)&&c.schema==='BEAUTIFY_REOPEN_VERIFIED_V1'&&c.publicationAuthorized===false&&nativeSame(c.lease,l)&&c.candidateSha256===job.candidateSha256&&c.sourceSha256===s.archiveSha256&&
    nativeSame(c.referenceProcess,a.referenceProcess)&&nativeSame(c.operationProcess,b.process)&&distinct(c.referenceProcess,c.reopenProcess)&&distinct(c.operationProcess,c.reopenProcess)&&
    nativeSame(c.actualAfter,n.after)&&c.protectedDigest===nativeDigest(b.protectedAfter)&&nativeSame({...c.actualCertificate,schema:'BEAUTIFY_IN_MEMORY_ONLY_V1'},im)&&validStockCertificate(c.actualCertificate,s,r),'actual independent reopen certificate')
   indexed=c.actualIndexedWitness
   need(keys(indexed,['mesh','verticesRaw','edges','faces','loops','triangles','pairs','storedSelection','ownershipDigest'])&&indexed.mesh===s.mesh&&indexed.ownershipDigest===ctx.ownershipDigest&&
    nativeSame(indexed.verticesRaw,after.vertices.map(v=>v.co))&&nativeSame(indexed.edges,after.edges.map(e=>e.v))&&nativeSame(indexed.faces,after.faces.map(f=>f.v))&&
    nativeSame(indexed.loops,after.loops)&&nativeSame(indexed.triangles,after.triangles)&&nativeSame(indexed.storedSelection,stored),'actual serialized index witness')
   certificate=c.actualCertificate;readback=c
  }else{
   // No archive exists. This is explicitly the actual in-memory no-write
   // status, not a fictitious independently reopened result.
   need(job.reopenedBytes===null&&job.candidateSha256===null&&b.candidateSha256===null&&job.disposition==='DISCARDED_NO_WRITE'&&nativeSame(n.before,n.after)&&
    im.afterDigest===s.sourceDigest&&im.pairs[0].changed===false&&nativeSame(im.pairs[0].oldDiagonal,im.pairs[0].actualDiagonal),'native no-op must have no save')
   certificate=im
  }
  // Host attestation must verify actual private-process and file identities,
  // payload request/previous receipt SHA and no-write/candidate disposition.
  // No caller-provided boolean is sufficient.
  const pins=Object.freeze({preparedSha:ar.hash,stagedSha:br.hash,reopenedSha:cr?.hash??null})
  const handle=job.handle,candidate=job.candidateSha256,disposition=job.disposition
  const bytesMatch=()=>bytesSHA(job.preparedBytes)===pins.preparedSha&&bytesSHA(job.stagedBytes)===pins.stagedSha&&
       (job.reopenedBytes?bytesSHA(job.reopenedBytes):null)===pins.reopenedSha&&job.handle===handle&&job.anchor===ctx.anchor&&job.jobNonce===ctx.jobNonce&&
       job.candidateSha256===candidate&&job.disposition===disposition&&job.sourceBeforeSha256===s.archiveSha256&&job.sourceAfterSha256===s.archiveSha256
  if(!bytesMatch()||attest(job,ctx,pins)!==true||!bytesMatch())return null
  return Object.freeze({job,jobHandle:handle,disposition,certificate,beforeRaw:before,afterRaw:after,editAfter:n.editAfter,
       protectedBefore:a.protection,protectedAfter:b.protectedAfter,protectedAfterDigest:nativeDigest(b.protectedAfter),
       actualIndexedWitness:indexed,storedSelection:stored,actualAfter:n.after,changed:im.wouldWrite,sourceArchiveSha256:s.archiveSha256,candidateArchiveSha256:candidate,readback})
 }catch{return null}
}
