// Browser validation and display only. Blender performs the topology operation.
const domains=['v','e','f'], rows=['vertices','edges','faces']
const finite=x=>typeof x==='number'&&Number.isFinite(x)
const nonnegative=x=>Number.isSafeInteger(x)&&x>=0
const sequenceValid=x=>Number.isSafeInteger(x)&&x>0
const hex64=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i])
const sorted=values=>[...values].sort((a,b)=>a-b)
const keys=['cuts','smoothness','ngon','quadcorner','fractal','fractalAlongNormal','seed']
const sameOptions=(a,b)=>!!a&&!!b&&Object.keys(a).length===keys.length&&keys.every(k=>a[k]===b[k])
const point=v=>Array.isArray(v)&&v.length===3&&v.every(finite)
const meshCount=m=>rows.every(k=>Array.isArray(m?.[k]))?rows.map(k=>m[k].length):null
const idList=(ids,count)=>Array.isArray(ids)&&new Set(ids).size===ids.length&&ids.every(i=>nonnegative(i)&&i<count)
const numberText=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/
const readNumber=x=>typeof x==='string'&&numberText.test(x.trim())?Number(x):x
const inRange=(x,min,max)=>finite(x)&&x>=min&&x<=max

export const SUBDIVIDE_CORNERS=Object.freeze([
 Object.freeze(['INNERVERT','内点 · Inner Vert']),
 Object.freeze(['PATH','路径 · Path']),
 Object.freeze(['STRAIGHT_CUT','直切 · Straight Cut']),
 Object.freeze(['FAN','扇形 · Fan'])
])
export const SUBDIVIDE_LIMITS=Object.freeze({
 cuts:Object.freeze([1,100]),smoothness:Object.freeze([0,1000]),
 fractal:Object.freeze([0,1000000]),fractalAlongNormal:Object.freeze([0,1]),seed:Object.freeze([0,2147483647])
})
export const subdivideDefaults=()=>({
 cuts:'1',smoothness:'0',ngon:true,quadcorner:'STRAIGHT_CUT',fractal:'0',fractalAlongNormal:'0',seed:'0'
})
export function subdivideOptions(draft){
 if(!draft||typeof draft.ngon!=='boolean'||!SUBDIVIDE_CORNERS.some(([id])=>id===draft.quadcorner))return null
 const options={}
 for(const key of keys){
  if(key==='ngon'||key==='quadcorner'){options[key]=draft[key];continue}
  const n=readNumber(draft[key])
  if(!inRange(n,...SUBDIVIDE_LIMITS[key])||((key==='cuts'||key==='seed')&&!Number.isSafeInteger(n)))return null
  options[key]=n===0?0:n
 }
 return options
}

export function captureSubdivideScope(live){
 const {enabled,object,mesh,mode,ids,revision,epoch,generation,workspace}=live??{}
 const domain=domains.indexOf(mode),before=meshCount(mesh)
 if(enabled!==true||typeof object!=='string'||!object||mesh?.name!==object||mesh.subdivideMeshBlock!==null||
    !nonnegative(revision)||!nonnegative(epoch)||!nonnegative(generation)||typeof workspace!=='string'||
    domain<0||!same(before,mesh.count)||!idList(ids,before[domain])||!ids.length)return null
 const hiddenIds=mesh.hidden?.[mode]??[]
 if(!idList(hiddenIds,before[domain]))return null
 const hidden=new Set(hiddenIds)
 if(ids.some(i=>hidden.has(i)))return null
 return {object,mesh,mode,ids:[...ids],revision,epoch,generation,workspace,before}
}
export function sameSubdivideBase(a,b){
 return !!a&&!!b&&['object','mesh','mode','revision','epoch','generation','workspace'].every(k=>Object.is(a[k],b[k]))&&same(a.ids,b.ids)
}
export function subdivideEligibility(live,draft){
 const scope=captureSubdivideScope(live),options=subdivideOptions(draft)
 return scope&&options?{...scope,options}:null
}
export function sameSubdivideScope(a,b){return sameSubdivideBase(a,b)&&sameOptions(a.options,b.options)}
const body=s=>({mode:s.mode,ids:sorted(s.ids),...s.options})
export function subdividePreviewCommand(s,live,draft,sequence){
 return sequenceValid(sequence)&&sameSubdivideScope(s,subdivideEligibility(live,draft))?
  {object:s.object,revision:s.revision,sequence,subdivide:body(s)}:null
}
function validateGeometry(r,count){
 const actual=meshCount(r)
 return same(actual,count)&&r.vertices.every(point)&&r.edges.every(e=>e?.length===2&&idList(e,count[0]))&&
  r.faces.every(f=>f?.length>=3&&idList(f,count[0]))
}
function flagsValid(flags,count){
 return !!flags&&domains.every((d,i)=>idList(flags[d],count[i]))
}
function resultValid(r,s){
 if(!r||!s||r.object!==s.object||r.kind!=='SUBDIVIDE_MESH'||r.mode!==s.mode||!hex64(r.signature)||
    !same(r.sourceIds,sorted(s.ids))||!sameOptions(r.options,s.options)||!same(r.before,s.before)||
    !validateGeometry(r,r.after)||r.after[0]<=r.before[0]||r.after[1]<=r.before[1]||!flagsValid(r.hidden,r.after)||!flagsValid(r.selectedDomains,r.after)||
    !same(r.selected,r.selectedDomains[s.mode]))return false
 return domains.every(d=>{
  const hidden=new Set(r.hidden[d]);return r.selectedDomains[d].every(i=>!hidden.has(i))
 })
}
export function validSubdividePreview(r,s,sequence){
 return !!r&&!!s&&sequenceValid(sequence)&&r.revision===s.revision&&r.sequence===sequence&&hex64(r.proof)&&resultValid(r,s)
}
// Exact authenticated envelope can be retired even if its geometry is rejected.
export function subdivideCancel(s,r,sequence){
 return !!s&&!!r&&r.object===s.object&&r.revision===s.revision&&sequenceValid(sequence)&&r.sequence===sequence&&hex64(r.proof)?
  {object:s.object,revision:s.revision,sequence,proof:r.proof}:null
}
export function subdivideCommand(s,live,draft,r,sequence,confirmed){
 return confirmed===true&&sameSubdivideScope(s,subdivideEligibility(live,draft))&&validSubdividePreview(r,s,sequence)?
  {op:'subdivide_mesh',object:s.object,data:{...body(s),confirm:true,sequence,proof:r.proof}}:null
}
const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const samePosition=(a,b)=>point(a)&&point(b)&&a.every((x,i)=>Math.abs(x-b[i])<=5.1001e-8)
const sameEdge=(a,b)=>a.length===2&&b.length===2&&(same(a,b)||(a[0]===b[1]&&a[1]===b[0]))
function sameFace(a,b){
 if(a.length!==b.length)return false
 const start=b.indexOf(a[0])
 return start>=0&&a.every((id,i)=>id===b[(start+i)%b.length])
}
export function validSubdivideReceipt(reply,s,preview,sequence){
 const r=reply?.subdivideMesh,m=reply?.mesh
 if(!validSubdividePreview(preview,s,sequence)||!resultValid(r,s)||reply.revision!==s.revision+1||m?.name!==s.object||
    !same(m.count,r.after)||!same(reply.selected,r.selected)||!validateGeometry(m,r.after)||!flagsValid(m.hidden,r.after))return false
 return ['signature','after','vertices','edges','faces','selected','hidden','selectedDomains'].every(k=>{
  if(k==='hidden'||k==='selectedDomains')return domains.every(d=>same(r[k][d],preview[k][d]))
  return exact(r[k],preview[k])
 })&&domains.every(d=>same(m.hidden[d],r.hidden[d]))&&m.vertices.every((v,i)=>samePosition(v,r.vertices[i]))&&
    m.edges.every((e,i)=>sameEdge(e,r.edges[i]))&&m.faces.every((f,i)=>sameFace(f,r.faces[i]))
}
export function subdivideOverlay(r){
 return {object:r.object,moves:r.selectedDomains.v.map(i=>[r.vertices[i],r.vertices[i]]),
  resultEdges:r.selectedDomains.e.map(i=>r.edges[i].map(v=>r.vertices[v]))}
}
