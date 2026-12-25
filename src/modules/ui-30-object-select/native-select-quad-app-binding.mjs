// Formal local App admission seam: current provider is unconditionally
// unavailable. No URL guessing, global/window injection, env toggles,
// browser storage or capability synthesized from visual geometry.
import {parseNativeSelectCapability,UI30_SCOPE} from './native-select-ui-quads-v2-draft.mjs'
const bindings=new WeakMap()
// Lifetime-local fail-closed issuance registry. One authenticated session
// can mint/claim exactly once, not once per rebranded object or mode toggle.
// Do not evict retired sessions; retain only bounded private keys, not
// old transport closures (weak binding record can GC). Backend authoritative across page
// reloads/new processes; this is additional App-side anti-replay.
const admissions=new Set(),MAX_ADMISSIONS=4096
const admissionKey=(auth,session)=>auth+':'+session
const PROFILE='CONVEX_PLANAR_TRI_QUAD_V1',CHILD='UI30_COLD_SELECTION_V2_QUADS'
const token=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)
function exactData(x,keys){
 if(!plain(x))return null
 const desc=Object.getOwnPropertyDescriptors(x),actual=Reflect.ownKeys(desc)
 if(actual.length!==keys.length||!keys.every(k=>Object.hasOwn(desc,k)&&desc[k].enumerable&&Object.hasOwn(desc[k],'value')))return null
 return Object.fromEntries(keys.map(k=>[k,desc[k].value]))
}
// Only the future trusted in-bundle server adapter may feed the authenticated
// public scope response and a separate real transport here. This factory
// validates binding shape/identity; it does NOT certify a broker or replace
// backend admission. The current App provider below never calls it.
export function bindNativeQuadAppAuthority(scopeReply,transport,authenticatedToken){
 const scope=parseNativeSelectCapability(scopeReply)
 const t=exactData(transport,['schema','geometryProfile','childProtocol','session','revision','entry','mainGeneration','scope','select','cancel'])
 if(!scope||scope.schema!==UI30_SCOPE||!token(authenticatedToken)||!t||t.schema!=='UI30_SELECT_TRANSPORT_V2_QUADS'||
    t.geometryProfile!==PROFILE||t.childProtocol!==CHILD||!['session','revision','entry','mainGeneration'].every(k=>t[k]===scope[k])||
    !['scope','select','cancel'].every(k=>typeof t[k]==='function'))return null
 const key=admissionKey(authenticatedToken,scope.session)
 if(admissions.has(key)||admissions.size>=MAX_ADMISSIONS)return null
 const binding=Object.freeze({}),record={claimed:false,key,proof:Object.freeze({scope,auth:authenticatedToken,
    transport:Object.freeze({scope:t.scope,select:t.select,cancel:t.cancel})})}
 admissions.add(key);bindings.set(binding,record)
 return binding
}
export function readNativeQuadAppAuthority(binding){return bindings.get(binding)?.proof??null}
export function canClaimNativeQuadAppAuthority(binding){
 const record=bindings.get(binding)
 return !!record&&admissions.has(record.key)&&record.claimed===false
}
export function claimNativeQuadAppAuthority(binding){
 if(!canClaimNativeQuadAppAuthority(binding))return null
 const record=bindings.get(binding);record.claimed=true;return record.proof
}
// Current server boot gate has NO V2 public route/capability or real injected
// transport. Explicit placeholder only; no network call occurs from here.
export function currentNativeQuadAppBinding(){return null}
// Explicit provider signal contract for a future real adapter; current
// immutable null provider never registers/wakes a subscriber. Consumers
// must listen even while inactive for availability and separately retire
// an active binding on every provider transition, including ABA.
export function subscribeCurrentNativeQuadAppBinding(_change){return ()=>{}}
