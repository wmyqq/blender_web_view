const channels={v:'vertices',e:'edges',f:'faces'}
const pair=(a,b)=>a<b?a+':'+b:b+':'+a
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max
const sameIds=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
export const checkerDefaults=()=>({skip:'1',nth:'1',offset:'0'})
const disabled=reason=>({scope:null,reason})
const pathReason='需选择 2–256 个元素组成的一条相连、无分叉的开放链。'

function isOpenPath(mesh,mode,ids){
  const neighbors=new Map(ids.map(id=>[id,new Set()]))
  const hiddenV=new Set(mesh.hidden?.v??[]),hiddenE=new Set(mesh.hidden?.e??[])
  const link=(a,b)=>{
    if(a===b||neighbors.get(a).has(b))return false
    neighbors.get(a).add(b);neighbors.get(b).add(a)
    return neighbors.get(a).size<=2&&neighbors.get(b).size<=2
  }
  if(mode==='v'){
    for(let i=0;i<mesh.edges.length;i++){
      const [a,b]=mesh.edges[i]
      if(neighbors.has(a)&&neighbors.has(b)&&(hiddenE.has(i)||!link(a,b)))return false
    }
  }else if(mode==='e'){
    const owners=new Map()
    for(const id of ids)for(const v of mesh.edges[id]){
      if(hiddenV.has(v))return false
      let prev=owners.get(v)
      if(prev===undefined)owners.set(v,id)
      else if(prev===null||!link(id,prev))return false
      else owners.set(v,null)
    }
  }else{
    const unique=new Map()
    for(const id of ids){
      const face=mesh.faces[id]
      if(face.length<3||new Set(face).size!==face.length||face.some(v=>hiddenV.has(v)))return false
      for(let j=0;j<face.length;j++){
        const k=pair(face[j],face[(j+1)%face.length]),prev=unique.get(k)
        if(prev===undefined)unique.set(k,id)
        else if(prev===null||!link(id,prev))return false
        else unique.set(k,null)
      }
    }
    // A non-manifold or hidden shared edge is ambiguous for the native walker.
    for(let i=0;i<mesh.edges.length;i++)if(hiddenE.has(i)&&unique.has(pair(...mesh.edges[i])))return false
    const count=new Map()
    let loops=0
    for(const face of mesh.faces){
      loops+=face.length
      if(loops>40000)return false
      for(let j=0;j<face.length;j++){
        const k=pair(face[j],face[(j+1)%face.length])
        if(!unique.has(k))continue
        const n=(count.get(k)??0)+1
        if(n>2)return false
        count.set(k,n)
      }
    }
  }
  const ends=ids.filter(i=>neighbors.get(i).size===1)
  if(ends.length!==2||ids.some(i=>!neighbors.get(i).size))return false
  const stack=[ends[0]],seen=new Set()
  while(stack.length){
    const i=stack.pop()
    if(!seen.has(i)){seen.add(i);stack.push(...neighbors.get(i))}
  }
  return seen.size===ids.length
}
export function checkerEligibility(live){
  const {enabled,mode,mesh,object,revision,epoch,workspace,active,ids}=live??{}
  if(!enabled||!Object.hasOwn(channels,mode)||typeof object!=='string'||!object||mesh?.name!==object||mesh?.objectHidden||
     !integer(revision,0,Number.MAX_SAFE_INTEGER)||!integer(epoch,0,Number.MAX_SAFE_INTEGER)||typeof workspace!=='string')
    return disabled('需在可编辑原始网格的编辑模式操作。')
  if(!Object.values(channels).every(key=>Array.isArray(mesh[key])&&mesh[key].length<=10000))
    return disabled('原始网格超过选区检查上限。')
  const hidden=new Set(mesh.hidden?.[mode]??[])
  if(!Array.isArray(ids)||ids.length<2||ids.length>256||new Set(ids).size!==ids.length||
     ids.some(i=>!integer(i,0,mesh[channels[mode]].length-1)||hidden.has(i)))
    return disabled(pathReason)
  if(!ids.includes(active))return disabled('需要活动元素：请最后一次手动点选链上的起点。')
  if(!isOpenPath(mesh,mode,ids))return disabled(pathReason)
  return {scope:{mode,object,revision,epoch,workspace,active,ids:[...ids]},reason:null}
}
export function sameCheckerScope(a,b){
  return !!(a&&b&&a.mode===b.mode&&a.object===b.object&&a.revision===b.revision&&a.epoch===b.epoch&&
    a.workspace===b.workspace&&a.active===b.active&&sameIds(a.ids,b.ids))
}
export function checkerParams(draft){
  if(!draft||!['skip','nth','offset'].every(k=>typeof draft[k]==='string'&&/^[+-]?\d{1,4}$/.test(draft[k].trim())))return null
  const skip=Number(draft.skip),nth=Number(draft.nth),offset=Number(draft.offset)||0
  return integer(skip,1,64)&&integer(nth,1,64)&&integer(offset,-128,128)?{skip,nth,offset}:null
}
export function checkerRequest(scope,current,draft){
  const params=checkerParams(draft)
  return params&&sameCheckerScope(scope,current)?{object:scope.object,revision:scope.revision,
    selection:{mode:scope.mode,ids:[...scope.ids],active:scope.active,...params}}:null
}
export function validCheckerReply(reply,request){
  const {object,revision,selection:s}=request
  if(!reply||reply.object!==object||reply.revision!==revision||reply.mode!==s.mode||reply.seed!==s.active||
     !['skip','nth','offset'].every(k=>reply[k]===s[k])||!Array.isArray(reply.ids)||reply.ids.length>s.ids.length)
    return false
  const allowed=new Set(s.ids)
  return reply.ids.every((id,i)=>allowed.has(id)&&(i===0||id>reply.ids[i-1]))&&
    reply.active===(reply.ids.includes(s.active)?s.active:null)
}
