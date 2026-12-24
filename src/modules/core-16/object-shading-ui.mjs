// CORE16 object-level native shading, separate from edit-mode face shading.
// Never infer native flags from displayed normals or browser material style.
const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=30000
const name=n=>typeof n==='string'&&n.length>0&&n.length<=256
const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&
 Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k))
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const fingerprint=o=>[o.name,o.kind,o.collections,o.parent,o.hidden,o.viewportHidden,o.viewportGloballyHidden,o.renderHidden,o.selectableInView,o.editable,o.count]
function rows(state){
 const objects=state?.objects
 if(!Array.isArray(objects)||objects.some(o=>!o||!name(o.name))||new Set(objects.map(o=>o.name)).size!==objects.length)return null
 return objects
}
function nativeSelection(state,objects){
 const s=state?.objectSelection,names=new Set(objects?.map(o=>o.name))
 if(!s||!Array.isArray(s.selected)||new Set(s.selected).size!==s.selected.length||!s.selected.every(n=>names.has(n))||
    !(s.active===null||names.has(s.active)))return null
 return {selected:[...s.selected].sort(),active:s.active}
}
function shadeMetadata(mesh){
 const m=mesh?.objectShade
 if(!exact(m,['block','smoothCount','faceCount'])||m.block!==null||!count(m.faceCount)||m.faceCount===0||
    !count(m.smoothCount)||m.smoothCount>m.faceCount||!Array.isArray(mesh.count)||mesh.count.length!==3||
    !mesh.count.every(count)||mesh.count[2]!==m.faceCount)return null
 return m
}
function rawCage(mesh){
 return ['vertices','edges','faces'].every((key,i)=>Array.isArray(mesh?.[key])&&mesh[key].length===mesh.count[i])&&
  Array.isArray(mesh.tri)&&mesh.tri.length>0&&mesh.tri.length<=120000
}
export function captureObjectShadeScope(live){
 const {enabled,state,mesh,object,selection,display,epoch,workspace,camera,projection,generation}=live??{}
 const objects=rows(state),row=objects?.find(o=>o.name===object),native=nativeSelection(state,objects),meta=shadeMetadata(mesh)
 if(enabled!==true||state?.objectShadeEnabled!==true||display!=='object'||!name(object)||
    !selection||selection.active!==object||!Array.isArray(selection.selected)||selection.selected.length!==1||selection.selected[0]!==object||
    !row||row.kind!=='MESH'||row.editable!==true||row.hidden!==false||row.viewportHidden!==false||
    row.viewportGloballyHidden!==false||row.selectableInView!==true||!native||
    mesh!==state.mesh||mesh?.name!==object||mesh.editable!==true||mesh.objectHidden!==false||!meta||!rawCage(mesh)||
    !same(row.count,mesh.count)||!Number.isSafeInteger(state.revision)||state.revision<0||
    !name(state.scene)||!Number.isSafeInteger(state.frame)||!Number.isSafeInteger(epoch)||epoch<0||
    !Number.isSafeInteger(generation)||generation<0||![workspace,camera,projection].every(name))return null
 return Object.freeze({object,state,mesh,selection,revision:state.revision,scene:state.scene,frame:state.frame,
  epoch,workspace,camera,projection,generation,faceCount:meta.faceCount,smoothCount:meta.smoothCount,
  nativeSelection:Object.freeze({...native,selected:Object.freeze(native.selected)}),
  objects:JSON.stringify(objects.map(fingerprint))})
}
export function sameObjectShadeScope(a,b){
 return !!a&&!!b&&a.state===b.state&&a.mesh===b.mesh&&a.selection===b.selection&&
  ['object','revision','scene','frame','epoch','workspace','camera','projection','generation','faceCount','smoothCount','objects'].every(k=>a[k]===b[k])&&
  same(a.nativeSelection,b.nativeSelection)
}
export function objectShadeAllowed(scope,smooth){
 return !!scope&&typeof smooth==='boolean'&&scope.smoothCount!==(smooth?scope.faceCount:0)
}
export function objectShadeCommand(scope,live,smooth){
 if(!sameObjectShadeScope(scope,captureObjectShadeScope(live))||!objectShadeAllowed(scope,smooth))return null
 return {op:'object_shading',object:scope.object,data:{mode:'OBJECT',selected:[scope.object],smooth,keepSharpEdges:true}}
}
export function validObjectShadeReceipt(reply,scope,smooth){
 const n=reply?.objectShading,mesh=reply?.mesh,meta=shadeMetadata(mesh),objects=rows(reply)
 if(!scope||!objectShadeAllowed(scope,smooth)||reply?.objectShadeEnabled!==true||!meta||!objects||
    reply.revision!==scope.revision+1||reply.scene!==scope.scene||reply.frame!==scope.frame||
    mesh?.name!==scope.object||mesh.editable!==true||mesh.objectHidden!==false||!rawCage(mesh)||
    !exact(n,['kind','object','smooth','keepSharpEdges','faceCount','smoothBefore','smoothAfter'])||
    n.kind!=='OBJECT_SHADING'||n.object!==scope.object||n.smooth!==smooth||n.keepSharpEdges!==true||
    n.faceCount!==scope.faceCount||n.smoothBefore!==scope.smoothCount||n.smoothAfter!==(smooth?scope.faceCount:0)||
    meta.faceCount!==n.faceCount||meta.smoothCount!==n.smoothAfter||
    JSON.stringify(objects.map(fingerprint))!==scope.objects||!same(nativeSelection(reply,objects),scope.nativeSelection))return false
 // The backend verifies original geometry/attributes and archived selection.
 // The UI also rejects altered original cage, triangulation, object transforms
 // and hidden flags rather than accepting a synthetic geometry-changing receipt.
 for(const key of ['count','vertices','edges','faces','tri','hidden','matrix','position','rotation','scale','modifiers'])
  if(!same(mesh[key],scope.mesh[key]))return false
 // Native snapshot provides triangle corner normals on smooth meshes. Do not
 // generate or overwrite those normals client-side. Flat needs no custom data.
 if(smooth&&(!Array.isArray(mesh.triNormals)||mesh.triNormals.length!==mesh.tri.length||
    !mesh.triNormals.every(t=>Array.isArray(t)&&t.length===3&&t.every(v=>Array.isArray(v)&&v.length===3&&v.every(x=>typeof x==='number'&&Number.isFinite(x))))))return false
 if(!smooth&&Object.hasOwn(mesh,'triNormals'))return false
 return true
}
