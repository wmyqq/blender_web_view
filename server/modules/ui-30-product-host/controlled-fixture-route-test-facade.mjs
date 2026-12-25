// Source-only combined TEST adapter. Not imported by index.mjs/App or any
// normal public route. No dependency injection, caller-defined verifier,
// fake startup result, historical receipt, browser value or env activation.
import {claimControlledFixtureAdmission} from './controlled-known-fixture-startup.mjs'
import {createControlledRequestKernel,controlledRequestDisabledBroker} from './controlled-request-fence.mjs'
export const CONTROLLED_ROUTE_TEST_SCOPE='FIXED_OFFICIAL53_FORMAL_ROUTE_QUALIFICATION_ONLY'
const disabled=controlledRequestDisabledBroker().readiness()
const ready=Object.freeze({runtime:'5.3.1',buildHash:'6dba84d904e6',sandboxActuallyVerified:true,nativeBrokerActuallyVerified:true,archiveQualificationActuallyVerified:true})
const refuse=()=>{throw Error('CONTROLLED_TEST_OPERATION_UNAVAILABLE')}
// Only an actual one-use startup handle minted after a freshly validated
// native triplet can reach the positive test readiness paths. No exported
// constructor takes a synthetic view or any externally supplied readiness.
// This returned object deliberately is NOT the normal broker ABI: public
// scope and private ticket reentry have distinct methods. Do not pass it
// directly to createUI30MainBridge, which has not yet been test-wired.
export function createControlledFixtureRouteTestFacade(handle,qualificationScope){
 if(arguments.length!==2||qualificationScope!==CONTROLLED_ROUTE_TEST_SCOPE)return null
 const v=claimControlledFixtureAdmission(handle);if(!v)return null
 let k
 try{k=createControlledRequestKernel({admitted:Object.freeze({source:v.source,qualification:v.qualification,archivePath:v.archivePath,transport:v.transport}),readLiveSource:v.readLiveSource,lifetimeSignal:v.lifetimeSignal,retireAdmission:v.retire})}
 catch{try{v.retire()}catch{}return null}
 let currentTicket=null
 const own=t=>currentTicket!==null&&currentTicket===t
 const requireOwn=t=>{if(!own(t))refuse()}
 function reserve(raw,principal){
  if(currentTicket!==null)return null
  const t=k.reserve(raw,principal);if(t)currentTicket=t;return t
 }
 function finish(ticket){
  if(!own(ticket))return false
  const ok=k.finish(ticket)
  // Unknown lease retained by the kernel; do not reset owner and recreate
  // a launcher. Clean consumed or refused-attempt admission is terminal.
  if(!k.privateStatus().ownLease)currentTicket=null
  return ok
 }
 return Object.freeze({
  // These may only be translated by the future isolated fixed test route
  // seam. Normal product readiness is not exported/installed here.
  publicScopeReadiness:()=>currentTicket===null&&k.allowPublicScope()?ready:disabled,
  operationReadiness:ticket=>own(ticket)&&k.available()?ready:disabled,
  publicScopeQualification:d=>currentTicket===null&&k.allowPublicScope()?k.qualificationFor(d):null,
  operationQualification:(ticket,d)=>own(ticket)?k.qualificationFor(d,ticket):null,
  reserve,finish,
  pinArchive:(ticket,d,signal)=>{requireOwn(ticket);return k.pinArchive(d,signal)},
  inspectPin:(ticket,lease,signal)=>{requireOwn(ticket);return k.inspectPin(lease,signal)},
  startChild:(ticket,spec)=>{requireOwn(ticket);return k.startChild(spec)},
  releasePin:(ticket,lease)=>{requireOwn(ticket);return k.releasePin(lease)},
  retire:()=>k.retire(),
  privateStatus:()=>k.privateStatus()
 })
}
