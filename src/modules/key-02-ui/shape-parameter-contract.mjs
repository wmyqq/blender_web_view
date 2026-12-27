const numeric=v=>typeof v==='number'&&Number.isFinite(v)&&v>=-10&&v<=10
const f=Math.fround
const equalList=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>
  Array.isArray(x)&&Array.isArray(b[i])&&x.length===b[i].length&&x.every((v,j)=>v===b[i][j]))
export function shapeEvaluationMatches(reply,scope,mesh){
  return reply?.object===scope.object&&reply?.revision===scope.revision&&mesh?.name===scope.object&&
    Array.isArray(reply.positions)&&Array.isArray(mesh.vertices)&&reply.positions.length===mesh.vertices.length&&
    reply.positions.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))&&
    equalList(reply.edges,mesh.edges)&&equalList(reply.faces,mesh.faces)
}
export function parameterDraft(row){
  return {key:row.name,value:String(row.value),sliderMin:String(row.sliderMin),sliderMax:String(row.sliderMax),
    relativeKey:row.relativeKey??'',mute:row.mute}
}
export function buildParameterPatch(info,draft){
  if(!info?.editable||!info.useRelative||!draft||!Array.isArray(info.keys))return null
  const row=info.keys.find(k=>k.name===draft.key)
  if(!row||row.isBasis||typeof draft.mute!=='boolean')return null
  const nums={}
  for(const key of ['value','sliderMin','sliderMax']){
    if(!['string','number'].includes(typeof draft[key])||String(draft[key]).trim()===''||!numeric(Number(draft[key])))return null
    nums[key]=f(Number(draft[key]))
  }
  const {value,sliderMin:lo,sliderMax:hi}=nums
  if(lo>f(hi-.001)||hi<f(lo+.001))return null
  if(value!==row.value&&(value<lo||value>hi))return null
  if(!info.keys.some(k=>k.name===draft.relativeKey)||draft.relativeKey===row.name)return null
  // Relative-key graphs must terminate at native Basis; never infer identity from name "Basis".
  const visited=new Set([row.name]);let target=draft.relativeKey
  while(target!==info.basis){
    if(visited.has(target))return null
    visited.add(target);target=info.keys.find(k=>k.name===target)?.relativeKey
    if(typeof target!=='string')return null
  }
  const patch={key:row.name}
  for(const k of ['value','sliderMin','sliderMax'])if(nums[k]!==row[k])patch[k]=nums[k]
  if(draft.relativeKey!==row.relativeKey)patch.relativeKey=draft.relativeKey
  if(draft.mute!==row.mute)patch.mute=draft.mute
  return Object.keys(patch).length>1?patch:null
}
