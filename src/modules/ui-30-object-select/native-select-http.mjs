import {UI30_REQUEST,parseNativeSelectCapability} from './native-select-ui.mjs'
// Dedicated, authenticated, relative same-origin API only. No generic edit,
// state refresh, file/URL input, authorization storage or legacy fallback.
export const nativeObjectSelectRoutes=Object.freeze({
 scope:'/api/object-select-native-scope',select:'/api/object-select-native',cancel:'/api/cancel-object-select-native'
})
const token=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const sessionId=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x)
const sequence=x=>Number.isSafeInteger(x)&&x>0&&x<Number.MAX_SAFE_INTEGER
function options(auth,session,body,signal,ms){
 if(!token(auth)||!(session===null||sessionId(session)))throw Error('UI30 authorization unavailable')
 return {method:'POST',credentials:'same-origin',redirect:'error',headers:{
  'Content-Type':'application/json','X-Modeler-Token':auth,...(session===null?{}:{'X-Modeler-UI30-Session':session})},
  body:JSON.stringify(body),signal:signal??AbortSignal.timeout(ms)}
}
export function createNativeObjectSelectHttp({api,authNow,capabilityNow}){
 if(![api,authNow,capabilityNow].every(x=>typeof x==='function'))throw Error('UI30 adapter missing')
 const launched=new WeakMap(),retired=new WeakSet()
 async function scope(session=null,signal){
  const auth=authNow()
  const raw=await api(nativeObjectSelectRoutes.scope,options(auth,session,{schema:'UI30_SELECT_SCOPE_REQUEST_V1',session},signal,32000))
  const cap=parseNativeSelectCapability(raw)
  if(!cap||authNow()!==auth||session!==null&&cap.session!==session)return null
  return cap
 }
 async function select(req){
  const cap=capabilityNow(),auth=authNow()
  if(!cap||req?.schema!==UI30_REQUEST||!token(auth)||!sequence(req.sequence)||launched.has(req)||
    !['session','revision','entry','mainGeneration'].every(k=>req[k]===cap[k]))throw Error('UI30 current scope unavailable')
  // Retain exact authority for a possible matching later cancellation,
  // not a newer token/session selected by the UI when the call retires.
  launched.set(req,Object.freeze({auth,session:req.session,sequence:req.sequence}))
  return api(nativeObjectSelectRoutes.select,options(auth,req.session,req,undefined,70000))
 }
 async function cancel(req){
  const owner=launched.get(req)
  if(!owner||retired.has(req))return false
  retired.add(req);launched.delete(req)
  const {auth,session,sequence}=owner
  try{
   const raw=await api(nativeObjectSelectRoutes.cancel,options(auth,session,{schema:'UI30_SELECT_CANCEL_V1',session,sequence},undefined,10000))
   return !!(raw&&typeof raw==='object'&&!Array.isArray(raw)&&Object.keys(raw).length===4&&raw.schema==='UI30_SELECT_CANCELLED_V1'&&raw.session===session&&raw.sequence===sequence&&raw.cancelled===true)
  }catch{return false}
 }
 return Object.freeze({scope,select,cancel})
}
