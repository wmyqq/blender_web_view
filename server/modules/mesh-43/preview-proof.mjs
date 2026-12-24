// Single bounded server-known proof for a real native read-only preview.
// Never persist a token in the archive. New preview, edits, archive revision,
// object/timeline context changes and explicit matching cancellation retire it.
import {randomBytes} from 'node:crypto'
const tokenRE=/^[0-9a-f]{64}$/
const keys=(obj,wanted)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&
 Object.keys(obj).length===wanted.length&&wanted.every(k=>Object.hasOwn(obj,k))
const ids=a=>Array.isArray(a)&&a.length>=2&&a.length<=64&&new Set(a).size===a.length&&
 a.every(i=>Number.isSafeInteger(i)&&i>=0&&i<64)?[...a].sort((x,y)=>x-y):null
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const context=(x)=>x&&typeof x.entry==='string'&&x.entry.length>0&&Number.isSafeInteger(x.revision)&&x.revision>=0
const validObject=x=>typeof x==='string'&&x.length>0&&x.length<=256&&!x.includes('\0')
const seq=n=>Number.isSafeInteger(n)&&n>0
const co=x=>Array.isArray(x)&&x.length===3&&x.every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=10000.1)
function projectedRows(rows,source){
 if(!Array.isArray(rows)||!rows.length||rows.length>16)return null
 const out=[]
 for(const r of rows){
  if(!r||!ids(r.source)||!eq(ids(r.source),r.source)||!co(r.co))return null
  out.push({source:[...r.source],co:[...r.co]})
 }
 return eq(ids(out.flatMap(r=>r.source)),source)&&out.reduce((n,r)=>n+r.source.length,0)===source.length&&
   eq(out.map(r=>r.source[0]),out.map(r=>r.source[0]).sort((a,b)=>a-b))?out:null
}
export function createCollapsePreviewProof(){
 let pending=null
 const invalidate=()=>{pending=null}
 function issue(current,object,sequence,data,native){
  invalidate()
  const canonical=ids(data?.ids)
  if(!context(current)||!validObject(object)||!seq(sequence)||!keys(data,['mode','ids'])||data.mode!=='v'||!canonical||
   !native||native.object!==object||native.kind!=='COLLAPSE'||!eq(native.sourceIds,canonical))return null
  const rows=projectedRows(native.components,canonical)
  if(!rows)return null
  const proof=randomBytes(32).toString('hex')
  pending={proof,entry:current.entry,revision:current.revision,object,sequence,mode:'v',ids:canonical,rows}
  return proof
 }
 function consume(current,object,data){
  const p=pending;invalidate()
  if(!p||!context(current)||!keys(data,['mode','ids','confirm','preview','sequence','proof'])||data.confirm!==true||
   !tokenRE.test(data.proof)||data.proof!==p.proof||current.entry!==p.entry||current.revision!==p.revision||
   object!==p.object||data.sequence!==p.sequence||data.mode!==p.mode||!eq(ids(data.ids),p.ids)||!eq(data.preview,p.rows))return null
  return {mode:p.mode,ids:[...p.ids],confirm:true,preview:structuredClone(p.rows)}
 }
 function observeObject(object){if(pending&&validObject(object)&&pending.object!==object)invalidate()}
 function cancel(current,object,sequence,proof){
  if(!pending||!context(current)||pending.entry!==current.entry||pending.revision!==current.revision||
   object!==pending.object||sequence!==pending.sequence||proof!==pending.proof)return false
  invalidate();return true
 }
 return {invalidate,issue,consume,observeObject,cancel}
}
