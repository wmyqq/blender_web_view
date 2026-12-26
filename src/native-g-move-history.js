// Preserve only already-known direct pick history across an authenticated,
// verified ordinary edit-G translation of the exact original mesh.
const f=Math.fround
const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const bounded=p=>finitePoint(p)&&p.every(x=>Math.abs(x)<=10000)
const sameList=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const sameRows=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((r,i)=>sameList(r,b[i]))
const uniqueIds=ids=>Array.isArray(ids)&&new Set(ids).size===ids.length&&ids.every(i=>Number.isInteger(i)&&i>=0)

function originalSignature(mesh){
  const info=mesh?.elementIndexOverlay
  if(!mesh?.editable||mesh.objectHidden||mesh.meshWriteBlock!==null||
    !Array.isArray(mesh.modifiers)||mesh.modifiers.length||!Array.isArray(mesh.modifierInfo)||mesh.modifierInfo.length||
    !info||info.block||!Array.isArray(mesh.matrix)||mesh.matrix.length!==16||!mesh.matrix.every(Number.isFinite)||
    ![mesh.vertices,mesh.edges,mesh.faces,info.vertices,info.edges,info.faces].every(Array.isArray)||
    !sameList(mesh.count,[mesh.vertices.length,mesh.edges.length,mesh.faces.length])||
    info.vertices.length!==mesh.vertices.length||info.edges.length!==mesh.edges.length||info.faces.length!==mesh.faces.length)return null
  const hidden=mesh.hidden
  if(!hidden||!['v','e','f'].every((k,i)=>uniqueIds(hidden[k])&&hidden[k].every(id=>id<[mesh.vertices,mesh.edges,mesh.faces][i].length)))return null
  const hv=new Set(hidden.v),he=new Set(hidden.e),hf=new Set(hidden.f)
  const validV=v=>Number.isInteger(v)&&v>=0&&v<mesh.vertices.length
  if(!mesh.vertices.every(finitePoint)||
    !info.vertices.every((v,i)=>hv.has(i)?v===null:finitePoint(v)&&v.every((n,k)=>f(n)===n&&
      Math.abs(mesh.vertices[i][k]-n)<=5.0001e-8)))return null
  for(let i=0;i<mesh.edges.length;i++){
    const e=mesh.edges[i]
    if(!Array.isArray(e)||e.length!==2||!e.every(validV))return null
    if(he.has(i)||e.some(v=>hv.has(v))){if(info.edges[i]!==null)return null}
    else if(!sameList(info.edges[i],e))return null
  }
  for(let i=0;i<mesh.faces.length;i++){
    const face=mesh.faces[i],record=info.faces[i]
    if(!Array.isArray(face)||face.length<3||!face.every(validV))return null
    if(hf.has(i)||face.some(v=>hv.has(v))){if(record!==null)return null}
    else if(!Array.isArray(record)||record.length!==2||!sameList(record[0],face)||!finitePoint(record[1]))return null
  }
  return {vertices:info.vertices.map(v=>v===null?null:v.slice()),
    roundedVertices:mesh.vertices.map(v=>v.slice()),edges:mesh.edges.map(e=>e.slice()),faces:mesh.faces.map(e=>e.slice()),
    hidden:{v:hidden.v.slice(),e:hidden.e.slice(),f:hidden.f.slice()},matrix:mesh.matrix.slice()}
}
function editContext(live){
  return !!live&&live.display==='edit'&&['v','e','f'].includes(live.mode)&&!live.previewing&&!live.inCamera&&
    typeof live.object==='string'&&!!live.object&&live.mesh?.name===live.object&&
    live.activeObject===live.object&&sameList(live.objectIds,[live.object])&&
    Number.isSafeInteger(live.epoch)&&Number.isSafeInteger(live.revision)&&live.revision>=0
}
function sameSession(scope,live){
  return editContext(live)&&['epoch','workspace','object','mode','localTarget'].every(k=>scope[k]===live[k])&&
    sameList(scope.ids,live.ids)
}
export function captureGMoveHistory(live,origin,data){
  if(!editContext(live)||!origin||origin.kind!=='EDIT_G'||origin.mesh!==live.mesh||origin.mode!==live.mode||
    data?.mode!==live.mode||!uniqueIds(live.ids)||!live.ids.length||!sameList(origin.ids,live.ids)||
    !sameList(data.ids,live.ids)||!bounded(data.delta)||!data.delta.some(n=>f(n)!==0)||
    !uniqueIds(live.history)||!live.history.length||!live.history.every(i=>live.ids.includes(i)))return null
  const mesh=live.mesh,source=originalSignature(mesh)
  if(!source)return null
  const hidden=new Set(source.hidden[live.mode])
  const validV=i=>Number.isInteger(i)&&i>=0&&i<source.vertices.length&&source.vertices[i]!==null
  const domain=live.mode==='e'?source.edges:source.faces
  if(live.ids.some(i=>hidden.has(i)||(live.mode==='v'?!validV(i):!Array.isArray(domain[i])||!domain[i].every(validV))))return null
  const affected=[...new Set(live.mode==='v'?live.ids:live.ids.flatMap(i=>domain[i]))]
  if(!uniqueIds(origin.vertices)||origin.vertices.length!==affected.length||!affected.every(i=>origin.vertices.includes(i)))return null
  return {epoch:live.epoch,workspace:live.workspace,object:live.object,mode:live.mode,localTarget:live.localTarget,revision:live.revision,
    mesh,ids:live.ids.slice(),history:live.history.slice(),affected,delta:data.delta.slice(),source}
}
export function verifiedGMoveHistory(scope,live,result,data){
  if(!scope||!sameSession(scope,live)||live.revision!==scope.revision||live.mesh!==scope.mesh||
    !sameList(scope.history,live.history)||data?.mode!==scope.mode||!sameList(data.ids,scope.ids)||!sameList(data.delta,scope.delta)||
    result?.revision!==scope.revision+1||result.mesh?.name!==scope.object||!sameList(result.selected,scope.ids))return null
  const a=scope.source,b=originalSignature(result.mesh)
  if(!b||!sameRows(a.edges,b.edges)||!sameRows(a.faces,b.faces)||
    !sameList(a.matrix,b.matrix)||!['v','e','f'].every(k=>sameList(a.hidden[k],b.hidden[k]))||
    a.vertices.length!==b.vertices.length)return null
  const affected=new Set(scope.affected)
  let changed=false
  for(let i=0;i<a.vertices.length;i++){
    const original=a.vertices[i],next=b.vertices[i]
    if(original===null){
      if(next!==null||!sameList(a.roundedVertices[i],b.roundedVertices[i]))return null
      continue
    }
    const expect=affected.has(i)?original.map((v,k)=>f(v+f(scope.delta[k]))):original
    if(!sameList(expect,next)||!affected.has(i)&&!sameList(a.roundedVertices[i],b.roundedVertices[i]))return null
    if(affected.has(i)&&!sameList(original,next))changed=true
  }
  // Only the witnessed existing direct-pick order; never create an active
  // element from a bulk selection or a new/unknown geometry identity.
  return changed?scope.history.slice():null
}
export function canApplyGMoveHistory(scope,live,result,history){
  return !!scope&&sameSession(scope,live)&&live.revision===scope.revision+1&&
    live.mesh===result?.mesh&&sameList(result.selected,scope.ids)&&sameList(history,scope.history)&&
    Array.isArray(live.history)&&live.history.length===0
}
