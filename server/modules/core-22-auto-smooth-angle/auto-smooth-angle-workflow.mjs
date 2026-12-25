// Server-owned proof + immutable public snapshot. This module is independent of
// HTTP, Blender and browser state. The serialized handler supplies verified
// workspace/revision/worker/focus identity and retires peers.
import {createAutoSmoothAngleProof} from './auto-smooth-angle-proof.mjs'
import {captureAutoSmoothAnglePublicBefore,validateAutoSmoothAngleCommit} from '../../../src/modules/core-22-auto-smooth-angle/auto-smooth-angle-contract.mjs'
export function createAutoSmoothAngleWorkflow({enabled=false}={}){
 const store=createAutoSmoothAngleProof({enabled})
 let captured=null
 function invalidate(){captured=null;store.invalidate()}
 function issue(c,raw,native,state){
  invalidate()
  const before=captureAutoSmoothAnglePublicBefore(state,native)
  if(!before||before.revision!==c?.revision)return null
  const issued=store.issue(c,raw,native)
  if(issued)captured=before
  return issued
 }
 function consume(c,raw){
  const before=captured;captured=null
  const worker=store.consume(c,raw)
  return worker&&before?{worker,before}:null
 }
 function cancel(c,raw){
  const cancelled=store.cancel(c,raw)
  if(cancelled)captured=null
  return cancelled
 }
 function verify(raw,publicResult,consumed,revision){
  return !!consumed&&validateAutoSmoothAngleCommit(raw,consumed.worker.expected)&&
   validateAutoSmoothAngleCommit(publicResult,consumed.worker.expected,revision,consumed.before)
 }
 return Object.freeze({invalidate,issue,consume,cancel,verify})
}
