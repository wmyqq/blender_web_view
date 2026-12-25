// Detached product host admission boundary. The module can verify local
// runtime/config/primary-process prerequisites but cannot assert actual
// source admission or sandbox/native product authority. Always default OFF
// until separate verified native admission and runtime integration card.
import {readTrustedLocalHostConfig,verifyIndependentRuntimes,localRuntimeIntegritySummary,bindActualPrimaryWorker,currentPrimaryBinding,trustedHostConfigView} from './local-runtime.mjs'
import {localQuarantineStatus} from './durable-quarantine.mjs'
const fail=()=>{throw Error('UI30_PRODUCT_HOST_ACTUAL_QUALIFICATION_REQUIRED')}
const NOT_READY=Object.freeze({runtime:'5.3.1',buildHash:null,sandboxActuallyVerified:false,nativeBrokerActuallyVerified:false,archiveQualificationActuallyVerified:false})
// Only this disabled factory is intended as the eventual safe bridge
// injection placeholder. No config/flag/readiness object can activate it,
// no exported function mints an enabled capability or source qualification.
// Actual archive admission and verified execution provider must be designed
// in a distinct, reviewed product lane. Existing index/router untouched.
export function createDetachedProductHost(){
 return Object.freeze({readiness:()=>NOT_READY,qualification:()=>null,capability:()=>null,
  pinArchive:async()=>fail(),inspectPin:async()=>fail(),startChild:()=>fail(),releasePin:async()=>false})
}
// Explicit trusted local host provisioning, not public/browser API. The
// return is a private closure: no filesystem paths, raw hashes of actual
// archives, tokens, inode numbers or native qualification are published.
export function prepareTrustedLocalHost(configDescriptor){
 const config=readTrustedLocalHostConfig(configDescriptor),runtime=verifyIndependentRuntimes(config),view=trustedHostConfigView(config)
 const disabled=createDetachedProductHost()
 let binding=null,workerRef=null,generationRef=null
 return Object.freeze({
  // Never use this as a new capability. Runtime integrity and actual main
  // executable identity are separate prerequisites, not native/sandbox or
  // archive ownership/resource proof.
  observeMain(worker,generation){
   try{binding=bindActualPrimaryWorker(config,runtime,worker,generation);workerRef=worker;generationRef=generation;return true}catch{binding=null;workerRef=null;generationRef=null;return false}
  },
  retireMain(){binding=null;workerRef=null;generationRef=null},
  localDiagnostics(worker=workerRef,generation=generationRef){
   let run=null;try{run=localRuntimeIntegritySummary(config,runtime)}catch{}
   const primaryCurrent=!!run&&binding!==null&&currentPrimaryBinding(config,runtime,binding,worker,generation)
   const q=localQuarantineStatus(config)
   return Object.freeze({schema:'UI30_LOCAL_HOST_PREREQUISITES_V1',lane:view.lane,childProtocol:view.profile.childProtocol,proposedPublicScopeSchema:view.profile.publicSchema,
    localRuntimeIntegrityVerified:run!==null,independentRuntimeInodesVerified:run!==null&&run.allRegularInodesIndependent,
    primaryWorkerIdentityVerified:primaryCurrent,durableQuarantineBlocked:q.blocked,
    nativeProductQualificationVerified:false,archiveSourceQualificationVerified:false,productEnabled:false})
  },
  broker:disabled
 })
}
