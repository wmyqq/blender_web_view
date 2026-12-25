// Connected default-OFF route bridge. A null/nonqualified broker means OFF even
// under the opt-in. No OS policy implemented here; no false readiness flags.
import {randomBytes} from 'node:crypto'
import {captureJSON,capturePublication,captureScope,featureEnabled,hex32,parseRequest,REQUEST_SCHEMA} from './selection-contract.mjs'
import {createColdObjectSelectWorkflow} from './cold-selection-workflow.mjs'
export const UI30_ROUTES=Object.freeze(['/api/object-select-native-scope','/api/object-select-native','/api/cancel-object-select-native'])
const PEERS=Object.freeze({preview_collapse:'collapse',preview_delete_edge_loop:'deleteLoop',preview_subdivide_wire:'subdivideWire',preview_extrude_vertex:'extrudeVertex',preflight_preserve_material_delete:'materialPreserve',preflight_objects_to_cursor_keep_offset:'keepOffset',preflight_objects_to_cursor_individual:'individualSnap',preflight_objects_to_active:'activeSnap',preflight_geometry_to_origin:'geometryOrigin',preflight_object_auto_smooth:'autoSmooth',preflight_object_auto_smooth_angle:'autoSmoothAngle',preflight_origin_to_geometry:'originToGeometry',preflight_origin_to_surface:'originToSurface',preflight_origin_to_volume:'originToVolume'})
const PASSIVE=new Set(['read','read_uv','read_material_library','read_material_library_bind','read_material_slot_faces'])
const opaque=()=>randomBytes(16).toString('hex'),err=(status,code)=>({status,body:{ok:false,code}}),ok=body=>({status:200,body})
const exact=(x,n)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===n.length&&n.every(k=>Object.hasOwn(x,k))
// broker is deliberately unavailable in the proposed index patch. Future
// deployment must provide verified OS sandbox+actual native startup+trusted
// archive admission, NOT a flag/env string or browser-controlled certificate.
function qualifiedBroker(b){
 if(!b||!['readiness','qualification','pinArchive','inspectPin','startChild','releasePin'].every(k=>typeof b[k]==='function'))return false
 const x=b.readiness();return exact(x,['runtime','buildHash','sandboxActuallyVerified','nativeBrokerActuallyVerified','archiveQualificationActuallyVerified'])&&x.runtime==='5.3.1'&&x.buildHash==='6dba84d904e6'&&x.sandboxActuallyVerified===true&&x.nativeBrokerActuallyVerified===true&&x.archiveQualificationActuallyVerified===true
}
export function createUI30MainBridge({env,token,enqueue,readCurrent,archivePath,broker=null,idFactory=opaque,workflowSettings={}}){
 const account=idFactory(),workspace=idFactory(),generations=new WeakMap(),peerPending=new Set();let session=null,writeEpoch=0,focus=undefined,closing=false,epochExhausted=false
 const gate=()=>{try{return featureEnabled(env)&&hex32(account)&&hex32(workspace)&&account!==workspace&&!closing&&!epochExhausted&&qualifiedBroker(broker)}catch{return false}}
 const generation=w=>{if(!w||typeof w!=='object')return null;if(!generations.has(w)){const id=idFactory();if(!hex32(id))return null;generations.set(w,id)}return generations.get(w)}
 // No call to any existing proof object's invalidate/cancel/issue/consume
 // from this bridge. Track probable peer occupancy only from exact already
 // executed main paths, never infer "none" from absence of response.
 function conflict(){if(writeEpoch===Number.MAX_SAFE_INTEGER-1)epochExhausted=true;else writeEpoch++;flow.invalidate()}
 function beforeMainRPC(op){if(PASSIVE.has(op))return;conflict();if(Object.hasOwn(PEERS,op))peerPending.add(PEERS[op])}
 function mainWriteIntent(){conflict()}
 function mainRetired(){conflict()}
 function published(){// Existing journal has already retired all fourteen.
  peerPending.clear();conflict()
 }
 function peerCancelled(name,value){if(value===true&&Object.values(PEERS).includes(name))peerPending.delete(name);return value}
 function observeFocus(name){if(focus!==name){focus=name;conflict()}}
 function close(){closing=true;flow.close()}
 function authorized(input){return !!input&&typeof token==='string'&&input.token===token&&typeof input.host==='string'&&/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(input.host)&&input.origin==='http://'+input.host&&input.method==='POST'}
 function principal(input){if(!authorized(input)||!session||input.session!==session)return null;return{account,workspace,session}}
 function scope(){
  // The real index passes exact cached raw snapshot reference from the primary
  // worker. It is never replaced or recomputed by a selection route.
  if(!gate()||!session)return null
  const c=readCurrent();if(!c||c.healthy!==true||typeof c.importing!=='boolean'||!c.mainWorker||!c.info||!c.publication)return null
  const revision=c.info.revision,entry=c.info.entries?.[c.info.cursor],mainGeneration=generation(c.mainWorker)
  if(!Number.isSafeInteger(revision)||!entry||!mainGeneration)return null
  const descriptor=Object.freeze({account,workspace,session,revision,entry,mainGeneration,mainWorker:c.mainWorker,writeEpoch,publication:c.publication})
  // Trusted broker qualification must be a genuine immutable reference
  // recorded from actual archive admission before native select launch.
  // No deriving layer/external-resource proof from arbitrary JSON/cache.
  const sourceQualification=broker.qualification(descriptor)
  return{...descriptor,sourceQualification,healthy:c.healthy,importing:c.importing,peerPending:peerPending.size!==0,closing}
 }
 const flow=createColdObjectSelectWorkflow({env,host:{authenticate:principal,serial:enqueue,scope,
   pin:(s,signal)=>{
    // Only the existing server-owned versionFile(entry) determines source.
    // Secure broker must pin fd/inode, verify digest, create private copy etc.
    if(!gate())throw Error('broker unavailable')
    return broker.pinArchive(Object.freeze({path:archivePath(s.entry),entry:s.entry,revision:s.revision,sourceSha256:s.qualification.sourceSha256,mainGeneration:s.mainGeneration,writeEpoch:s.writeEpoch}),signal)
   },inspectPin:(lease,signal)=>broker.inspectPin(lease,signal),startChild:spec=>broker.startChild(spec),releasePin:lease=>broker.releasePin(lease)},timeoutMs:workflowSettings.timeoutMs,cleanupMs:workflowSettings.cleanupMs,operationTimeoutMs:workflowSettings.operationTimeoutMs})
 async function scopeRoute(input,data){
  if(!exact(data,['schema','session'])||data.schema!=='UI30_SELECT_SCOPE_REQUEST_V1'||data.session!==null&&!hex32(data.session))return err(400,'INVALID_REQUEST')
  return enqueue(async()=>{
   if(!gate())return err(503,'UI30_NATIVE_QUALIFICATION_REQUIRED')
   // Single active owner for first product lane. No takeover from another
   // tab/session on shared service token. Session rotation is later work.
   if(session!==null&&(data.session!==session||input.session!==session))return err(409,'UI30_OWNER_BUSY')
   const newOwner=session===null
   if(newOwner){if(data.session!==null||input.session!==undefined&&input.session!==null)return err(403,'UNAUTHORIZED');session=idFactory();if(!hex32(session)||session===account||session===workspace){epochExhausted=true;return err(503,'UI30_OWNER_UNAVAILABLE')}}
   const unavailable=()=>{if(newOwner)session=null;return err(503,'UI30_NATIVE_QUALIFICATION_REQUIRED')}
   let s,q,p;try{s=scope();q=s?.sourceQualification;p=q&&capturePublication(s.publication,q.layer)}catch{return unavailable()}
   if(!p)return unavailable()
   // Validate same qualification+publication as actual requests without
   // dispatching an operation. The internal request only checks owner scope.
   const check=parseRequest({schema:REQUEST_SCHEMA,revision:s.revision,entry:s.entry,mainGeneration:s.mainGeneration,session,sequence:1,documentEpoch:0,selectionEpoch:0,renderEpoch:0,focusEpoch:0,action:'SELECT',selected:[],active:null,view:{workspace:'layout',mode:'OBJECT',rendered:p.domain,selectable:p.domain,local:false,sceneCamera:false,preview:false,tool:'select'}})
   if(!check||!captureScope(s,check,{account,workspace,session}))return unavailable()
   return ok({schema:'UI30_SELECT_SCOPE_V1',enabled:true,runtime:[5,3,1],buildHash:'6dba84d904e6',revision:s.revision,entry:s.entry,mainGeneration:s.mainGeneration,session,scene:p.scene,layer:q.layer,workspace:'Layout',domain:p.domain})
  })
 }
 async function route(input,raw){
  if(!UI30_ROUTES.includes(input?.path))return null
  if(!authorized(input))return err(403,'UNAUTHORIZED')
  if(!gate()||!flow.status().enabled)return err(503,'UI30_NATIVE_QUALIFICATION_REQUIRED')
  const data=captureJSON(raw,{nodes:512,bytes:16384});if(!data)return err(400,'INVALID_REQUEST')
  if(input.path===UI30_ROUTES[0])return scopeRoute(input,data)
  if(!principal(input))return err(403,'UNAUTHORIZED')
  if(input.path===UI30_ROUTES[2]){
   if(!exact(data,['schema','session','sequence'])||data.schema!=='UI30_SELECT_CANCEL_V1'||data.session!==session||!Number.isSafeInteger(data.sequence)||data.sequence<1)return err(400,'INVALID_REQUEST')
   return ok({schema:'UI30_SELECT_CANCELLED_V1',session,sequence:data.sequence,cancelled:flow.cancel(input,data.sequence)})
  }
  const out=await flow.submit(input,data)
  return out?.schema==='UI30_SELECT_RESULT_V1'?ok(out):err(out.code==='INVALID_REQUEST'?400:out.code==='UNAUTHORIZED'?403:out.code==='STALE_OR_CANCELLED'||out.code==='STALE_OR_REUSED_REQUEST'||out.code==='ISOLATED_BUSY'?409:422,out.code)
 }
 function disconnected(input,raw){if(input?.path===UI30_ROUTES[1]&&principal(input)&&Number.isSafeInteger(raw?.sequence)&&raw?.session===session)return flow.cancel(input,raw.sequence);return false}
 return Object.freeze({route,disconnected,beforeMainRPC,mainWriteIntent,mainRetired,published,peerCancelled,observeFocus,close,
  // Private source-test diagnostics only, never route result.
  status:()=>({enabled:gate()&&flow.status().enabled,writeEpoch,peerPending:[...peerPending].sort(),closing})})
}
