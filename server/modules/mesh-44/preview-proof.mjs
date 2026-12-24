// Separate one-shot proof namespace; never interchangeable with Collapse.
import {randomBytes} from 'node:crypto'
const keys=(o,values)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===values.length&&values.every(k=>Object.hasOwn(o,k))
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const ids=(a,n,len=null)=>Array.isArray(a)&&(len===null||a.length===len)&&new Set(a).size===a.length&&a.every(i=>Number.isSafeInteger(i)&&i>=0&&i<n)
const sorted=a=>[...a].sort((x,y)=>x-y)
const canonical=a=>ids(a,20,4)?sorted(a):null
const seq=n=>Number.isSafeInteger(n)&&n>0
const ctx=c=>c&&typeof c.entry==='string'&&c.entry.length>0&&Number.isSafeInteger(c.revision)&&c.revision>=0
const objectName=o=>typeof o==='string'&&o.length>0&&o.length<=256&&!o.includes('\0')
const token=p=>typeof p==='string'&&/^[0-9a-f]{64}$/.test(p)
function result(native,object,source){
 const fields=['kind','sourceIds','removedVertices','faceSplit','before','after','vertices','edges','faces','outerMap','selected','selectedDomains','volume']
 if(!native||native.object!==object||native.kind!=='DELETE_EDGE_LOOP'||!eq(native.sourceIds,source)||native.faceSplit!==true||
  !eq(native.before,[12,20,10])||!eq(native.after,[8,12,6])||!ids(native.removedVertices,12,4)||
  !Array.isArray(native.vertices)||native.vertices.length!==8||native.vertices.some(p=>!Array.isArray(p)||p.length!==3||p.some(v=>typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>10000))||
  !Array.isArray(native.edges)||native.edges.length!==12||native.edges.some(e=>!ids(e,8,2))||
  !Array.isArray(native.faces)||native.faces.length!==6||native.faces.some(f=>!ids(f,8,4))||
  !Array.isArray(native.outerMap)||native.outerMap.length!==8||native.outerMap.some(r=>!Array.isArray(r)||r.length!==2||!Number.isSafeInteger(r[0])||r[0]<0||r[0]>11||!Number.isSafeInteger(r[1])||r[1]<0||r[1]>7)||
  !ids(native.outerMap.map(r=>r[0]),12,8)||!ids(native.outerMap.map(r=>r[1]),8,8)||native.outerMap.some(r=>native.removedVertices.includes(r[0]))||
  !keys(native.selectedDomains,['v','e','f'])||!ids(native.selectedDomains.v,8)||!ids(native.selectedDomains.e,12)||!ids(native.selectedDomains.f,6)||
  !eq(native.selected,native.selectedDomains.e)||typeof native.volume!=='number'||!Number.isFinite(native.volume)||native.volume<=0)return null
 return Object.fromEntries(fields.map(k=>[k,structuredClone(native[k])]))
}
export function createDeleteLoopPreviewProof(){
 let pending=null
 const invalidate=()=>{pending=null}
 function issue(c,object,sequence,data,native){
  invalidate()
  const ids=canonical(data?.ids)
  if(!ctx(c)||!objectName(object)||!seq(sequence)||!keys(data,['mode','ids','faceSplit'])||data.mode!=='e'||data.faceSplit!==true||!ids)return null
  const expected=result(native,object,ids)
  if(!expected)return null
  const proof=randomBytes(32).toString('hex')
  pending={proof,entry:c.entry,revision:c.revision,object,sequence,ids,expected}
  return proof
 }
 function consume(c,object,data){
  const p=pending;invalidate()
  if(!p||!ctx(c)||!keys(data,['mode','ids','faceSplit','confirm','sequence','proof'])||data.mode!=='e'||data.faceSplit!==true||
   data.confirm!==true||!token(data.proof)||data.proof!==p.proof||c.entry!==p.entry||c.revision!==p.revision||
   object!==p.object||data.sequence!==p.sequence||!eq(canonical(data.ids),p.ids))return null
  return {mode:'e',ids:[...p.ids],faceSplit:true,confirm:true,expected:structuredClone(p.expected)}
 }
 function observeObject(object){if(pending&&objectName(object)&&pending.object!==object)invalidate()}
 function cancel(c,object,sequence,proof){
  if(!pending||!ctx(c)||pending.entry!==c.entry||pending.revision!==c.revision||object!==pending.object||sequence!==pending.sequence||proof!==pending.proof)return false
  invalidate();return true
 }
 return {invalidate,issue,consume,observeObject,cancel}
}
