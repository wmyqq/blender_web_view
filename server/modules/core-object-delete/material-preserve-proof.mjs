// One bounded, unpredictable pending native consent proof. No client-supplied
// material fingerprint or orphan policy is accepted. Not persisted in history.
import {randomBytes} from 'node:crypto'
export const materialPreservePolicy='PRESERVE_FAKE_USER'
const hex=/^[0-9a-f]{64}$/
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(n=>Object.hasOwn(x,n))
export const validPreserveName=n=>typeof n==='string'&&Buffer.byteLength(n,'utf8')>0&&Buffer.byteLength(n,'utf8')<=63&&
 [...n].every(c=>{const p=c.codePointAt(0);return p>=32&&p!==127&&(p<0xd800||p>0xdfff)})
const seq=n=>Number.isSafeInteger(n)&&n>0
const ctx=c=>c&&typeof c.entry==='string'&&c.entry.length>0&&Number.isSafeInteger(c.revision)&&c.revision>=0
const singleton=(d,n)=>exact(d,['mode','selected'])&&d.mode==='OBJECT'&&Array.isArray(d.selected)&&d.selected.length===1&&d.selected[0]===n
const material=m=>exact(m,['name','users','fakeUser','realUsers','disposition'])&&validPreserveName(m.name)&&
 m.users===1&&m.fakeUser===false&&m.realUsers===1&&m.disposition===materialPreservePolicy
const signature=v=>typeof v==='string'&&hex.test(v)
export function createMaterialPreserveProof(){
 let pending=null
 const invalidate=()=>{pending=null}
 const matching=(p,c,n,s,t)=>p&&ctx(c)&&p.entry===c.entry&&p.revision===c.revision&&
  p.object===n&&p.sequence===s&&signature(t)&&p.proof===t
 function issue(c,n,s,d,native){
  invalidate()
  if(!ctx(c)||!validPreserveName(n)||!seq(s)||!singleton(d,n)||!native||native.object!==n||
     !validPreserveName(native.data)||!validPreserveName(native.collection)||!material(native.material)||
     !signature(native.scopeSignature))return null
  const proof=randomBytes(32).toString('hex')
  pending={proof,entry:c.entry,revision:c.revision,object:n,sequence:s,
    material:native.material.name,scopeSignature:native.scopeSignature}
  return proof
 }
 function consume(c,n,d){
  const p=pending;invalidate()
  if(!exact(d,['mode','selected','confirm','material','materialDisposition','sequence','proof'])||
     !matching(p,c,n,d.sequence,d.proof)||d.mode!=='OBJECT'||d.confirm!==true||
     !Array.isArray(d.selected)||d.selected.length!==1||d.selected[0]!==n||
     d.material!==p.material||d.materialDisposition!==materialPreservePolicy)return null
  return {mode:'OBJECT',selected:[n],confirm:true,material:p.material,
    materialDisposition:materialPreservePolicy,scopeSignature:p.scopeSignature}
 }
 function cancel(c,n,s,t){if(!matching(pending,c,n,s,t))return false;invalidate();return true}
 function observeObject(n){if(pending&&n!==null&&n!==undefined&&n!==pending.object)invalidate()}
 return {issue,consume,cancel,invalidate,observeObject}
}
