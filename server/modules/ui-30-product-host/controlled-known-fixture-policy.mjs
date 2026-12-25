// Source-only qualification policy, never a broker or readiness provider.
// All fixture fingerprint values must come from a separate trusted, local
// operator descriptor. No archive hash/path/native receipt resides here.
import {captureJSON,capturePublication,parseRequest,sameJSON,sha256,hex32} from '../ui-30-object-select/selection-contract.mjs';
const own=(x,k)=>Object.hasOwn(x,k)
const exact=(x,ks)=>{
 if(!x||typeof x!=='object'||Array.isArray(x)||![Object.prototype,null].includes(Object.getPrototypeOf(x)))return false
 const d=Object.getOwnPropertyDescriptors(x)
 return Reflect.ownKeys(d).length===ks.length&&ks.every(k=>own(d,k)&&own(d[k],'value')&&d[k].enumerable===true)
}
const id=x=>typeof x==='string'&&!['__proto__','constructor','prototype'].includes(x)&&x.length>0&&Buffer.byteLength(x,'utf8')<=63&&!/[\u0000-\u001f\u007f]/u.test(x)
const epoch=x=>Number.isSafeInteger(x)&&x>=0&&x<Number.MAX_SAFE_INTEGER
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x)
const names=Object.freeze(['A','B','C'])
const intents=new WeakSet(),sources=new WeakSet()
export function captureControlledFixtureIntent(raw){
 const x=captureJSON(raw,{nodes:64,bytes:4096})
 if(!exact(x,['schema','intent','lane','runtime','buildHash','sourceSha256','byteLength','entry','revision','scene','layer','frame','subframe','initialFocus','domain','selected','active','action'])||
 x.schema!=='UI30_LOCAL_CONTROLLED_FIXTURE_V1'||x.intent!=='QUALIFICATION_ONLY'||x.lane!=='TRIANGLE_V1'||
 !sameJSON(x.runtime,[5,3,1])||x.buildHash!=='6dba84d904e6'||!sha256(x.sourceSha256)||
 !Number.isSafeInteger(x.byteLength)||x.byteLength<1||x.byteLength>16*1024*1024||!uuid(x.entry)||x.revision!==0||
 !id(x.scene)||!id(x.layer)||!Number.isSafeInteger(x.frame)||typeof x.subframe!=='number'||Math.fround(x.subframe)!==x.subframe||x.subframe<0||x.subframe>=1||
 x.initialFocus!=='A'||!sameJSON(x.domain,names)||!sameJSON(x.selected,['A'])||x.active!=='A'||x.action!=='SELECT')return null
 intents.add(x);return x
}
// This is a source fence, not archive admission. Main worker/publication refs
// must come from the private service closure, never from HTTP. Qualification
// requires separate actual process/runtime/file/sandbox/native evidence.
export function captureControlledMainSource(d,intent){
 if(!intents.has(intent)||!exact(d,['entry','revision','mainWorker','mainGeneration','writeEpoch','publication','healthy','importing','peerPending','closing'])||
 d.entry!==intent.entry||d.revision!==intent.revision||!d.mainWorker||typeof d.mainWorker!=='object'||
 !hex32(d.mainGeneration)||!epoch(d.writeEpoch)||d.healthy!==true||d.importing!==false||d.peerPending!==false||d.closing!==false)return null
 const publication=captureJSON(d.publication)
 const projected=capturePublication(publication,intent.layer)
 if(!projected||projected.scene!==intent.scene||projected.frame!==intent.frame||projected.subframe!==intent.subframe||
 projected.displayed!==intent.initialFocus||!sameJSON(projected.domain,intent.domain)||
 !sameJSON(projected.archived,{active:intent.active,selected:intent.selected}))return null
 const s=Object.freeze({intent,entry:d.entry,revision:d.revision,mainWorker:d.mainWorker,mainGeneration:d.mainGeneration,
 writeEpoch:d.writeEpoch,publicationRef:d.publication,publication,projected})
 sources.add(s);return s
}
export function sameControlledMainSource(a,b){
 return sources.has(a)&&sources.has(b)&&['intent','entry','revision','mainWorker','mainGeneration','writeEpoch','publicationRef'].every(k=>a[k]===b[k])&&
 sameJSON(a.publication,b.publication)&&sameJSON(a.projected,b.projected)
}
// This does not issue a public capability. It is the REQUIRED guard before
// the existing route workflow can acquire a lease. A fixed launcher only
// knows SELECT with exact [A]/A seed, not general V1 selection operators.
export function fixedKnownFixtureRequest(raw,s,principal){
 if(!sources.has(s)||!exact(principal,['account','workspace','session'])||!['account','workspace','session'].every(k=>hex32(principal[k])))return null
 const r=parseRequest(raw)
 if(!r||r.session!==principal.session||r.entry!==s.entry||r.revision!==s.revision||r.mainGeneration!==s.mainGeneration||
 r.action!==s.intent.action||r.active!==s.intent.active||!sameJSON(r.selected,s.intent.selected)||
 !sameJSON(r.view.rendered,s.intent.domain)||!sameJSON(r.view.selectable,s.intent.domain))return null
 return r
}
