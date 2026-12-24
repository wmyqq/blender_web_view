// One bounded native result receipt. No client-supplied result is trusted.
import {randomBytes} from 'node:crypto'
const keys=(o,k)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x))
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const ids=(a,n,length=null)=>Array.isArray(a)&&(length===null||a.length===length)&&new Set(a).size===a.length&&a.every(i=>Number.isSafeInteger(i)&&i>=0&&i<n)
const ordered=a=>[...a].sort((a,b)=>a-b)
const canonical=a=>ids(a,63)&&a.length>=1&&a.length<=16?ordered(a):null
const seq=n=>Number.isSafeInteger(n)&&n>0
const ctx=c=>c&&typeof c.entry==='string'&&c.entry.length>0&&Number.isSafeInteger(c.revision)&&c.revision>=0
const objectName=o=>typeof o==='string'&&o.length>0&&o.length<=256&&!o.includes('\0')
const token=p=>typeof p==='string'&&/^[0-9a-f]{64}$/.test(p)
const point=p=>Array.isArray(p)&&p.length===3&&p.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=10000)
const edgeKey=e=>ordered(e).join(':')
function nativeResult(r,object,source){
 const fields=['kind','sourceIds','cuts','smoothness','before','after','vertices','edges','outerMap','splits','selected','selectedDomains']
 if(!r||r.object!==object||r.kind!=='SUBDIVIDE_WIRE'||!eq(r.sourceIds,source)||r.cuts!==1||r.smoothness!==0||
  !Array.isArray(r.before)||r.before.length!==3||!Number.isSafeInteger(r.before[0])||r.before[0]<2||r.before[0]>64||
  !Number.isSafeInteger(r.before[1])||r.before[1]<1||r.before[1]>=r.before[0]||r.before[2]!==0||
  !source.every(i=>i<r.before[1])||!eq(r.after,[r.before[0]+source.length,r.before[1]+source.length,0]))return null
 const [v,e]=r.after
 if(!Array.isArray(r.vertices)||r.vertices.length!==v||!r.vertices.every(point)||new Set(r.vertices.map(p=>JSON.stringify(p))).size!==v||
  !Array.isArray(r.edges)||r.edges.length!==e||r.edges.some(x=>!ids(x,v,2))||new Set(r.edges.map(edgeKey)).size!==e||
  !Array.isArray(r.outerMap)||r.outerMap.length!==r.before[0]||r.outerMap.some((x,i)=>!Array.isArray(x)||x.length!==2||x[0]!==i)||
  !ids(r.outerMap.map(x=>x[1]),v,r.before[0])||!Array.isArray(r.splits)||r.splits.length!==source.length)return null
 const preserved=new Set(r.outerMap.map(x=>x[1])),splitKeys=new Set(),selectedVerts=new Set()
 for(const [i,x]of r.splits.entries()){
  if(!keys(x,['source','vertex','co','edges'])||x.source!==source[i]||!ids([x.vertex],v,1)||preserved.has(x.vertex)||
    !point(x.co)||!eq(x.co,r.vertices[x.vertex])||!Array.isArray(x.edges)||x.edges.length!==2||
    x.edges.some(z=>!ids(z,v,2)||!z.includes(x.vertex)||!preserved.has(z.find(j=>j!==x.vertex))))return null
  for(const z of x.edges){splitKeys.add(edgeKey(z));for(const j of z)selectedVerts.add(j)}
 }
 if(!ids(r.splits.map(x=>x.vertex),v,source.length)||splitKeys.size!==2*source.length||
    ![...splitKeys].every(k=>r.edges.some(e=>edgeKey(e)===k))||
    !keys(r.selectedDomains,['v','e','f'])||!ids(r.selectedDomains.v,v)||!ids(r.selectedDomains.e,e)||!eq(r.selectedDomains.f,[])||
    !eq(ordered(r.selectedDomains.v),ordered(selectedVerts))||
    !eq(ordered(r.selectedDomains.e),r.edges.flatMap((x,i)=>splitKeys.has(edgeKey(x))?[i]:[]))||!eq(r.selected,r.selectedDomains.e))return null
 return Object.fromEntries(fields.map(k=>[k,structuredClone(r[k])]))
}
export function createSubdivideWirePreviewProof(){
 let pending=null
 const invalidate=()=>{pending=null}
 function issue(c,object,sequence,data,native){
  invalidate()
  const ids=canonical(data?.ids)
  if(!ctx(c)||!objectName(object)||!seq(sequence)||!keys(data,['mode','ids','cuts','smoothness'])||
    data.mode!=='e'||data.cuts!==1||data.smoothness!==0||!ids)return null
  const expected=nativeResult(native,object,ids)
  if(!expected)return null
  const proof=randomBytes(32).toString('hex')
  pending={proof,entry:c.entry,revision:c.revision,object,sequence,ids,expected};return proof
 }
 function consume(c,object,data){
  const p=pending;invalidate()
  if(!p||!ctx(c)||!keys(data,['mode','ids','cuts','smoothness','confirm','sequence','proof'])||
   data.mode!=='e'||data.cuts!==1||data.smoothness!==0||data.confirm!==true||!token(data.proof)||data.proof!==p.proof||
   c.entry!==p.entry||c.revision!==p.revision||object!==p.object||data.sequence!==p.sequence||!eq(canonical(data.ids),p.ids))return null
  return {mode:'e',ids:[...p.ids],cuts:1,smoothness:0,confirm:true,expected:structuredClone(p.expected)}
 }
 function observeObject(object){if(pending&&objectName(object)&&pending.object!==object)invalidate()}
 function cancel(c,object,sequence,proof){
  if(!pending||!ctx(c)||pending.entry!==c.entry||pending.revision!==c.revision||object!==pending.object||sequence!==pending.sequence||proof!==pending.proof)return false
  invalidate();return true
 }
 return {invalidate,issue,consume,observeObject,cancel}
}
