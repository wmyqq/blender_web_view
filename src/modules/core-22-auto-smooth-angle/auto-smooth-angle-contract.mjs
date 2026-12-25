// CORE22 Angle-only certificate. Source/schema-only candidate: these validators
// never create a stock asset, edit RNA, evaluate a graph or generate normals.
// Native worker, explicit feature gate and same-session proof are authorities.
import {autoSmoothAngleWitness,autoSmoothVersion,autoSmoothBuildHash,
 parseAutoSmoothCommand,parseAutoSmoothPreflight,parseAutoSmoothConfirm,parseAutoSmoothCancel,
 validateAutoSmoothStockMetadata,validateAutoSmoothContextMetadata,validateAutoSmoothCapability
} from '../core-21-auto-smooth/auto-smooth-contract.mjs'
import {captureAutoSmoothReadback} from '../core-21-auto-smooth/auto-smooth-ui.mjs'
import {float32FromBits} from '../snap-keep-offset/keep-offset-contract.mjs'

export const autoSmoothAngleOp='object_auto_smooth_angle'
export const autoSmoothAngleKind='OBJECT_AUTO_SMOOTH_ANGLE'
export function autoSmoothAngleFeatureEnabled(env={}){
 return env?.MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH_ANGLE==='1'&&env?.MODELER_DISABLE_OBJECT_AUTO_SMOOTH_ANGLE!=='1'
}
const obj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
const keys=(o,ks)=>obj(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k))
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const eq=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&Array.from({length:a.length},(_,i)=>Object.hasOwn(a,i)&&Object.hasOwn(b,i)&&a[i]===b[i]).every(Boolean)
const freeze=o=>{if(obj(o)||Array.isArray(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o}
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const exact=(o,e)=>keys(o,Object.keys(e))&&Object.entries(e).every(([k,v])=>o[k]===v)
const planKeys=['kind','object','mode','selected','angleDegrees','angleRadians','angleBits','nativeVersion','buildHash','stockBefore','context','protectedDigest','inputSchema']
const receiptKeys=[...planKeys,'stockAfter','actualProtectedDigest','inputSchemaAfter']
const modeSchema={isArray:false,readonly:false,mode:'VALUE',attributeName:''}
const angleSchema={type:'FLOAT',subtype:'ANGLE',unit:'ROTATION',...modeSchema}
const ignoreSchema={type:'BOOLEAN',...modeSchema}
const ranges=['hardMinBits','hardMaxBits','softMinBits','softMaxBits']
const raw=x=>typeof x==='string'&&/^[a-f0-9]{8}$/.test(x)?float32FromBits(x):null
const pick=(o,ks)=>Object.fromEntries(ks.map(k=>[k,o[k]]))
export const parseAutoSmoothAngleCommand=parseAutoSmoothCommand
export const parseAutoSmoothAnglePreflight=parseAutoSmoothPreflight
export const parseAutoSmoothAngleCancel=parseAutoSmoothCancel
export function parseAutoSmoothAngleConfirm(r){
 if(!keys(r,['op','object','revision','data'])||r.op!==autoSmoothAngleOp)return null
 const c=parseAutoSmoothConfirm({...r,op:'object_auto_smooth'})
 return c?freeze({...c,op:autoSmoothAngleOp}):null
}
export function validateAutoSmoothAngleInputSchema(s){
 if(!keys(s,['angle','ignore'])||!keys(s.angle,[...Object.keys(angleSchema),...ranges])||
  !exact(pick(s.angle,Object.keys(angleSchema)),angleSchema)||!exact(s.ignore,ignoreSchema))return null
 const [hmin,hmax,smin,smax]=ranges.map(k=>raw(s.angle[k]))
 if([hmin,hmax,smin,smax].some(n=>n===null||!Number.isFinite(n))||hmin>0||hmax<Math.fround(Math.PI)||
  !(hmin<hmax)||!(smin<smax)||smin<hmin||smax>hmax)return null
 return freeze({angle:{...angleSchema,...pick(s.angle,ranges)},ignore:{...ignoreSchema}})
}
function strictStock(s){
 const m=validateAutoSmoothStockMetadata(s)
 // Bit-rounding an arbitrary double into the claimed f32 is not enough.
 return m&&Object.is(raw(m.angleBits),m.angleRadians)?m:null
}
export function validateAutoSmoothAngleReadMetadata(m){
 if(!keys(m,['block','inputSchema','protectedDigest'])||m.block!==null||!sha(m.protectedDigest))return null
 const s=validateAutoSmoothAngleInputSchema(m.inputSchema)
 return s?freeze({block:null,inputSchema:s,protectedDigest:m.protectedDigest}):null
}
export function validateAutoSmoothAnglePlan(v,object,request){
 const d=parseAutoSmoothAngleCommand(object,request),a=d&&autoSmoothAngleWitness(d.angleDegrees)
 if(!d||!keys(v,planKeys)||v.kind!==autoSmoothAngleKind||v.object!==object||v.mode!==d.mode||
  !eq(v.selected,d.selected)||!Object.is(v.angleDegrees,a.angleDegrees)||!Object.is(v.angleRadians,a.angleRadians)||v.angleBits!==a.angleBits||
  !eq(v.nativeVersion,autoSmoothVersion)||v.buildHash!==autoSmoothBuildHash||!sha(v.protectedDigest))return null
 const stockBefore=strictStock(v.stockBefore),context=validateAutoSmoothContextMetadata(v.context),inputSchema=validateAutoSmoothAngleInputSchema(v.inputSchema)
 if(!stockBefore||!context||!inputSchema||stockBefore.angleBits===a.angleBits)return null
 return freeze({kind:autoSmoothAngleKind,object,...d,...a,nativeVersion:[...autoSmoothVersion],buildHash:autoSmoothBuildHash,stockBefore,context,
  protectedDigest:v.protectedDigest,inputSchema})
}
export function validateAutoSmoothAnglePreflight(v,rawRequest){
 const r=parseAutoSmoothAnglePreflight(rawRequest)
 if(!r||!keys(v,[...planKeys,'revision','sequence','proof'])||v.revision!==r.revision||v.sequence!==r.sequence||!sha(v.proof))return null
 const p=validateAutoSmoothAnglePlan(pick(v,planKeys),r.object,r.selection)
 return p?freeze({plan:p,revision:r.revision,sequence:r.sequence,proof:v.proof}):null
}
// Native-generated opaque protectedDigest binds *all* non-Angle state
// (including raw source flags, stable IDs/ownership and modifier properties).
// Comparing certified fields is necessary, not a replacement for the worker's
// independent in-process and post-save native invariant verification.
function invariantStock(m){const {angleRadians,angleBits,evaluated,...rest}=m;return rest}
export function validateAutoSmoothAngleNativeReceipt(v,expected){
 const d=expected&&{mode:expected.mode,selected:expected.selected,angleDegrees:expected.angleDegrees}
 const p=validateAutoSmoothAnglePlan(expected,expected?.object,d)
 if(!p||!keys(v,receiptKeys)||v.actualProtectedDigest!==p.protectedDigest)return null
 const from=validateAutoSmoothAnglePlan(pick(v,planKeys),p.object,d)
 const after=strictStock(v.stockAfter),schema=validateAutoSmoothAngleInputSchema(v.inputSchemaAfter)
 if(!from||!same(from,p)||!after||!schema||!same(schema,p.inputSchema)||after.angleBits!==p.angleBits||
  !Object.is(after.angleRadians,p.angleRadians)||!same(invariantStock(after),invariantStock(p.stockBefore)))return null
 return freeze({...p,stockAfter:after,actualProtectedDigest:p.protectedDigest,inputSchemaAfter:schema})
}
// Existing CORE21 readback checks real rounded display arrays and native-only
// normal digest. Raw worker snapshots have no browser gate flags; the explicit
// trusted option is local server integration only, not read capability.
export function captureAutoSmoothAngleReadback(state,{rawWorker=false}={}){
 if(!obj(state)||(!rawWorker&&(state.objectAutoSmoothEnabled!==true||state.objectAutoSmoothAngleEnabled!==true)))return null
 const display=rawWorker?{...state,objectAutoSmoothEnabled:true}:state
 const m=state.mesh,read=captureAutoSmoothReadback(display,m,m?.name),stock=strictStock(m?.objectAutoSmoothStock),
  native=validateAutoSmoothAngleReadMetadata(m?.objectAutoSmoothAngleStock),context=validateAutoSmoothContextMetadata(state.objectAutoSmoothContext)
 if(!read||!stock||!native||!context||!validateAutoSmoothCapability(state.objectAutoSmoothCapability))return null
 // Full source/eval certificate plus typed non-Angle native digest; never
 // authorize from rounded UI angle or the reduced display projection.
 return freeze({object:m.name,stock,context,...native})
}
// Browser and server adapter may bind a parsed native plan to the current
// complete, independently validated snapshot before issue/confirmation. The
// adapter still owns epoch/focus generations and native revalidation at write.
export function matchAutoSmoothAnglePlanReadback(plan,state,options={}){
 const d=plan&&{mode:plan.mode,selected:plan.selected,angleDegrees:plan.angleDegrees}
 const p=validateAutoSmoothAnglePlan(plan,plan?.object,d),live=captureAutoSmoothAngleReadback(state,options)
 return !!p&&!!live&&live.object===p.object&&same(live.stock,p.stockBefore)&&same(live.context,p.context)&&
  same(live.inputSchema,p.inputSchema)&&live.protectedDigest===p.protectedDigest
}
// Before-display certificate captured *locally* from the live, fully validated
// public snapshot. This is not sent to native and cannot replace native proof.
// Binding both cages to one another in the *post* display alone is insufficient.
const issuedPublicBefore=new WeakSet()
const displayKeys=['name','count','vertices','edges','faces','tri','triNormals','hidden',
 'position','matrix','rotation','scale','dimensions','transformLocks','objectHidden','editable',
 'sharpEdges','seamEdges','faceMaterialKeys','materialColors','materialSlotInfo','uvInfo','uvRoleInfo',
 'vertexGroupInfo','modifiers','modifierInfo']
const drawKeys=['vertices','edges','faces','hidden','tri','materialColors']
const rowKeys=['name','kind','collections','parent','hidden','viewportHidden','viewportGloballyHidden',
 'renderHidden','renderVisibilityEditable','selectableInView','count','editable']
function present(o,ks){return Object.fromEntries(ks.filter(k=>Object.hasOwn(o,k)).map(k=>[k,o[k]]))}
function displayState(state){
 const m=state.mesh
 // captureAutoSmoothAngleReadback already validates cage, pose, row identity,
 // raw normal digest and actual evaluated normal shape. Keep all source
 // presentation and evaluated topology/material display stable. Only derived
 // evaluated sharpness and corner normals may differ; no new normals are built.
 return structuredClone({source:present(m,displayKeys),evaluated:present(m.evaluated,drawKeys),
  rows:state.objects.map(row=>present(row,rowKeys)),capability:validateAutoSmoothCapability(state.objectAutoSmoothCapability)})
}
export function captureAutoSmoothAnglePublicBefore(state,expected){
 if(!Number.isSafeInteger(state?.revision)||state.revision<0||state.revision===Number.MAX_SAFE_INTEGER||
  !matchAutoSmoothAnglePlanReadback(expected,state))return null
 const plan=validateAutoSmoothAnglePlan(expected,expected.object,{mode:expected.mode,selected:expected.selected,angleDegrees:expected.angleDegrees})
 const before=freeze({revision:state.revision,plan,display:displayState(state)})
 issuedPublicBefore.add(before)
 return before
}
// Native raw commit validation is separate from the stricter public guard.
// For a public revision, BEFORE must be the exact immutable certificate
// captured at approval, not result/current post-write state or JSON from client.
export function validateAutoSmoothAngleCommit(result,expected,oldRevision,before){
 if(!obj(result)||Object.hasOwn(result,'objectAutoSmooth'))return false
 const rawWorker=oldRevision===undefined
 if(rawWorker?Object.hasOwn(result,'revision')||before!==undefined:
  !Number.isSafeInteger(oldRevision)||oldRevision<0||oldRevision===Number.MAX_SAFE_INTEGER||result.revision!==oldRevision+1||
  !issuedPublicBefore.has(before)||before.revision!==oldRevision)return false
 const r=validateAutoSmoothAngleNativeReceipt(result.objectAutoSmoothAngle,expected),live=captureAutoSmoothAngleReadback(result,{rawWorker})
 if(!r||!live||live.object!==r.object||!same(live.stock,r.stockAfter)||!same(live.context,r.context)||
  !same(live.inputSchema,r.inputSchemaAfter)||live.protectedDigest!==r.actualProtectedDigest)return false
 if(rawWorker)return true
 const normalized=validateAutoSmoothAnglePlan(expected,expected.object,{mode:expected.mode,selected:expected.selected,angleDegrees:expected.angleDegrees})
 return !!normalized&&same(before.plan,normalized)&&same(before.display,displayState(result))
}
