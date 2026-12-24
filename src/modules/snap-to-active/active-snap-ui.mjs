// CORE19 isolated selection-to-active browser authority. Native-owned eligibility and proof only;
// never infer positions/eligibility from rendered context or translate geometry.
import {
 activeSnapOp,activeSnapTarget,parseActiveSnapCommand,parseActiveSnapPreflight,
 parseActiveSnapConfirm,parseActiveSnapCancel,validateActiveSnapContextMetadata,validateActiveSnapMemberMetadata,
 validateActiveSnapPreflight,validateActiveSnapCommit,
} from './active-snap-contract.mjs'
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&
 Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
const dense=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(a,i)).every(Boolean)
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const name=n=>typeof n==='string'&&n.length>=1&&n.length<=256&&
 [...n].every(c=>{const x=c.codePointAt(0);return x>=32&&!(x>=127&&x<=159)&&!(x>=0xd800&&x<=0xdfff)})
const validCount=a=>dense(a,3)&&a.every(x=>Number.isSafeInteger(x)&&x>=0&&x<=120000)&&a.reduce((x,y)=>x+y,0)<=120000
const natural=n=>Number.isSafeInteger(n)&&n>=0
const validFrame=n=>Number.isSafeInteger(n)&&Math.abs(n)<=2147483647
const validSubframe=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1&&Math.fround(n)===n
const sameList=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&dense(a,a.length)&&dense(b,b.length)&&
 a.length===b.length&&a.every((x,i)=>x===b[i])
const freeze=o=>{if(o&&typeof o==='object'){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o}
function rows(state){
 const list=state?.objects
 return Array.isArray(list)&&list.length<=4096&&dense(list,list.length)&&list.every(o=>o&&name(o.name))&&
  new Set(list.map(o=>o.name)).size===list.length?list:null
}
function nativeSelection(state,names){
 const a=state?.objectSelection
 if(!exact(a,['active','selected'])||!(a.active===null||names.has(a.active))||
  !Array.isArray(a.selected)||a.selected.length>4096||!dense(a.selected,a.selected.length)||
  !a.selected.every(n=>names.has(n))||new Set(a.selected).size!==a.selected.length)return null
 // Actual traversal order matters; do not sort. Native active can be unselected.
 return {active:a.active,selected:[...a.selected]}
}
function nativeContext(state){
 const c=validateActiveSnapContextMetadata(state?.objectActiveSnapContext)
 // All five raw native pivots are valid for Selection to Active. Do not
 // substitute a browser pivot fallback or reuse CORE17's MEDIAN_POINT gate.
 if(!c||state?.transformPivot?.mode!==c.pivot||!sameList(c.cursor,state?.transformPivot?.cursorWorld))return null
 return {pivot:c.pivot,flags:c.flags,cursor:c.cursor,cursorBits:c.cursorBits}
}
function nativeMember(row){
 // Native-owned eligibility includes exact f32 coordinates and rigid basis.
 // No centroid/common-offset math, no per-member motion inferred by the UI.
 if(!row||row.kind!=='MESH'||row.editable!==true||row.hidden!==false||row.viewportHidden!==false||
  row.viewportGloballyHidden!==false||row.selectableInView!==true||
  row.parent!==null||!Array.isArray(row.collections)||row.collections.length!==1||!name(row.collections[0])||
  !validCount(row.count))return null
 const m=validateActiveSnapMemberMetadata(row.activeSnap,row.count)
 if(!m)return null
 return {object:row.name,before:[...m.origin],beforeBits:[...m.originBits],matrixBefore:[...m.matrix],
  matrixBeforeBits:[...m.matrixBits],count:[...row.count],witnessCells:m.witnessCells,collection:row.collections[0]}
}
const rowKey=o=>[o.name,o.kind,o.collections,o.parent,o.hidden,o.viewportHidden,o.viewportGloballyHidden,
 o.renderHidden,o.selectableInView,o.count,o.editable]
export function captureActiveSnapScope(live){
 const {enabled,state,mesh,object,selection,display,tool,epoch,generation,workspace,camera,projection,canvas}=live??{}
 if(enabled!==true||state?.objectActiveSnapEnabled!==true||display!=='object'||tool!=='select'||
  !canvas||canvas.isConnected!==true||!selection||selection.active!==object||
  !natural(state.revision)||state.revision===Number.MAX_SAFE_INTEGER||!natural(epoch)||!natural(generation)||
  !name(state.scene)||!validFrame(state.frame)||state.timeline?.frame!==state.frame||!validSubframe(state.timeline?.subframe)||
  ![workspace,camera,projection].every(name)||mesh!==state.mesh||mesh?.name!==object||
  mesh.editable!==true||mesh.objectHidden!==false)return null
 const command=parseActiveSnapCommand({target:activeSnapTarget,objects:selection.selected,active:selection.active})
 if(!command)return null
 const all=rows(state),context=nativeContext(state)
 if(!all||!context)return null
 const index=new Map(all.map(o=>[o.name,o])),archived=nativeSelection(state,index)
 const members=command.objects.map(n=>nativeMember(index.get(n)))
 if(!archived||members.some(m=>!m)||members.reduce((n,m)=>n+m.witnessCells,0)>120000)return null
 const active=members.find(m=>m.object===object)
 if(!sameList(mesh.matrix,active.matrixBefore)||!sameList(mesh.position,active.before)||!sameList(mesh.count,active.count))return null
 // Active anchor comes only from the selected active compact native row.
 // Cursor is a separate invariant, never the translation target. Capture
 // full matrix witness, including signed zero, independent of render context.
 const anchor={origin:[...active.before],originBits:[...active.beforeBits],
  matrix:[...active.matrixBefore],matrixBits:[...active.matrixBeforeBits]}
 // Keep source refs unmodified; all mutable native intent fields are copied.
 const metadata=freeze({context,archived,members,command,anchor,rows:JSON.stringify(all.map(rowKey)),
  scene:state.scene,frame:state.frame,subframe:state.timeline.subframe})
 return Object.freeze({state,mesh,selection,canvas,object,revision:state.revision,epoch,generation,
  workspace,camera,projection,display,tool,metadata,key:JSON.stringify(metadata)})
}
export function sameActiveSnapScope(a,b){
 return !!a&&!!b&&a.state===b.state&&a.mesh===b.mesh&&a.selection===b.selection&&a.canvas===b.canvas&&
  ['object','revision','epoch','generation','workspace','camera','projection','display','tool','key'].every(k=>a[k]===b[k])
}
function requestFor(scope,sequence){
 if(!scope)return null
 return parseActiveSnapPreflight({object:scope.object,revision:scope.revision,sequence,selection:scope.metadata.command})
}
export function activeSnapPreflightCommand(scope,live,sequence){
 if(!sameActiveSnapScope(scope,captureActiveSnapScope(live)))return null
 return requestFor(scope,sequence)
}
function matchingPreflight(reply,scope,sequence){
 const request=requestFor(scope,sequence)
 if(!request)return null
 const approved=validateActiveSnapPreflight(reply,request)
 if(!approved)return null
 const p=approved.plan,m=scope.metadata,c=m.context
 if(p.scene!==m.scene||p.frame!==m.frame||p.subframe!==m.subframe||p.pivot!==c.pivot||
  !same(p.flags,c.flags)||!sameList(p.cursorBits,c.cursorBits)||!sameList(p.cursor,c.cursor)||
  !same(p.archivedSelection,m.archived)||
  !sameList(p.anchor,m.anchor.origin)||!sameList(p.anchorBits,m.anchor.originBits))return null
 const fixed=p.members.find(x=>x.object===scope.object)
 if(!fixed||!sameList(fixed.beforeBits,m.anchor.originBits)||!sameList(fixed.afterBits,m.anchor.originBits)||
  !sameList(fixed.matrixBeforeBits,m.anchor.matrixBits)||!sameList(fixed.matrixAfterBits,m.anchor.matrixBits)||
  !sameList(fixed.matrixBefore,m.anchor.matrix)||!sameList(fixed.matrixAfter,m.anchor.matrix))return null
 // Bind one-use server plan to the browser's *actual* preflight snapshot,
 // matching native ordered member plan by name, not assuming request order.
 const index=new Map(m.members.map(x=>[x.object,x]))
 if(p.members.some(x=>{const prior=index.get(x.object)
  return !prior||!sameList(x.beforeBits,prior.beforeBits)||!sameList(x.matrixBeforeBits,prior.matrixBeforeBits)||
   !sameList(x.before,prior.before)||!sameList(x.matrixBefore,prior.matrixBefore)||!sameList(x.count,prior.count)
 }))return null
 return approved
}
export function acceptActiveSnapPreflight(reply,scope,live,sequence){
 if(!sameActiveSnapScope(scope,captureActiveSnapScope(live)))return null
 return matchingPreflight(reply,scope,sequence)
}
// Cancel a genuine token of this exact request even if browser state is stale.
// No attempt to consume a confirmation or retire a newer/different sequence.
// A valid contract envelope but changed metadata also needs its own cleanup;
// a bad/malformed token or wrong command/revision/sequence cannot be cancelled.
export function activeSnapCancelCommand(reply,scope,sequence){
 const request=requestFor(scope,sequence)
 const approved=request&&validateActiveSnapPreflight(reply,request)
 if(!approved)return null
 return parseActiveSnapCancel({object:scope.object,revision:scope.revision,sequence,proof:approved.proof})
}
function validPublicReceipt(reply,scope,plan){
 if(reply?.objectActiveSnapEnabled!==true||!validateActiveSnapCommit(reply,plan,scope.revision)||
  reply.timeline?.frame!==plan.frame||reply.timeline?.subframe!==plan.subframe)return false
 const all=rows(reply),context=nativeContext(reply),before=scope.metadata
 if(!all||!context||!same(context,before.context)||JSON.stringify(all.map(rowKey))!==before.rows)return false
 const index=new Map(all.map(o=>[o.name,o])),archive=nativeSelection(reply,index)
 if(!same(archive,before.archived))return false
 // All selected members, including unchanged and signed-zero-only members,
 // must be in the compact native metadata independent
 // of renderer budget. Read actual new coordinates, not any JS translation.
 // The actual post-write active row must retain the original full anchor
 // matrix. The native changed subset excludes this fixed anchor.
 const anchor=nativeMember(index.get(scope.object))
 if(!anchor||!sameList(anchor.before,before.anchor.origin)||!sameList(anchor.beforeBits,before.anchor.originBits)||
  !sameList(anchor.matrixBefore,before.anchor.matrix)||!sameList(anchor.matrixBeforeBits,before.anchor.matrixBits)||
  plan.changed.includes(scope.object))return false
 const prior=new Map(before.members.map(x=>[x.object,x]))
 return plan.members.every(member=>{
  const after=nativeMember(index.get(member.object)),old=prior.get(member.object)
  return !!after&&!!old&&after.witnessCells===old.witnessCells&&after.collection===old.collection&&
   sameList(after.before,member.after)&&sameList(after.beforeBits,member.afterBits)&&
   sameList(after.matrixBefore,member.matrixAfter)&&sameList(after.matrixBeforeBits,member.matrixAfterBits)&&
   sameList(after.count,member.count)
 })
}
// One closure per approved proof. liveNow supplies the active owner and
// generation, including an allowBusy read during the in-flight own RPC.
// No repeat request or receipt is accepted; server additionally consumes token.
export function createActiveSnapAuthority({reply,scope,sequence,liveNow}={}){
 if(typeof liveNow!=='function')return null
 const approved=acceptActiveSnapPreflight(reply,scope,liveNow(false),sequence)
 if(!approved)return null
 const command=parseActiveSnapConfirm({op:activeSnapOp,object:scope.object,revision:scope.revision,
  data:{...scope.metadata.command,sequence,proof:approved.proof,confirm:true}})
 if(!command)return null
 let sent=false,finished=false,cancelled=false
 const fresh=allowBusy=>sameActiveSnapScope(scope,captureActiveSnapScope(liveNow(allowBusy)))
 return Object.freeze({kind:'OBJECT_ACTIVE_SNAP',command,
  checkRequest:(op,data,object)=>{
   if(sent||finished)return false
   const next=parseActiveSnapConfirm({op,object,revision:scope.revision,data})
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
   // Freeze the originally approved token; do not reread a mutable reply.
   return parseActiveSnapCancel({object:scope.object,revision:scope.revision,sequence,proof:approved.proof})
  }})
}
