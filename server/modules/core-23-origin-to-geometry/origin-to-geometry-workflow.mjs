// Raw Worker and public state each have their own locally issued immutable
// before witness. The authenticated proof store owns the public authority;
// no before snapshot or plan comes from an HTTP confirm request.
import {createOriginToGeometryProof} from './origin-to-geometry-proof.mjs'
import {captureOriginToGeometryPublicBefore,validateOriginToGeometryCommit} from '../../../src/modules/core-23-origin-to-geometry/origin-to-geometry-contract.mjs'
export function createOriginToGeometryWorkflow({enabled=false}={}){
 const store=createOriginToGeometryProof({enabled}),rawByPublic=new WeakMap()
 function issue(scope,request,native,rawState,publicState){
  store.invalidate()
  const raw=captureOriginToGeometryPublicBefore(rawState,native,{rawWorker:true})
  const before=captureOriginToGeometryPublicBefore(publicState,native)
  if(!raw||!before||before.revision!==scope?.revision)return null
  const issued=store.issue(scope,request,native,before)
  if(issued)rawByPublic.set(before,raw)
  return issued
 }
 function consume(scope,request){
  const consumed=store.consume(scope,request)
  if(!consumed)return null
  const raw=rawByPublic.get(consumed.publicBefore)
  rawByPublic.delete(consumed.publicBefore)
  return raw?{worker:{command:consumed.command,expected:consumed.expected},rawBefore:raw,publicBefore:consumed.publicBefore}:null
 }
 function verify(raw,publicResult,consumed,revision){
  return !!consumed&&validateOriginToGeometryCommit(raw,consumed.worker.expected,undefined,consumed.rawBefore)&&
   validateOriginToGeometryCommit(publicResult,consumed.worker.expected,revision,consumed.publicBefore)
 }
 return Object.freeze({invalidate:store.invalidate,issue,consume,cancel:store.cancel,observeObject:store.observeObject,
  observeContext:store.observeContext,verify})
}
