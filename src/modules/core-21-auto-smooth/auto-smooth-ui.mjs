// CORE21 independent read-only browser authority and first-add parameter intent.
// Native stock eligibility, proof and actual evaluated receipt alone are authority.
// No geometry, nodes, shading calculation, modifier update/remove, or generic NODES action.
import {
 autoSmoothOp,autoSmoothKind,autoSmoothBuildHash,autoSmoothAngleWitness,
 parseAutoSmoothCommand,parseAutoSmoothPreflight,parseAutoSmoothConfirm,parseAutoSmoothCancel,
 validateAutoSmoothCapability,validateAutoSmoothContextMetadata,validateAutoSmoothSourceMetadata,
 validateAutoSmoothStockMetadata,validateAutoSmoothPreflight,validateAutoSmoothCommit,
} from './auto-smooth-contract.mjs'
export const autoSmoothDefaultAngle=30
const exact=(o,keys)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
const dense=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(a,i)).every(Boolean)
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const name=n=>typeof n==='string'&&n.length>=1&&n.length<=256&&
 [...n].every(c=>{const x=c.codePointAt(0);return x>=32&&!(x>=127&&x<=159)&&!(x>=0xd800&&x<=0xdfff)})
const natural=n=>Number.isSafeInteger(n)&&n>=0
const freeze=o=>{if(o&&typeof o==='object'){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o}
const id=(i,n)=>natural(i)&&i<n
const finiteTuple=(a,n)=>dense(a,n)&&a.every(x=>typeof x==='number'&&Number.isFinite(x))
const rowKey=o=>[o.name,o.kind,o.collections,o.parent,o.hidden,o.viewportHidden,o.viewportGloballyHidden,o.renderHidden,o.selectableInView,o.count,o.editable]
function rows(state){
 const list=state?.objects
 return Array.isArray(list)&&list.length<=4096&&dense(list,list.length)&&list.every(o=>o&&name(o.name))&&
  new Set(list.map(o=>o.name)).size===list.length?list:null
}
function archivedSelection(state,names){
 const a=state?.objectSelection
 if(!exact(a,['active','selected'])||!(a.active===null||names.has(a.active))||
  !Array.isArray(a.selected)||a.selected.length>4096||!dense(a.selected,a.selected.length)||
  !a.selected.every(n=>names.has(n))||new Set(a.selected).size!==a.selected.length)return null
 return {active:a.active,selected:[...a.selected]}
}
function nativeContext(state,index){
 const capability=validateAutoSmoothCapability(state?.objectAutoSmoothCapability)
 const context=validateAutoSmoothContextMetadata(state?.objectAutoSmoothContext)
 if(!capability||!context||state.version!=='5.3.1'||state.buildHash!==autoSmoothBuildHash||
  state.scene!==context.scene||state.frame!==context.frame||state.timeline?.frame!==context.frame||
  state.timeline?.subframe!==context.subframe||state.transformPivot?.mode!==context.pivot||
  !same(state.transformPivot?.cursorWorld,context.cursor.location)||
  !same(archivedSelection(state,index),context.archivedSelection))return null
 return {capability,context}
}
function editableRow(row){
 return row&&row.kind==='MESH'&&row.editable===true&&row.hidden===false&&row.viewportHidden===false&&
  row.viewportGloballyHidden===false&&row.selectableInView===true&&row.parent===null&&
  Array.isArray(row.collections)&&row.collections.length===1&&name(row.collections[0])
}
// Validate and copy *display cage* only. The native digest/typed certificate
// separately protects original float32 coordinates and all native attributes.
// Never calculate or reconstruct normals from these rounded display arrays.
function cage(mesh,m){
 const [nv,ne,nf]=m.count,vertices=mesh.vertices,edges=mesh.edges,faces=mesh.faces,tri=mesh.tri
 if(!dense(vertices,nv)||!vertices.every(v=>finiteTuple(v,3))||
  !dense(edges,ne)||!edges.every(e=>dense(e,2)&&e.every(i=>id(i,nv))&&e[0]!==e[1])||
  !dense(faces,nf)||!faces.every(f=>Array.isArray(f)&&f.length>=3&&f.length<=nv&&dense(f,f.length)&&
   f.every(i=>id(i,nv))&&new Set(f).size===f.length)||
  faces.reduce((sum,f)=>sum+f.length,0)!==m.loopCount||
  !exact(mesh.hidden,['v','e','f'])||!Object.values(mesh.hidden).every(a=>dense(a,0))||
  !dense(tri,m.loopCount-2*nf))return null
 const faceSets=faces.map(f=>new Set(f)),faceTri=faces.map(()=>new Set())
 for(const t of tri){
  if(!dense(t,4)||!id(t[3],nf)||!t.slice(0,3).every(i=>id(i,nv)&&faceSets[t[3]].has(i))||new Set(t.slice(0,3)).size!==3)return null
  const key=t.slice(0,3).sort((a,b)=>a-b).join(',')
  if(faceTri[t[3]].has(key))return null
  faceTri[t[3]].add(key)
 }
 if(!faceTri.every((set,i)=>set.size===faces[i].length-2))return null
 return {vertices:vertices.map(v=>[...v]),edges:edges.map(e=>[...e]),faces:faces.map(f=>[...f]),
  hidden:{v:[],e:[],f:[]},tri:tri.map(t=>[...t])}
}
function sourcePose(mesh){
 const m=mesh.matrix,p=mesh.position
 if(!finiteTuple(m,16)||!finiteTuple(p,3)||!same(m.slice(12),[0,0,0,1])||!same([m[3],m[7],m[11]],p))return null
 const det=m[0]*(m[5]*m[10]-m[6]*m[9])-m[1]*(m[4]*m[10]-m[6]*m[8])+m[2]*(m[4]*m[9]-m[5]*m[8])
 if(!Number.isFinite(det)||Math.abs(det)<=1e-12)return null
 const extra={}
 // Generic snapshot rotation is null for native QUATERNION/AXIS_ANGLE
 // (worker.py), not an absent native pose. Bind this presentation explicitly
 // to the raw native rotationMode from preflight/readback before authorization.
 for(const key of ['rotation','scale']){
  if(mesh[key]!==undefined){
   if(key==='rotation'&&mesh[key]===null){extra.rotation=null;continue}
   if(!finiteTuple(mesh[key],3))return null
   extra[key]=[...mesh[key]]
  }
 }
 return {matrix:[...m],position:[...p],...extra}
}
function sourceRotationMatches(pose,mode){
 return !Object.hasOwn(pose,'rotation')||(pose.rotation===null)===['QUATERNION','AXIS_ANGLE'].includes(mode)
}
function sourceMeta(mesh,row){
 const m=validateAutoSmoothSourceMetadata(mesh?.objectAutoSmooth)
 if(!m||!editableRow(row)||mesh.name!==row.name||mesh.editable!==true||mesh.objectHidden!==false||
  !same(mesh.count,row.count)||!same(mesh.count,m.count)||!same(mesh.sharpEdges,m.sharpEdgesBefore)||
  !dense(mesh.modifiers,0)||!dense(mesh.modifierInfo,0)||mesh.evaluated!=null||mesh.objectAutoSmoothStock!=null)return null
 const topology=cage(mesh,m),pose=sourcePose(mesh)
 return topology&&pose?{meta:m,topology,pose}:null
}
// Menu eligibility has no angle draft. Explicit user angle intent is
// separately captured only after opening its own parameter modal.
export function captureAutoSmoothScope(live){
 const {enabled,state,mesh,object,selection,display,tool,epoch,generation,workspace,camera,projection,canvas}=live??{}
 if(enabled!==true||state?.objectAutoSmoothEnabled!==true||display!=='object'||tool!=='select'||
  !canvas||canvas.isConnected!==true||!selection||selection.active!==object||
  !dense(selection.selected,1)||selection.selected[0]!==object||!name(object)||!natural(state.revision)||
  state.revision===Number.MAX_SAFE_INTEGER||!natural(epoch)||!natural(generation)||
  ![workspace,camera,projection].every(name)||mesh!==state.mesh||mesh?.name!==object)return null
 const all=rows(state),index=all&&new Map(all.map(o=>[o.name,o])),ctx=index&&nativeContext(state,index)
 const native=index&&sourceMeta(mesh,index.get(object))
 if(!ctx||!native)return null
 const metadata=freeze({...ctx,native,rows:JSON.stringify(all.map(rowKey))})
 return Object.freeze({state,mesh,selection,canvas,object,revision:state.revision,epoch,generation,
  workspace,camera,projection,display,tool,metadata,key:JSON.stringify(metadata)})
}
export function sameAutoSmoothScope(a,b){
 return !!a&&!!b&&a.state===b.state&&a.mesh===b.mesh&&a.selection===b.selection&&a.canvas===b.canvas&&
  ['object','revision','epoch','generation','workspace','camera','projection','display','tool','key'].every(k=>a[k]===b[k])
}
// UI owns angleGeneration and monotonically increments it on EVERY draft edit
// (including away-and-back). Never infer freshness solely from equal numbers.
export function captureAutoSmoothIntent(scope,live){
 if(!sameAutoSmoothScope(scope,captureAutoSmoothScope(live))||!natural(live.angleGeneration))return null
 const command=parseAutoSmoothCommand(scope.object,{mode:'OBJECT',selected:[scope.object],angleDegrees:live.angleDegrees})
 const angle=command&&autoSmoothAngleWitness(command.angleDegrees)
 return angle?Object.freeze({scope,command,angle,angleGeneration:live.angleGeneration}):null
}
function freshIntent(intent,live){
 const current=intent&&captureAutoSmoothIntent(intent.scope,live)
 return !!current&&current.angleGeneration===intent.angleGeneration&&same(current.command,intent.command)&&same(current.angle,intent.angle)
}
function requestFor(intent,sequence){
 const s=intent?.scope
 return s?parseAutoSmoothPreflight({object:s.object,revision:s.revision,sequence,selection:intent.command}):null
}
export function autoSmoothPreflightCommand(intent,live,sequence){
 return freshIntent(intent,live)?requestFor(intent,sequence):null
}
function matchPlan(reply,intent,sequence){
 const request=requestFor(intent,sequence),approved=request&&validateAutoSmoothPreflight(reply,request)
 if(!approved)return null
 const p=approved.plan,m=intent.scope.metadata,c=m.context,n=m.native.meta,t=m.native.pose
 if(p.scene!==c.scene||p.frame!==c.frame||p.subframe!==c.subframe||p.pivot!==c.pivot||
  !same(p.flags,c.flags)||!same(p.cursor,c.cursor)||!same(p.archivedSelection,c.archivedSelection)||
  !same(p.nativeVersion,m.capability.nativeVersion)||p.buildHash!==m.capability.buildHash||
  p.mesh!==n.mesh||!same(p.count,n.count)||p.loopCount!==n.loopCount||p.faceCount!==n.faceCount||p.smoothBefore!==n.smoothBefore||
  !same(p.sharpEdgesBefore,n.sharpEdgesBefore)||p.topologyDigest!==n.topologyDigest||p.sourceDigest!==n.sourceDigest||
  p.protectedDigest!==n.protectedDigest||!same(p.modifierStackBefore,n.modifierStack)||
  !same(p.transform.matrix,t.matrix)||!same(p.transform.origin,t.position)||!sourceRotationMatches(t,p.transform.rotationMode))return null
 return approved
}
export function acceptAutoSmoothPreflight(reply,intent,live,sequence){
 return freshIntent(intent,live)?matchPlan(reply,intent,sequence):null
}
// READY approval is the immutable canonical contract result, not the mutable
// raw response. An old proof may be cancelled by its own exact request only.
function approvedEnvelope(a){
 if(!exact(a,['plan','revision','sequence','proof']))return null
 return {...a.plan,revision:a.revision,sequence:a.sequence,proof:a.proof}
}
export function autoSmoothCancelCommand(reply,intent,sequence){
 const r=requestFor(intent,sequence),a=r&&validateAutoSmoothPreflight(reply,r)
 return a?parseAutoSmoothCancel({object:intent.scope.object,revision:intent.scope.revision,sequence,proof:a.proof}):null
}
export function autoSmoothCancelApproved(approval,intent,sequence){
 const envelope=approvedEnvelope(approval)
 return envelope?autoSmoothCancelCommand(envelope,intent,sequence):null
}
// Separate verified readback from source add eligibility. A post-add
// canAdd:false is required, not an excuse to fabricate typed settings.
// Read-only settings use actual f32 radians, not prior request degrees.
export function captureAutoSmoothReadback(state,mesh=state?.mesh,object=mesh?.name){
 if(state?.objectAutoSmoothEnabled!==true||mesh!==state.mesh||mesh?.name!==object||mesh.editable!==true||mesh.objectHidden!==false)return null
 const all=rows(state),index=all&&new Map(all.map(o=>[o.name,o])),ctx=index&&nativeContext(state,index),row=index?.get(object)
 const m=validateAutoSmoothStockMetadata(mesh.objectAutoSmoothStock),blocked=mesh.objectAutoSmooth
 if(!ctx||!editableRow(row)||!m||!exact(blocked,['block','canAdd'])||blocked.canAdd!==false||
  typeof blocked.block!=='string'||!blocked.block||blocked.block.length>4096||
  !same(mesh.count,row.count)||!same(mesh.count,m.count)||!same(mesh.sharpEdges,m.sharpEdges)||
  !same(mesh.matrix,m.transform.matrix)||!same(mesh.position,m.transform.origin)||
  !same(mesh.modifiers,['NODES'])||!dense(mesh.modifierInfo,1)||
  mesh.modifierInfo[0]?.name!==m.modifier.name||mesh.modifierInfo[0]?.kind!==m.modifier.kind||
  mesh.modifierInfo[0]?.showViewport!==m.modifier.showViewport||mesh.modifierInfo[0]?.showRender!==m.modifier.showRender)return null
 const source=cage(mesh,m),draw=mesh.evaluated,pose=sourcePose(mesh)
 if(!pose||!sourceRotationMatches(pose,m.transform.rotationMode))return null
 // Strict actual evaluated render payload required (never default client
 // computed normals). Native digest cannot be reconstructed from round7.
 if(!source||!draw||draw.surfaceSource!=='EVALUATED'||!same(draw.vertices,source.vertices)||!same(draw.edges,source.edges)||
  !same(draw.faces,source.faces)||!same(draw.hidden,source.hidden)||!same(draw.sharpEdges,m.evaluated.sharpEdges)||
  draw.nativeNormalDigest!==m.evaluated.cornerNormalsSha256||!cage(draw,m)||
  !dense(draw.triNormals,draw.tri.length)||!draw.triNormals.every(t=>dense(t,3)&&t.every(n=>finiteTuple(n,3)&&
   n.every(x=>Number(x.toFixed(7))===x)&&Math.abs(n.reduce((s,x)=>s+x*x,0)-1)<=2.1e-5)))return null
 return freeze({object,mesh:m.mesh,count:[...m.count],faceCount:m.faceCount,smoothAfter:m.smoothAfter,
  modifier:m.modifier,angleRadians:m.angleRadians,angleBits:m.angleBits,angleDegrees:m.angleRadians*(180/Math.PI),
  ignoreSharpness:m.ignoreSharpness,stock:m.stock,evaluated:m.evaluated})
}
function validPublicReceipt(reply,intent,plan){
 const scope=intent.scope,before=scope.metadata
 if(reply?.objectAutoSmoothEnabled!==true||!validateAutoSmoothCommit(reply,plan,scope.revision)||
  !captureAutoSmoothReadback(reply))return false
 const all=rows(reply),index=all&&new Map(all.map(o=>[o.name,o])),ctx=index&&nativeContext(reply,index)
 if(!ctx||!same(ctx.context,before.context)||!same(ctx.capability,before.capability)||JSON.stringify(all.map(rowKey))!==before.rows)return false
 const source=cage(reply.mesh,{count:plan.count,loopCount:plan.loopCount}),pose=sourcePose(reply.mesh)
 return !!source&&!!pose&&same(source,before.native.topology)&&same(pose,before.native.pose)
}
// Existing source cage remains usable on refresh/import when a *dedicated*
// stock result is malformed or temporarily unverifiable. Never show the
// renderer's computed-normal fallback as certified stock native evaluation.
// Other existing modifier paths are unchanged; no generic NODES is activated.
export function autoSmoothViewportMesh(snapshot){
 const mesh=snapshot?.mesh
 if(!mesh)return mesh
 const dedicated=mesh.objectAutoSmoothStock!=null||mesh.evaluated?.nativeNormalDigest!==undefined
 if(!dedicated||!mesh.evaluated||captureAutoSmoothReadback(snapshot))return mesh
 return {...mesh,evaluated:null}
}
// Must be called only by explicit Apply after READY. No passive approval
// can send a command; pass the exact READY plan identity and sequence from
// the user confirmation. Server additionally consumes the one-use token.
export function createAutoSmoothAuthority({approval,intent,sequence,confirmation,liveNow}={}){
 if(typeof liveNow!=='function'||!exact(confirmation,['plan','sequence','confirm'])||
  confirmation.confirm!==true||confirmation.sequence!==sequence||confirmation.plan!==approval?.plan)return null
 const envelope=approvedEnvelope(approval),verified=envelope&&acceptAutoSmoothPreflight(envelope,intent,liveNow(false),sequence)
 if(!verified)return null
 const scope=intent.scope,command=parseAutoSmoothConfirm({op:autoSmoothOp,object:scope.object,revision:scope.revision,
  data:{...intent.command,sequence,proof:verified.proof,confirm:true}})
 if(!command)return null
 let sent=false,finished=false,cancelled=false
 return Object.freeze({kind:autoSmoothKind,command,plan:verified.plan,
  checkRequest:(op,data,object)=>{
   if(sent||finished)return false
   const next=parseAutoSmoothConfirm({op,object,revision:scope.revision,data})
   if(!next||!same(next,command)||!freshIntent(intent,liveNow(false))){finished=true;return false}
   sent=true;return true
  },
  checkReceipt:result=>{
   if(!sent||finished)return false
   finished=true
   return freshIntent(intent,liveNow(true))&&validPublicReceipt(result,intent,verified.plan)
  },
  cancel:()=>{
   if(cancelled)return null
   cancelled=true;finished=true
   return parseAutoSmoothCancel({object:scope.object,revision:scope.revision,sequence,proof:verified.proof})
  }})
}
