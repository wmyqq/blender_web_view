// Detached server one-use store. No edit route imports this module.
// Actual typed Python validation, public projection and native archive receipt
// must be provided by a trusted future adapter, not by a client or JSON body.
import { randomBytes } from 'node:crypto'
const own = (x,k) => Object.hasOwn(x,k)
const exact = (x,ks) => x!==null && typeof x==='object' && !Array.isArray(x) &&
  Object.keys(x).length===ks.length && ks.every(k=>own(x,k))
const nat = x=>Number.isSafeInteger(x)&&x>=0
const pos = x=>nat(x)&&x>0
const txt = x=>typeof x==='string'&&x.length>0&&x.length<=256&&!x.includes('\0')
const hex = x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const ref = x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
function canonical(x){
  if(x===null||typeof x==='boolean'||typeof x==='string'||typeof x==='number'&&Number.isFinite(x))
    return JSON.stringify(x)
  if(Array.isArray(x)){
    if(Object.keys(x).length!==x.length||Array.from({length:x.length},(_,i)=>own(x,i)).some(v=>!v))throw Error('sparse array')
    return '['+x.map(canonical).join(',')+']'
  }
  if(!ref(x)||Object.getPrototypeOf(x)!==Object.prototype&&Object.getPrototypeOf(x)!==null)throw Error('plain raw object expected')
  return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}'
}
const same=(a,b)=>{try{return canonical(a)===canonical(b)}catch{return false}}
function freeze(x){if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x)}return x}
const copy=x=>freeze(JSON.parse(canonical(x)))
const setSame=(a,b)=>same([...a].sort((x,y)=>x-y),[...b].sort((x,y)=>x-y))
function denseIds(a,n,k=null){
 return Array.isArray(a)&&Object.keys(a).length===a.length&&Array.from({length:a.length},(_,i)=>own(a,i)).every(Boolean)&&
  (k===null||a.length===k)&&new Set(a).size===a.length&&a.every(x=>nat(x)&&x<n)
}
function req(r){
 return exact(r,['mode','ids','activeFace','angle'])&&r.mode==='f'&&r.angle==='DEFAULT_180'&&
  Array.isArray(r.ids)&&r.ids.length>=2&&r.ids.length<=32&&r.ids.length%2===0&&denseIds(r.ids,30000)&&
  nat(r.activeFace)&&r.activeFace===r.ids.at(-1)
}
const scopeKeys=['revision','entry','worker','focus','session','epoch','scene','layer','frame','subframeBits','object','mesh','sourceDigest','archiveSha256','publicBeforeDigest','runtime']
function validScope(s){
 return exact(s,scopeKeys)&&nat(s.revision)&&txt(s.entry)&&ref(s.worker)&&ref(s.focus)&&txt(s.session)&&nat(s.epoch)&&
  txt(s.scene)&&txt(s.layer)&&Number.isSafeInteger(s.frame)&&typeof s.subframeBits==='string'&&/^[0-9a-f]{8}$/.test(s.subframeBits)&&
  txt(s.object)&&txt(s.mesh)&&hex(s.sourceDigest)&&hex(s.archiveSha256)&&hex(s.publicBeforeDigest)&&
  (s.runtime==='4.3.2/Unknown'||s.runtime==='5.3.1/6dba84d904e6')
}
function sameScope(a,b){return validScope(a)&&validScope(b)&&scopeKeys.every(k=>Object.is(a[k],b[k]))}
function pairKey(a){return [...a].sort((x,y)=>x-y).join(':')}
function oriented(row){const i=row.indexOf(Math.min(...row));return row.slice(i).concat(row.slice(0,i)).join(':')}
function faceSetFor(quad,diag){
 const [a,b,c,d]=quad,ac=pairKey([a,c]),bd=pairKey([b,d]),k=pairKey(diag)
 const rows=k===ac?[[a,b,c],[a,c,d]]:k===bd?[[a,b,d],[b,c,d]]:null
 return rows&&rows.map(oriented).sort()
}
export function validStockCertificate(c,s,r){
 if(!validScope(s)||!req(r)||!exact(c,['schema','object','mesh','sourceDigest','sourceArchiveSha256','runtime','request','counts','pairs','changedPairs','wouldWrite','nativeStatus',
      'selectedDomains','nativeEditAfter','afterDigest','publicationAuthorized'])||
   c.schema!=='BEAUTIFY_STOCK_CERT_V1'||c.object!==s.object||c.mesh!==s.mesh||c.sourceDigest!==s.sourceDigest||c.sourceArchiveSha256!==s.archiveSha256||c.runtime!==s.runtime||
   !same(c.request,r)||!hex(c.afterDigest)||c.afterDigest===c.sourceDigest||c.publicationAuthorized!==false||!same(c.nativeStatus,['FINISHED'])||
   c.wouldWrite!==true||c.changedPairs!==r.ids.length/2||!Array.isArray(c.counts)||c.counts.length!==4||
   !c.counts.every(pos)||c.counts.slice(0,3).some(x=>x>30000)||c.counts[3]>120000||
   !Array.isArray(c.pairs)||c.pairs.length!==c.changedPairs||!denseIds(r.ids,c.counts[2]))return false
 const [V,E,F,L]=c.counts,seen=new Set(),sourceFaces=new Set(),oldFaceKeys=new Set(),newFaceKeys=new Set()
 for(const p of c.pairs){
   if(!exact(p,['sourceFaces','vertices','oldDiagonal','actualDiagonal','changed','oldFaceKeys','newFaceKeys'])||
     !denseIds(p.sourceFaces,F,2)||p.sourceFaces.some(i=>sourceFaces.has(i)||!r.ids.includes(i))||
     !denseIds(p.vertices,V,4)||p.vertices.some(v=>seen.has(v))||!denseIds(p.oldDiagonal,V,2)||!denseIds(p.actualDiagonal,V,2)||
     !p.oldDiagonal.every(v=>p.vertices.includes(v))||!p.actualDiagonal.every(v=>p.vertices.includes(v))||
     p.changed!==true||pairKey(p.oldDiagonal)===pairKey(p.actualDiagonal)||new Set([...p.oldDiagonal,...p.actualDiagonal]).size!==4||
     !Array.isArray(p.oldFaceKeys)||!Array.isArray(p.newFaceKeys)||p.oldFaceKeys.length!==2||p.newFaceKeys.length!==2||
     ![...p.oldFaceKeys,...p.newFaceKeys].every(f=>denseIds(f,V,3)))return false
   const a=faceSetFor(p.vertices,p.oldDiagonal),b=faceSetFor(p.vertices,p.actualDiagonal)
   if(!a||!b||!same(a,p.oldFaceKeys.map(oriented).sort())||!same(b,p.newFaceKeys.map(oriented).sort())||
        a.some(k=>oldFaceKeys.has(k))||b.some(k=>newFaceKeys.has(k)))return false
   p.sourceFaces.forEach(x=>sourceFaces.add(x));p.vertices.forEach(x=>seen.add(x));a.forEach(x=>oldFaceKeys.add(x));b.forEach(x=>newFaceKeys.add(x))
 }
 if(!setSame(r.ids,sourceFaces))return false
 const sd=c.selectedDomains,ed=c.nativeEditAfter
 if(!exact(sd,['v','e','f'])||!denseIds(sd.v,V,seen.size)||!setSame(sd.v,seen)||
   !denseIds(sd.e,E,5*c.changedPairs)||!denseIds(sd.f,F,2*c.changedPairs)||
   !exact(ed,['domains','activeFace','history'])||!exact(ed.domains,['v','e','f'])||
   !denseIds(ed.domains.v,V,seen.size)||!setSame(ed.domains.v,seen)||!denseIds(ed.domains.e,E,sd.e.length)||
   !denseIds(ed.domains.f,F,sd.f.length)||!(ed.activeFace===null||ed.domains.f.includes(ed.activeFace))||
   !Array.isArray(ed.history)||ed.history.length>ed.domains.f.length)return false
 const history=new Set()
 for(const h of ed.history){
   if(!Array.isArray(h)||h.length!==2||h[0]!=='f'||!ed.domains.f.includes(h[1])||history.has(h[1]))return false
   history.add(h[1])
 }
 return true
}
export function createBeautifyProofStore({enabled=false,qualified=()=>false,now=()=>performance.now(),ttlMs=15000}={}){
 let pending=null,consumed=null,lastClock=-Infinity
 const invalidate=()=>{pending=null;consumed=null}
 function clock(){const t=now();if(typeof t!=='number'||!Number.isFinite(t)||t<lastClock){invalidate();return null}lastClock=t;return t}
 function still(p,s){const t=clock();return !!p&&t!==null&&t>=p.time&&t-p.time<ttlMs&&sameScope(p.scope,s)}
 function issue(s,r,sequence,certificate){
   invalidate();const t=clock()
   if(enabled!==true||t===null||typeof ttlMs!=='number'||!Number.isFinite(ttlMs)||ttlMs<=0||!pos(sequence)||
     !validStockCertificate(certificate,s,r)||qualified(s,certificate)!==true)return null
   const proof=randomBytes(32).toString('hex')
   pending={scope:Object.freeze({...s}),request:copy(r),expected:copy(certificate),sequence,proof,time:t}
   return proof
 }
 function consume(s,r,sequence,proof,confirm){
   const p=pending;pending=null;consumed=null
   if(!still(p,s)||confirm!==true||!req(r)||!same(r,p.request)||sequence!==p.sequence||!hex(proof)||proof!==p.proof)return null
   consumed=p
   return p.expected
 }
 function verifyAndFinish(s,certificate){
   const p=consumed;consumed=null
   return !!p&&still(p,s)&&validStockCertificate(certificate,s,p.request)&&same(certificate,p.expected)
 }
 function cancel(s,sequence,proof){
   if(!still(pending,s)||pending.sequence!==sequence||!hex(proof)||pending.proof!==proof)return false
   pending=null;return true
 }
 function observe(s){if((pending&&!still(pending,s))||(consumed&&!still(consumed,s)))invalidate()}
 return Object.freeze({issue,consume,verifyAndFinish,cancel,observe,invalidate})
}
