/** Native Blender M: mesh.merge enum, separator, mesh.remove_doubles.
 * Collapse is a different island operation, not an alias for Center.
 * Blender Link currently exposes the certified vertex-only subset.
 */
export const mergeRows=Object.freeze([
 ['FIRST','到首选点','At First'],['LAST','到末选点','At Last'],
 ['CENTER','到中心','At Center'],['CURSOR','到 3D 游标','At Cursor'],
 ['COLLAPSE','塌陷独立线链','Collapse'],['DISTANCE','按距离','By Distance']
].map(([kind,label,english])=>Object.freeze({kind,label,english})))
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((id,i)=>id===b[i])
const orderKind=kind=>kind==='FIRST'||kind==='LAST'
export function captureMergeScope({enabled,mesh,object,revision,epoch,workspace,localTarget,objectSelection,ids,manual}){
 if(!enabled||!mesh||mesh.name!==object||mesh.objectHidden||!Number.isSafeInteger(revision)||revision<0||!Array.isArray(ids)||ids.length<2||ids.length>2000||
   !Array.isArray(mesh.vertices)||!Array.isArray(mesh.edges)||!Array.isArray(mesh.faces)||
   new Set(ids).size!==ids.length||ids.some(id=>!Number.isSafeInteger(id)||id<0||id>=mesh.vertices.length))return null
 // The native worker rejects a selected vertex touching a hidden edge/face too.
 const set=new Set(ids),hidden=mesh.hidden??{}
 if((hidden.v??[]).some(id=>set.has(id))||
    (hidden.e??[]).some(id=>mesh.edges[id]?.some(v=>set.has(v)))||
    (hidden.f??[]).some(id=>mesh.faces[id]?.some(v=>set.has(v))))return null
 const order=same(manual,ids)?[...manual]:null
 return {mesh,object,revision,epoch,workspace,localTarget,objectSelection,ids:[...ids],order}
}
export function sameMergeScope(a,b){
 return !!a&&!!b&&['mesh','object','revision','epoch','workspace','localTarget','objectSelection'].every(k=>a[k]===b[k])&&
   same(a.ids,b.ids)&&(a.order===null&&b.order===null||same(a.order,b.order))
}
export function mergeAllowed(scope,{collapse=false}={}){
 return scope?mergeRows.filter(row=>(row.kind!=='COLLAPSE'||collapse===true)&&(!orderKind(row.kind)||scope.order!==null)).map(row=>row.kind):[]
}
export function canOpenMergeMenu(event,canvas){
 return !!event&&!!canvas&&event.target===canvas&&canvas.ownerDocument?.activeElement===canvas&&
  event.code==='KeyM'&&!event.defaultPrevented&&!event.repeat&&!event.isComposing&&event.keyCode!==229&&
  !event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.shiftKey
}
export function stepMergeRow(active,allowed,step){
 const rows=mergeRows.filter(r=>allowed.includes(r.kind)).map(r=>r.kind)
 if(!rows.length)return null
 const i=rows.indexOf(active)
 return rows[i<0?(step<0?rows.length-1:0):(i+step+rows.length)%rows.length]
}
