// Raw Worker and public state each have their own locally issued immutable
// before witness. The authenticated proof store owns the public authority;
// no before snapshot or plan comes from an HTTP confirm request.
import {createOriginToSurfaceProof} from './origin-to-surface-proof.mjs'
import {captureOriginToSurfacePublicBefore,matchOriginToSurfaceBeforePair,validateOriginToSurfaceCommit} from '../../../src/modules/core-24-origin-to-surface/origin-to-surface-contract.mjs'
// Pinned server shape(payload) is a shallow spread adding journal/capability
// fields only. The stable semantic display pair must be identical locally;
// those actual top-level overlays do not enter the native display projection.
// No arbitrary network/JSON signed-zero equality or extra-field certificate.
export function createOriginToSurfaceWorkflow({enabled=false}={}){
 const store=createOriginToSurfaceProof({enabled}),rawByPublic=new WeakMap(),consumedHere=new WeakSet()
 const freeze=o=>{if(o!==null&&typeof o==='object'){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o}
 function issue(scope,request,native,rawState,publicState){
  store.invalidate()
  const raw=captureOriginToSurfacePublicBefore(rawState,native,{rawWorker:true})
  const before=captureOriginToSurfacePublicBefore(publicState,native)
  if(!raw||!before||before.revision!==scope?.revision||!matchOriginToSurfaceBeforePair(raw,before))return null
  const issued=store.issue(scope,request,native,before)
  if(issued)rawByPublic.set(before,raw)
  return issued
 }
 function consume(scope,request){
  const consumed=store.consume(scope,request)
  if(!consumed)return null
  const raw=rawByPublic.get(consumed.publicBefore)
  rawByPublic.delete(consumed.publicBefore)
  if(!raw)return null
  const result=freeze({worker:{command:consumed.command,expected:consumed.expected},rawBefore:raw,publicBefore:consumed.publicBefore})
  consumedHere.add(result);return result
 }
 function verify(raw,publicResult,consumed,revision){
  return consumedHere.has(consumed)&&validateOriginToSurfaceCommit(raw,consumed.worker.expected,undefined,consumed.rawBefore)&&
   validateOriginToSurfaceCommit(publicResult,consumed.worker.expected,revision,consumed.publicBefore)
 }
 return Object.freeze({invalidate:store.invalidate,issue,consume,cancel:store.cancel,observeObject:store.observeObject,
  observeContext:store.observeContext,verify})
}
