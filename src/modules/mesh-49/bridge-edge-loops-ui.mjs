// Browser input and receipt validation only. Blender performs all topology edits.
const domains=['v','e','f'], rows=['vertices','edges','faces']
const keys=['type','useMerge','mergeFactor','twistOffset','numberCuts','interpolation','smoothness','profileShapeFactor','profileShape']
const centralKeys=['object','mesh','mode','revision','epoch','generation','workspace']
const finite=x=>typeof x==='number'&&Number.isFinite(x)
const nonnegative=x=>Number.isSafeInteger(x)&&x>=0
const validSequence=x=>nonnegative(x)&&x>0
const hex64=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i])
const sorted=values=>[...values].sort((a,b)=>a-b)
const sameOptions=(a,b)=>!!a&&!!b&&Object.keys(a).length===keys.length&&keys.every(k=>Object.hasOwn(a,k)&&a[k]===b[k])
const point=v=>Array.isArray(v)&&v.length===3&&v.every(finite)
const meshCount=m=>rows.every(k=>Array.isArray(m?.[k]))?rows.map(k=>m[k].length):null
const idList=(ids,count)=>Array.isArray(ids)&&new Set(ids).size===ids.length&&ids.every(i=>nonnegative(i)&&i<count)
const numericText=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/
const toNumber=x=>typeof x==='string'&&numericText.test(x.trim())?Number(x):x
const labelPairs=(...pairs)=>Object.freeze(pairs.map(Object.freeze))
const contains=(opts,val)=>opts.some(([id])=>id===val)

// Blender 4.3.2 bpy.ops.mesh.bridge_edge_loops RNA. Use hard (not soft UI) limits.
export const BRIDGE_LOOP_TYPES=labelPairs(
 ['SINGLE','开放环 · Open Loop'],['CLOSED','闭合环 · Closed Loop'],['PAIRS','成对 · Loop Pairs'])
export const BRIDGE_INTERPOLATIONS=labelPairs(
 ['LINEAR','线性 · Linear'],['PATH','路径 · Blend Path'],['SURFACE','表面 · Blend Surface'])
export const BRIDGE_PROFILE_SHAPES=labelPairs(
 ['SMOOTH','平滑 · Smooth'],['SPHERE','球形 · Sphere'],['ROOT','根 · Root'],
 ['INVERSE_SQUARE','反平方 · Inverse Square'],['SHARP','锐化 · Sharp'],['LINEAR','线性 · Linear'])
export const BRIDGE_LIMITS=Object.freeze({
 mergeFactor:Object.freeze([0,1]),twistOffset:Object.freeze([-1000,1000]),numberCuts:Object.freeze([0,1000]),
 smoothness:Object.freeze([0,1000]),profileShapeFactor:Object.freeze([-1000,1000])
})
export const bridgeEdgeLoopsDefaults=()=>({
 type:'SINGLE',useMerge:false,mergeFactor:'0.5',twistOffset:'0',numberCuts:'0',interpolation:'PATH',smoothness:'1',
 profileShapeFactor:'0',profileShape:'SMOOTH'
})
export function bridgeEdgeLoopsOptions(draft){
 if(!draft||typeof draft.useMerge!=='boolean'||!contains(BRIDGE_LOOP_TYPES,draft.type)||
    !contains(BRIDGE_INTERPOLATIONS,draft.interpolation)||!contains(BRIDGE_PROFILE_SHAPES,draft.profileShape))return null
 const options={}
 for(const key of keys){
  if(!Object.hasOwn(BRIDGE_LIMITS,key)){options[key]=draft[key];continue}
  const n=toNumber(draft[key]),[min,max]=BRIDGE_LIMITS[key]
  if(!finite(n)||n<min||n>max||((key==='twistOffset'||key==='numberCuts')&&!Number.isSafeInteger(n)))return null
  options[key]=n===0?0:n
 }
 return options
}

export function captureBridgeEdgeLoopsScope(live){
 const {enabled,object,mesh,mode,ids,revision,epoch,generation,workspace}=live??{}
 const domain=domains.indexOf(mode),before=meshCount(mesh)
 if(enabled!==true||typeof object!=='string'||!object||mesh?.name!==object||mesh.bridgeEdgeLoopsBlock!==null||
    !nonnegative(revision)||!nonnegative(epoch)||!nonnegative(generation)||typeof workspace!=='string'||
    domain<0||!same(before,mesh.count)||!idList(ids,before[domain])||!ids.length)return null
 const hiddenIds=mesh.hidden?.[mode]??[]
 if(!idList(hiddenIds,before[domain]))return null
 const hidden=new Set(hiddenIds)
 if(ids.some(i=>hidden.has(i)))return null
 return {object,mesh,mode,ids:sorted(ids),revision,epoch,generation,workspace,before}
}
export function sameBridgeEdgeLoopsBase(a,b){
 return !!a&&!!b&&centralKeys.every(k=>Object.is(a[k],b[k]))&&same(a.ids,b.ids)&&same(a.before,b.before)
}
export function bridgeEdgeLoopsEligibility(live,draft){
 const scope=captureBridgeEdgeLoopsScope(live),options=bridgeEdgeLoopsOptions(draft)
 return scope&&options?{...scope,options}:null
}
export function sameBridgeEdgeLoopsScope(a,b){return sameBridgeEdgeLoopsBase(a,b)&&sameOptions(a.options,b.options)}
const body=s=>({mode:s.mode,ids:[...s.ids],...s.options})
export function bridgeEdgeLoopsPreviewCommand(scope,live,draft,sequence){
 return validSequence(sequence)&&sameBridgeEdgeLoopsScope(scope,bridgeEdgeLoopsEligibility(live,draft))?
  {object:scope.object,revision:scope.revision,sequence,bridge:body(scope)}:null
}
function validGeometry(result,count){
 return same(meshCount(result),count)&&result.vertices.every(point)&&
    result.edges.every(e=>Array.isArray(e)&&e.length===2&&idList(e,count[0]))&&
    result.faces.every(f=>Array.isArray(f)&&f.length>=3&&idList(f,count[0]))
}
function validFlags(flags,count){return !!flags&&domains.every((d,i)=>idList(flags[d],count[i]))}
function validResult(r,scope){
 if(!r||!scope||r.object!==scope.object||r.kind!=='BRIDGE_EDGE_LOOPS'||r.mode!==scope.mode||!hex64(r.signature)||
    !same(r.sourceIds,scope.ids)||!sameOptions(r.options,scope.options)||!same(r.before,scope.before)||
    !validGeometry(r,r.after)||!validFlags(r.hidden,r.after)||!validFlags(r.selectedDomains,r.after)||
    !same(r.selected,r.selectedDomains[scope.mode]))return false
 return domains.every(d=>{
  const hidden=new Set(r.hidden[d]);return r.selectedDomains[d].every(i=>!hidden.has(i))
 })
}
export function validBridgeEdgeLoopsPreview(r,scope,sequence){
 return !!r&&!!scope&&validSequence(sequence)&&r.revision===scope.revision&&r.sequence===sequence&&hex64(r.proof)&&validResult(r,scope)
}
// Retire an exact proof envelope even if returned topology is malformed/stale.
export function bridgeEdgeLoopsCancel(scope,r,sequence){
 return !!scope&&!!r&&r.object===scope.object&&r.revision===scope.revision&&validSequence(sequence)&&r.sequence===sequence&&hex64(r.proof)?
  {object:scope.object,revision:scope.revision,sequence,proof:r.proof}:null
}
export function bridgeEdgeLoopsCommand(scope,live,draft,r,sequence,confirmed){
 return confirmed===true&&sameBridgeEdgeLoopsScope(scope,bridgeEdgeLoopsEligibility(live,draft))&&validBridgeEdgeLoopsPreview(r,scope,sequence)?
  {op:'bridge_edge_loops_native',object:scope.object,data:{...body(scope),confirm:true,sequence,proof:r.proof}}:null
}
// Worker mesh snapshot rounds base coordinates; native operation receipt keeps higher precision.
const samePosition=(a,b)=>point(a)&&point(b)&&a.every((x,i)=>Math.abs(x-b[i])<=5.1001e-8)
const sameEdge=(a,b)=>same(a,b)||(a[0]===b[1]&&a[1]===b[0])
function sameFace(a,b){
 if(a.length!==b.length)return false
 const start=b.indexOf(a[0])
 return start>=0&&a.every((id,i)=>id===b[(start+i)%b.length])
}
export function validBridgeEdgeLoopsReceipt(reply,scope,preview,sequence){
 const r=reply?.bridgeEdgeLoops,m=reply?.mesh
 // Blender can remap native indices or produce small float drift between the
 // isolated preview and the write. The worker verifies both meshes' oriented
 // topology and attributes before saving, then attests the consumed preview.
 // Here validate that attestation and the actual saved mesh's own native indices.
 if(!validBridgeEdgeLoopsPreview(preview,scope,sequence)||!validResult(r,scope)||reply.revision!==scope.revision+1||
    r.previewSignature!==preview.signature||!same(r.after,preview.after)||m?.name!==scope.object||
    !same(m.count,r.after)||!same(reply.selected,r.selected)||!validGeometry(m,r.after)||!validFlags(m.hidden,r.after))return false
 return domains.every(d=>same(m.hidden[d],r.hidden[d]))&&m.vertices.every((v,i)=>samePosition(v,r.vertices[i]))&&
    m.edges.every((e,i)=>sameEdge(e,r.edges[i]))&&m.faces.every((f,i)=>sameFace(f,r.faces[i]))
}
export function bridgeEdgeLoopsOverlay(r){
 return {object:r.object,moves:r.selectedDomains.v.map(i=>[r.vertices[i],r.vertices[i]]),
  resultEdges:r.selectedDomains.e.map(i=>r.edges[i].map(v=>r.vertices[v]))}
}
