// Blender 5.3.1 VIEW3D_MT_edit_mesh_delete / mesh.delete enum order.
// Cross-domain selection flush, object deletion and unimplemented operators
// are intentionally NOT simulated by converting the current Web selection.
export const deleteRows=Object.freeze([
 ['vertices','顶点','Vertices','v','delete'],
 ['edges','边','Edges','e','delete'],
 ['faces','面','Faces','f','delete'],
 ['only_edges_faces','仅边和面','Only Edges & Faces','e','delete'],
 ['only_faces','仅面（保留边）','Only Faces','f','delete'],
 ['dissolve-vertices','溶解顶点','Dissolve Vertices','v','dissolve'],
 ['dissolve-edges','溶解边','Dissolve Edges','e','dissolve'],
 ['dissolve-faces','溶解面','Dissolve Faces','f','dissolve'],
 ['limited-dissolve','有限溶解','Limited Dissolve','f','limited'],
 ['collapse','塌陷边和面','Collapse Edges & Faces',null,null],
 ['edge-loops','删除边循环','Edge Loops','e','native-loop']
].map(([kind,label,english,domain,route])=>Object.freeze({kind,label,english,domain,route})))
export const actualDeleteActions=Object.freeze(deleteRows.filter(r=>r.route).map(r=>r.kind))
const channel={v:'vertices',e:'edges',f:'faces'}
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((id,i)=>id===b[i])
export function captureDeleteScope({enabled,mesh,object,revision,epoch,workspace,localTarget,objectSelection,mode,ids}){
 const elements=mesh?.[channel[mode]]
 if(!enabled||!mesh||mesh.name!==object||mesh.objectHidden||!Number.isSafeInteger(revision)||revision<0||
    !Object.hasOwn(channel,mode)||!Array.isArray(elements)||!Array.isArray(ids)||!ids.length||ids.length>30000||
    new Set(ids).size!==ids.length||ids.some(i=>!Number.isSafeInteger(i)||i<0||i>=elements.length)||
    ids.some(i=>(mesh.hidden?.[mode]??[]).includes(i)))return null
 return {mesh,object,revision,epoch,workspace,localTarget,objectSelection,mode,ids:[...ids]}
}
export function sameDeleteScope(a,b){
 return !!a&&!!b&&['mesh','object','revision','epoch','workspace','localTarget','objectSelection','mode'].every(k=>a[k]===b[k])&&same(a.ids,b.ids)
}
export function deleteAllowed(scope,{dissolveVertices=false,dissolveEdges=false,dissolveFaces=false,limitedDissolve=false,edgeLoops=false}={}){
 return scope?deleteRows.filter(row=>row.domain===scope.mode&&(row.route==='delete'||
   row.kind==='dissolve-vertices'&&dissolveVertices||row.kind==='dissolve-edges'&&dissolveEdges||row.kind==='dissolve-faces'&&dissolveFaces||
   row.kind==='limited-dissolve'&&limitedDissolve||row.kind==='edge-loops'&&edgeLoops)).map(r=>r.kind):[]
}
export function canOpenDeleteMenu(event,canvas){
 return !!event&&!!canvas&&event.target===canvas&&canvas.ownerDocument?.activeElement===canvas&&
  ['KeyX','Delete'].includes(event.code)&&!event.defaultPrevented&&!event.repeat&&!event.isComposing&&event.keyCode!==229&&
  !event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.shiftKey
}
export function stepDeleteRow(active,allowed,step){
 const rows=deleteRows.filter(r=>r.route&&allowed.includes(r.kind)).map(r=>r.kind)
 if(!rows.length)return null
 const i=rows.indexOf(active)
 return rows[i<0?(step<0?rows.length-1:0):(i+step+rows.length)%rows.length]
}
