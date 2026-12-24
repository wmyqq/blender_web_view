// Explicit native object deletion scope and exact receipt helpers.
// CORE13 remains zero-slot. CORE14 is a separately capability-gated proof and explicit
// Fake User choice; never fall back to ordinary material-bearing deletion.
const validName=n=>typeof n==='string'&&new TextEncoder().encode(n).length>0&&
 new TextEncoder().encode(n).length<=63&&[...n].every(c=>{const cp=c.codePointAt(0);return cp>=32&&cp!==127&&(cp<0xd800||cp>0xdfff)})
export const objectDeletePreservePolicy='PRESERVE_FAKE_USER'
const proofToken=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const exact=(v,names)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===names.length&&names.every(k=>Object.hasOwn(v,k))
const singleton=(selection,name)=>selection?.active===name&&Array.isArray(selection.selected)&&
 selection.selected.length===1&&selection.selected[0]===name
const rowFingerprint=row=>JSON.stringify([row.name,row.kind,row.collections,row.parent,row.hidden,row.viewportHidden,
 row.viewportGloballyHidden,row.renderHidden,row.selectableInView,row.count,row.editable])
// Blender sorts object names with Python Unicode code-point ordering rather
// than locale ordering or JavaScript UTF-16 code-unit ordering.
function compareNames(a,b){
 const x=[...a].map(c=>c.codePointAt(0)),y=[...b].map(c=>c.codePointAt(0))
 for(let i=0;i<Math.min(x.length,y.length);i++)if(x[i]!==y[i])return x[i]-y[i]
 return x.length-y.length
}
function rowsOf(state){
 const rows=state?.objects
 if(!Array.isArray(rows)||rows.some(o=>!o||!validName(o.name))||new Set(rows.map(o=>o.name)).size!==rows.length)return null
 return rows
}
function nativeSelection(state,rows){
 const native=state?.objectSelection,names=new Set(rows?.map(o=>o.name)??[])
 if(!native||!Array.isArray(native.selected)||new Set(native.selected).size!==native.selected.length||
    !native.selected.every(n=>names.has(n))||(native.active!==null&&!names.has(native.active)))return null
 return {selected:[...native.selected].sort(compareNames),active:native.active}
}
function equalNative(a,b){return !!a&&!!b&&a.active===b.active&&JSON.stringify(a.selected)===JSON.stringify(b.selected)}
export function captureObjectDeleteScope(live){
 const {enabled,materialPreserveEnabled,state,object,display,selection,mesh,workspace,epoch,generation,camera,projection}=live??{}
 const rows=rowsOf(state),row=rows?.find(o=>o.name===object),native=nativeSelection(state,rows)
 if(!native||enabled!==true||display!=='object'||!validName(object)||!singleton(selection,object)||
   !row||row.kind!=='MESH'||row.editable!==true||row.hidden!==false||row.selectableInView!==true||
   row.parent!==null||!Array.isArray(row.collections)||row.collections.length!==1||
   !validName(row.collections[0])||mesh!==state?.mesh||mesh?.name!==object||
   mesh.editable!==true||mesh.objectHidden===true||!Number.isSafeInteger(state.revision)||state.revision<0||
   !Number.isSafeInteger(epoch)||epoch<0||!Number.isSafeInteger(generation)||generation<0||
   typeof workspace!=='string')return null
 // This is only an eligibility hint from the live mesh snapshot; native
 // preflight independently proves exclusive owner/fake-user/origin/geometry.
 // With capability off retain the existing CORE13 refusal flow. With it on,
 // a known material-bearing cage can never open an ordinary delete route.
 let material=null
 const slots=mesh?.materialSlotInfo?.slots
 if(materialPreserveEnabled===true&&Array.isArray(slots)&&slots.length){
  if(slots.length!==1||slots[0]?.index!==0||slots[0].link!=='DATA'||
     !validName(slots[0].material?.name)||slots[0].material.origin!=='LOCAL'||
     slots[0].dataMaterialName!==slots[0].material.name)return null
  material=slots[0].material.name
 }
 const remaining=rows.filter(o=>o.name!==object)
 const nativeActive=native.active===object?null:native.active
 const expectedSelection=Object.freeze({active:nativeActive,selected:Object.freeze(native.selected.filter(n=>n!==object))})
 const expectedMesh=remaining.find(o=>o.name===nativeActive&&o.kind==='MESH')?.name??
   remaining.filter(o=>o.kind==='MESH').map(o=>o.name).sort(compareNames)[0]??null
 return Object.freeze({object,material,collection:row.collections[0],state,mesh,workspace,epoch,generation,camera,projection,revision:state.revision,
   scene:state.scene,frame:state.frame,
   nativeBefore:Object.freeze({active:native.active,selected:Object.freeze(native.selected)}),
   expectedSelection,expectedMesh,survivors:Object.freeze(remaining.map(rowFingerprint).sort())})
}
export function objectDeleteCommand(scope,live,confirmed){
 if(confirmed!==true||scope?.material!==null||!sameObjectDeleteScope(scope,captureObjectDeleteScope(live)))return null
 return {op:'delete_mesh_object',object:scope.object,data:{mode:'OBJECT',selected:[scope.object],confirm:true}}
}
export function validObjectDeleteReceipt(reply,scope){
 const r=reply?.objectDeletion,rows=rowsOf(reply),native=nativeSelection(reply,rows)
 if(!scope||!r||!rows||reply.revision!==scope.revision+1||reply.scene!==scope.scene||reply.frame!==scope.frame||
   r.object!==scope.object||r.collection!==scope.collection||!validName(r.data)||
   r.remainingObjectCount!==rows.length||rows.some(o=>o.name===scope.object)||
   (scope.material===null?Object.hasOwn(r,'material'):!validPreserveReceiptMaterial(r.material,scope.material))||
   JSON.stringify(rows.map(rowFingerprint).sort())!==JSON.stringify(scope.survivors)||
   !equalNative(native,scope.expectedSelection)||
   !Array.isArray(reply.selected)||reply.selected.length!==0||
   (scope.expectedMesh===null?reply.mesh!==null:reply.mesh?.name!==scope.expectedMesh))return false
 if(!Array.isArray(reply.context))return false
 const seen=new Set()
 return reply.context.every(o=>{
  const row=rows.find(r=>r.name===o?.name)
  if(!row||row.kind!==o.kind||o.name===scope.expectedMesh||seen.has(o.name))return false
  seen.add(o.name);return true
 })
}

// CORE14 capability is withheld when its independent or CORE13 global kill switch is set.
export function sameObjectDeleteScope(scope,now){
 return !!scope&&!!now&&scope.state===now.state&&scope.mesh===now.mesh&&
  ['object','material','collection','revision','workspace','epoch','generation','camera','projection'].every(k=>scope[k]===now[k])&&
  equalNative(scope.nativeBefore,now.nativeBefore)&&scope.expectedMesh===now.expectedMesh&&
  JSON.stringify(scope.survivors)===JSON.stringify(now.survivors)
}
export function objectDeletePreflightCommand(scope,live,sequence){
 if(!sameObjectDeleteScope(scope,captureObjectDeleteScope(live))||
    !Number.isSafeInteger(sequence)||sequence<1)return null
 return {object:scope.object,revision:scope.revision,sequence,selection:{mode:'OBJECT',selected:[scope.object]}}
}
export function validObjectDeletePreflight(reply,scope,sequence){
 if(!scope||!reply||reply.revision!==scope.revision||reply.sequence!==sequence||!validName(reply.data)||
    reply.object!==scope.object||reply.collection!==scope.collection||reply.remainingObjectCount!==scope.survivors.length||
    !Array.isArray(reply.count)||reply.count.length!==3||!reply.count.every(n=>Number.isSafeInteger(n)&&n>=0)||
    JSON.stringify(reply.count)!==JSON.stringify(scope.mesh.count)||reply.expectedMesh!==scope.expectedMesh||
    (scope.material===null?(Object.hasOwn(reply,'material')||Object.hasOwn(reply,'proof')):
      !validPreservePreflightMaterial(reply.material,scope.material)||!proofToken(reply.proof)))return false
 const rows=rowsOf(scope.state)?.filter(o=>o.name!==scope.object)
 return !!rows&&equalNative(nativeSelection({objectSelection:reply.nativeSelection},rows),scope.expectedSelection)
}
function validPreservePreflightMaterial(m,name){
 return exact(m,['name','users','fakeUser','realUsers','disposition'])&&m.name===name&&m.users===1&&
   m.fakeUser===false&&m.realUsers===1&&m.disposition===objectDeletePreservePolicy
}
function validPreserveReceiptMaterial(m,name){
 return exact(m,['name','disposition','fakeUser','retainedNow','realUsers','persistent'])&&m.name===name&&
   m.disposition===objectDeletePreservePolicy&&m.fakeUser===true&&m.retainedNow===true&&
   m.realUsers===0&&m.persistent===true
}
export function confirmedObjectDeleteCommand(scope,live,proof,sequence,confirmed){
 if(!validObjectDeletePreflight(proof,scope,sequence))return null
 if(scope.material===null)return objectDeleteCommand(scope,live,confirmed)
 // Distinct explicit consent: true/generic form submit cannot authorize this.
 if(confirmed!==objectDeletePreservePolicy||!sameObjectDeleteScope(scope,captureObjectDeleteScope(live)))return null
 return {op:'delete_mesh_object_preserve_material',object:scope.object,data:{mode:'OBJECT',selected:[scope.object],
    confirm:true,material:proof.material.name,materialDisposition:objectDeletePreservePolicy,sequence,proof:proof.proof}}
}
export function objectDeletePreserveCancelCommand(scope,proof,sequence){
 if(!scope?.material||!validObjectDeletePreflight(proof,scope,sequence))return null
 return {object:scope.object,revision:scope.revision,sequence,proof:proof.proof}
}
export function validObjectDeleteConfirmedReceipt(reply,scope,proof,sequence){
 return validObjectDeletePreflight(proof,scope,sequence)&&validObjectDeleteReceipt(reply,scope)&&
   reply.objectDeletion.data===proof.data
}
