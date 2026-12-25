// Future adapter only: no server, worker or public route integration.
// Raw and shaped snapshots independently captured from the *same* actual
// native response. Opaque proof authorizes a single command, not an edit
// until the independent native/private transaction is also revalidated.
import {createOriginToVolumeProof,captureOriginToVolumeScope,sameOriginToVolumeScope,validOriginToVolumeScope} from './origin-to-volume-proof.mjs'
import {captureOriginToVolumePublicBefore,matchOriginToVolumeBeforePair,matchOriginToVolumeActualPair,validateOriginToVolumeCommit} from '../../../src/modules/core-25-origin-to-volume/origin-to-volume-contract.mjs'
export function createOriginToVolumeWorkflow({enabled=false,certifiedRuntimes=[],now=undefined}={}){
 const store=createOriginToVolumeProof({enabled,certifiedRuntimes,...(now===undefined?{}:{now})}),rawByPublic=new WeakMap();let active=null
 const freeze=o=>{if(o!==null&&typeof o==='object'){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o}
 function invalidate(){store.invalidate();active=null}
 function observeObject(object){store.observeObject(object);if(active&&object!==active.scope.object)active=null}
 function observeContext(scope){store.observeContext(scope);if(active&&(!validOriginToVolumeScope(scope)||!sameOriginToVolumeScope(scope,active.scope)))active=null}
 function issue(scope,request,native,rawState,publicState){
  invalidate();const raw=captureOriginToVolumePublicBefore(rawState,native,{rawWorker:true}),before=captureOriginToVolumePublicBefore(publicState,native)
  if(!raw||!before||before.revision!==scope?.revision||!matchOriginToVolumeBeforePair(raw,before))return null
  const issued=store.issue(scope,request,native,before);if(issued)rawByPublic.set(before,raw);return issued
 }
 function consume(scope,request){if(active){invalidate();return null}const observed=captureOriginToVolumeScope(scope),consumed=store.consume(scope,request);if(!observed||!consumed)return null;const raw=rawByPublic.get(consumed.publicBefore);rawByPublic.delete(consumed.publicBefore);if(!raw)return null;const result=freeze({worker:{command:consumed.command,expected:consumed.expected},rawBefore:raw,publicBefore:consumed.publicBefore});active=Object.freeze({scope:observed,result});return result}
 // Re-observe the genuine server scope immediately before journal. No
 // implicit success if the worker/session/focus/epoch was replaced during
 // native execution. Dispatch expiry is checked by the store, not elapsed
 // mutation time. Any verification attempt retires the consumed record.
 function verify(raw,publicResult,consumed,revision,currentScope){
  const a=active;active=null
  if(!a||a.result!==consumed||!validOriginToVolumeScope(currentScope)||!sameOriginToVolumeScope(a.scope,currentScope)||revision!==a.scope.revision)return false
  return matchOriginToVolumeActualPair(raw,publicResult)&&validateOriginToVolumeCommit(raw,consumed.worker.expected,undefined,consumed.rawBefore)&&validateOriginToVolumeCommit(publicResult,consumed.worker.expected,revision,consumed.publicBefore)
 }
 return Object.freeze({invalidate,issue,consume,cancel:store.cancel,observeObject,observeContext,verify})
}
