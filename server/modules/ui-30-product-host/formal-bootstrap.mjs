// Formal server bootstrap, local-only prerequisites; never enables native
// object selection. No HTTP data, source path, raw log or capability output.
import path from 'node:path'
import {featureEnabled} from '../ui-30-object-select/selection-contract.mjs'
import {readTrustedLocalHostConfig,trustedHostConfigView} from './local-runtime.mjs'
import {prepareTrustedLocalHost,createDetachedProductHost} from './host-attestation.mjs'
const CFG='--ui30-host-config',DIGEST='--ui30-host-config-sha256'
const emptyOptions=Object.freeze({})
const hex64=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const abs=x=>typeof x==='string'&&x.length<=4096&&path.isAbsolute(x)&&path.normalize(x)===x
// Explicit operator CLI only. No env path/digest or client-provided config.
// Both args must occur exactly once, not as options after "--". Invalid
// operator input never changes ordinary app startup or logs its contents.
export function parseLocalOperatorConfigArgs(argv){
 if(!Array.isArray(argv)||argv.some(x=>typeof x!=='string'))return null
 const a=[],b=[],end=argv.indexOf('--')
 for(let i=0;i<argv.length;i++){
  if(argv[i]===CFG)a.push(i)
  if(argv[i]===DIGEST)b.push(i)
 }
 if(a.length!==1||b.length!==1||end>=0&&(a[0]>=end||b[0]>=end))return null
 const configPath=argv[a[0]+1],expectedConfigSha256=argv[b[0]+1]
 if(!abs(configPath)||!hex64(expectedConfigSha256))return null
 return Object.freeze({configPath,expectedConfigSha256})
}
function prerequisites(d,view){
 return !!d&&d.schema==='UI30_LOCAL_HOST_PREREQUISITES_V1'&&d.lane===view.lane&&d.childProtocol===view.profile.childProtocol&&d.proposedPublicScopeSchema===view.profile.publicSchema&&d.localRuntimeIntegrityVerified===true&&d.independentRuntimeInodesVerified===true&&d.durableQuarantineBlocked===false&&d.nativeProductQualificationVerified===false&&d.archiveSourceQualificationVerified===false&&d.productEnabled===false
}
const DEPENDENCIES=Object.freeze({read:readTrustedLocalHostConfig,view:trustedHostConfigView,prepare:prepareTrustedLocalHost})
// The optional dependency argument is a private pure-test seam; it cannot
// install an enabled broker. The only non-null returned bridge broker is
// the module's own detached disabled factory, NEVER prepared.broker.
export function createFormalUI30Bootstrap({argv=[],env={},archiveRoot,binary,hasImportSource=false},deps=DEPENDENCIES){
 let local=null,view=null,current=null,closed=false,phase='FEATURE_DISABLED',options=emptyOptions
 if(featureEnabled(env)){
  phase='CONFIG_UNAVAILABLE'
  const desc=parseLocalOperatorConfigArgs(argv)
  if(desc){
   try{
    // Compare trusted config with actual existing main service location,
    // not a client-supplied path and not a known fixture test authority.
    // Import path is not admitted in this precursor; no archive proof here.
    if(hasImportSource!==false||!abs(archiveRoot)||!abs(binary))phase='SERVICE_SCOPE_UNQUALIFIED'
    else{
     const x=deps.view(deps.read(desc))
     if(x.archiveRoot!==archiveRoot||path.join(x.primaryRuntimeRoot,'blender')!==binary)phase='SERVICE_SCOPE_UNQUALIFIED'
     else{
      const prepared=deps.prepare(desc)
      if(!prepared||typeof prepared.localDiagnostics!=='function'||typeof prepared.observeMain!=='function'||typeof prepared.retireMain!=='function'||!prerequisites(prepared.localDiagnostics(),x))phase='LOCAL_PREREQUISITES_UNQUALIFIED'
      else{
       local=prepared;view=x;phase='LOCAL_PREREQUISITES_ONLY'
       options=Object.freeze({broker:createDetachedProductHost()})
      }
     }
    }
   }catch{phase='CONFIG_UNAVAILABLE'} // never print path/errno/error message
  }
 }
 function observePrimary(worker){
  if(!local||closed)return false
  try{
   if(current!==null&&current!==worker)local.retireMain()
   current=worker
   const observed=local.observeMain(worker,worker)
   const d=local.localDiagnostics(worker,worker)
   const ok=observed===true&&prerequisites(d,view)&&d.primaryWorkerIdentityVerified===true
   phase=ok?'PRIMARY_BOUND_ONLY':'PRIMARY_UNQUALIFIED'
   if(!ok)local.retireMain()
   return ok
  }catch{
   phase='PRIMARY_UNQUALIFIED'
   try{local.retireMain()}catch{}
   return false
  }
 }
 function retirePrimary(worker){
  if(!local||current!==worker)return
  current=null
  try{local.retireMain()}catch{}
  if(!closed)phase='LOCAL_PREREQUISITES_ONLY'
 }
 function close(){
  if(closed)return
  closed=true;current=null
  if(local)try{local.retireMain()}catch{}
  phase='CLOSED'
 }
 return Object.freeze({
  // Existing index supplies real broker:null first; this narrow option
  // overrides only with the module-owned disabled broker for valid local
  // prerequisites. No route receives config or private diagnostic state.
  bridgeOptions:()=>closed?emptyOptions:options,
  observePrimary,retirePrimary,close,
  privateStatus:()=>Object.freeze({phase,productEnabled:false,nativeQualificationVerified:false,archiveQualificationVerified:false})
 })
}
