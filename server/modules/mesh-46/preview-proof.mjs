import {randomBytes} from 'node:crypto'
const keys=(o,k)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x))
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const ids=(a,n,length=null)=>Array.isArray(a)&&(length===null||a.length===length)&&new Set(a).size===a.length&&a.every(i=>Number.isSafeInteger(i)&&i>=0&&i<n)
const seq=n=>Number.isSafeInteger(n)&&n>0
const ctx=c=>c&&typeof c.entry==='string'&&c.entry.length>0&&Number.isSafeInteger(c.revision)&&c.revision>=0
const objectName=o=>typeof o==='string'&&o.length>0&&o.length<=256&&!o.includes('\0')
const token=p=>typeof p==='string'&&/^[0-9a-f]{64}$/.test(p)
const point=p=>Array.isArray(p)&&p.length===3&&p.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=10000)
const edgeKey=e=>[...e].sort((a,b)=>a-b).join(':')
const input=d=>d&&d.mode==='v'&&ids(d.ids,64,1)&&['X','Y','Z'].includes(d.axis)&&
 typeof d.distance==='number'&&Number.isFinite(d.distance)&&Math.abs(d.distance)>=1e-5&&Math.abs(d.distance)<=1000
function nativeResult(r,object,d){
 const fields=['kind','sourceIds','axis','distance','before','after','vertices','edges','outerMap','newVertex','newCo','newEdge','selected','selectedDomains']
 if(!r||r.object!==object||r.kind!=='EXTRUDE_VERTEX'||!eq(r.sourceIds,d.ids)||r.axis!==d.axis||r.distance!==d.distance||
  !Array.isArray(r.before)||r.before.length!==3||!Number.isSafeInteger(r.before[0])||r.before[0]<1||r.before[0]>64||
  !Number.isSafeInteger(r.before[1])||r.before[1]<0||r.before[1]>=r.before[0]||r.before[2]!==0||
  d.ids[0]>=r.before[0]||!eq(r.after,[r.before[0]+1,r.before[1]+1,0]))return null
 const [v,e]=r.after
 if(!Array.isArray(r.vertices)||r.vertices.length!==v||!r.vertices.every(point)||new Set(r.vertices.map(p=>JSON.stringify(p))).size!==v||
  !Array.isArray(r.edges)||r.edges.length!==e||r.edges.some(x=>!ids(x,v,2))||new Set(r.edges.map(edgeKey)).size!==e||
  !Array.isArray(r.outerMap)||r.outerMap.length!==r.before[0]||r.outerMap.some((x,i)=>!Array.isArray(x)||x.length!==2||x[0]!==i)||
  !ids(r.outerMap.map(x=>x[1]),v,r.before[0])||!ids([r.newVertex],v,1)||r.outerMap.some(x=>x[1]===r.newVertex)||
  !point(r.newCo)||!eq(r.newCo,r.vertices[r.newVertex])||!ids(r.newEdge,v,2)||
  edgeKey(r.newEdge)!==edgeKey([r.outerMap[d.ids[0]][1],r.newVertex])||
  !r.edges.some(x=>edgeKey(x)===edgeKey(r.newEdge))||r.edges.filter(x=>x.includes(r.newVertex)).length!==1||
  !keys(r.selectedDomains,['v','e','f'])||!eq(r.selectedDomains.v,[r.newVertex])||!eq(r.selectedDomains.e,[])||!eq(r.selectedDomains.f,[])||
  !eq(r.selected,r.selectedDomains.v))return null
 return Object.fromEntries(fields.map(k=>[k,structuredClone(r[k])]))
}
export function createExtrudeVertexPreviewProof(){
 let pending=null
 const invalidate=()=>{pending=null}
 function issue(c,object,sequence,data,native){
  invalidate()
  if(!ctx(c)||!objectName(object)||!seq(sequence)||!keys(data,['mode','ids','axis','distance'])||!input(data))return null
  const expected=nativeResult(native,object,data)
  if(!expected)return null
  const proof=randomBytes(32).toString('hex')
  pending={proof,entry:c.entry,revision:c.revision,object,sequence,ids:[...data.ids],axis:data.axis,distance:data.distance,expected}
  return proof
 }
 function consume(c,object,data){
  const p=pending;invalidate()
  if(!p||!ctx(c)||!keys(data,['mode','ids','axis','distance','confirm','sequence','proof'])||!input(data)||
   data.confirm!==true||!token(data.proof)||data.proof!==p.proof||c.entry!==p.entry||c.revision!==p.revision||
   object!==p.object||data.sequence!==p.sequence||!eq(data.ids,p.ids)||data.axis!==p.axis||data.distance!==p.distance)return null
  return {mode:'v',ids:[...p.ids],axis:p.axis,distance:p.distance,confirm:true,expected:structuredClone(p.expected)}
 }
 function observeObject(object){if(pending&&objectName(object)&&pending.object!==object)invalidate()}
 function cancel(c,object,sequence,proof){
  if(!pending||!ctx(c)||pending.entry!==c.entry||pending.revision!==c.revision||object!==pending.object||sequence!==pending.sequence||proof!==pending.proof)return false
  invalidate();return true
 }
 return {invalidate,issue,consume,observeObject,cancel}
}
