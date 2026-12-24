// CORE20 isolated browser proof controller. No vertex writing or browser center arithmetic.
// Native-issued raw position bits and protected digest, not rounded viewport vertices, are authority.
import {
 geometryOriginOp,geometryOriginTarget,geometryOriginKind,parseGeometryOriginCommand,
 parseGeometryOriginPreflight,parseGeometryOriginConfirm,parseGeometryOriginCancel,
 validateGeometryOriginContextMetadata,validateGeometryOriginMeshMetadata,
 validateGeometryOriginPreflight,validateGeometryOriginCommit,
 decodeGeometryOriginPositions,matchesGeometryOriginDisplay,
} from './geometry-origin-contract.mjs'
const exact=(o,keys)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
const dense=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(a,i)).every(Boolean)
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const name=n=>typeof n==='string'&&n.length>=1&&n.length<=256&&
 [...n].every(c=>{const x=c.codePointAt(0);return x>=32&&!(x>=127&&x<=159)&&!(x>=0xd800&&x<=0xdfff)})
const natural=n=>Number.isSafeInteger(n)&&n>=0
const freeze=o=>{if(o&&typeof o==='object'){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o}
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
function nativeContext(state){
 const c=validateGeometryOriginContextMetadata(state?.geometryOriginContext)
 if(!c||state.version!==c.nativeVersion.join('.')||state.transformPivot?.mode!==c.pivot||
  !same(state.transformPivot?.cursorWorld,c.cursor.location))return null
 return c
}
function topology(mesh,m){
 const [nv,ne,nf]=m.count
 if(!dense(mesh.edges,ne)||!dense(mesh.faces,nf)||!exact(mesh.hidden,['v','e','f']))return null
 const id=(i,n)=>natural(i)&&i<n
 const ids=(a,n)=>Array.isArray(a)&&a.length<=n&&dense(a,a.length)&&a.every((v,i)=>id(v,n)&&(!i||v>a[i-1]))
 if(!mesh.edges.every(e=>dense(e,2)&&e.every(i=>id(i,nv))&&e[0]!==e[1]))return null
 let loops=0
 for(const p of mesh.faces){
  if(!Array.isArray(p)||p.length<3||p.length>nv||!dense(p,p.length)||!p.every(i=>id(i,nv))||new Set(p).size!==p.length)return null
  loops+=p.length
  if(loops+nv+ne+nf>m.witnessCells)return null
 }
 if(!ids(mesh.hidden.v,nv)||!ids(mesh.hidden.e,ne)||!ids(mesh.hidden.f,nf))return null
 return {edges:mesh.edges.map(e=>[...e]),faces:mesh.faces.map(p=>[...p]),hidden:{v:[...mesh.hidden.v],e:[...mesh.hidden.e],f:[...mesh.hidden.f]}}
}
function editableRow(row){
 return row&&row.kind==='MESH'&&row.editable===true&&row.hidden===false&&row.viewportHidden===false&&
  row.viewportGloballyHidden===false&&row.selectableInView===true&&row.parent===null&&
  Array.isArray(row.collections)&&row.collections.length===1&&name(row.collections[0])
}
function nativeMesh(mesh,row,{source=false}={}){
 const m=validateGeometryOriginMeshMetadata(mesh?.geometryOrigin)
 if(!m||!editableRow(row)||mesh.name!==row.name||mesh.editable!==true||mesh.objectHidden!==false||
  !same(mesh.count,row.count)||!same(mesh.count,m.count)||!same(mesh.matrix,m.transform.matrix)||
  !same(mesh.position,m.transform.origin)||!matchesGeometryOriginDisplay(mesh.vertices,m.positionsBits)||
  source&&(m.actionBlock!==null||!decodeGeometryOriginPositions(m.positionsBits,m.count[0],{source:true})))return null
 const t=topology(mesh,m)
 return t?{meta:m,topology:t}:null
}
export function captureGeometryOriginScope(live){
 const {enabled,state,mesh,object,selection,display,tool,epoch,generation,workspace,camera,projection,canvas}=live??{}
 if(enabled!==true||state?.geometryOriginEnabled!==true||display!=='object'||tool!=='select'||
  !canvas||canvas.isConnected!==true||!selection||selection.active!==object||
  !dense(selection.selected,1)||selection.selected[0]!==object||!natural(state.revision)||
  state.revision===Number.MAX_SAFE_INTEGER||!natural(epoch)||!natural(generation)||!name(state.scene)||
  !Number.isSafeInteger(state.frame)||Math.abs(state.frame)>2147483647||state.timeline?.frame!==state.frame||
  typeof state.timeline.subframe!=='number'||state.timeline.subframe<0||state.timeline.subframe>1||
  Math.fround(state.timeline.subframe)!==state.timeline.subframe||
  ![workspace,camera,projection].every(name)||mesh!==state.mesh||mesh?.name!==object)return null
 const command=parseGeometryOriginCommand({target:geometryOriginTarget,object})
 const all=rows(state),context=nativeContext(state)
 if(!command||!all||!context)return null
 const index=new Map(all.map(o=>[o.name,o]))
 const archived=archivedSelection(state,index),native=nativeMesh(mesh,index.get(object),{source:true})
 if(!archived||!native)return null
 // Everything native and mutable is copied; never freeze Vue state, selection, mesh or DOM refs.
 const metadata=freeze({context,archived,command,native,rows:JSON.stringify(all.map(rowKey)),
  scene:state.scene,frame:state.frame,subframe:state.timeline.subframe})
 return Object.freeze({state,mesh,selection,canvas,object,revision:state.revision,epoch,generation,
  workspace,camera,projection,display,tool,metadata,key:JSON.stringify(metadata)})
}
export function sameGeometryOriginScope(a,b){
 return !!a&&!!b&&a.state===b.state&&a.mesh===b.mesh&&a.selection===b.selection&&a.canvas===b.canvas&&
 ['object','revision','epoch','generation','workspace','camera','projection','display','tool','key'].every(k=>a[k]===b[k])
}
function requestFor(scope,sequence){
 return scope?parseGeometryOriginPreflight({object:scope.object,revision:scope.revision,sequence,selection:scope.metadata.command}):null
}
export function geometryOriginPreflightCommand(scope,live,sequence){
 return sameGeometryOriginScope(scope,captureGeometryOriginScope(live))?requestFor(scope,sequence):null
}
function matchingPreflight(reply,scope,sequence){
 const r=requestFor(scope,sequence),approved=r&&validateGeometryOriginPreflight(reply,r)
 if(!approved)return null
 const p=approved.plan,m=scope.metadata,c=m.context,n=m.native.meta
 if(p.scene!==m.scene||p.frame!==m.frame||p.subframe!==m.subframe||p.pivot!==c.pivot||
  p.centerMode!==c.centerMode||!same(p.nativeVersion,c.nativeVersion)||!same(p.flags,c.flags)||!same(p.cursor,c.cursor)||
  !same(p.archivedSelection,m.archived)||p.mesh!==n.mesh||!same(p.count,n.count)||p.witnessCells!==n.witnessCells||
  p.protectedDigest!==n.protectedDigest||!same(p.transform,n.transform)||!same(p.positionsBeforeBits,n.positionsBits)||
  !same(p.topology,m.native.topology))return null
 return approved
}
export function acceptGeometryOriginPreflight(reply,scope,live,sequence){
 return sameGeometryOriginScope(scope,captureGeometryOriginScope(live))?matchingPreflight(reply,scope,sequence):null
}
// A late, valid old response may cancel only its own exact old token; never borrow peer/new generation.
export function geometryOriginCancelCommand(reply,scope,sequence){
 const r=requestFor(scope,sequence),a=r&&validateGeometryOriginPreflight(reply,r)
 return a?parseGeometryOriginCancel({object:scope.object,revision:scope.revision,sequence,proof:a.proof}):null
}
function validPublicReceipt(reply,scope,plan){
 if(reply?.geometryOriginEnabled!==true||!validateGeometryOriginCommit(reply,plan,scope.revision))return false
 const all=rows(reply),context=nativeContext(reply),before=scope.metadata
 if(!all||!context||!same(context,before.context)||JSON.stringify(all.map(rowKey))!==before.rows)return false
 const index=new Map(all.map(o=>[o.name,o])),archive=archivedSelection(reply,index)
 if(!same(archive,before.archived))return false
 // Native post metadata may be a centered no-op or remain actionable due to exact f32 residual.
 // No source-only actionBlock requirement here. Contract already verifies exact positions and
 // unchanged transform, geometry attributes, original topology/controller and native cursor.
 return !!nativeMesh(reply.mesh,index.get(scope.object))
}
export function createGeometryOriginAuthority({reply,scope,sequence,liveNow}={}){
 if(typeof liveNow!=='function')return null
 const approved=acceptGeometryOriginPreflight(reply,scope,liveNow(false),sequence)
 if(!approved)return null
 const command=parseGeometryOriginConfirm({op:geometryOriginOp,object:scope.object,revision:scope.revision,
  data:{...scope.metadata.command,sequence,proof:approved.proof,confirm:true}})
 if(!command)return null
 let sent=false,finished=false,cancelled=false
 const fresh=allowBusy=>sameGeometryOriginScope(scope,captureGeometryOriginScope(liveNow(allowBusy)))
 return Object.freeze({kind:geometryOriginKind,command,plan:approved.plan,
  checkRequest:(op,data,object)=>{
   if(sent||finished)return false
   const next=parseGeometryOriginConfirm({op,object,revision:scope.revision,data})
   if(!next||!same(next,command)||!fresh(false)){finished=true;return false}
   sent=true;return true
  },
  checkReceipt:result=>{
   if(!sent||finished)return false
   finished=true
   return fresh(true)&&validPublicReceipt(result,scope,approved.plan)
  },
  cancel:()=>{
   if(cancelled)return null
   cancelled=true;finished=true
   return parseGeometryOriginCancel({object:scope.object,revision:scope.revision,sequence,proof:approved.proof})
  }})
}
