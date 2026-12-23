/** MAT-08: browser-only face selection from one exact native material slot. */
export const MATERIAL_SELECTION_MAX_FACES=30_000
export const MATERIAL_SELECTION_MAX_VERTICES=30_000
export const MATERIAL_SELECTION_MAX_EDGES=30_000
const integer=n=>Number.isSafeInteger(n)&&n>=0
const valid=(n,count)=>integer(n)&&n<count
const exactName=n=>typeof n==='string'&&n.length>0&&n.length<=256&&!n.includes('\0')
const actionOk=a=>a==='SELECT'||a==='DESELECT'
const reject=reason=>({scope:null,reason})
const slotKey=s=>JSON.stringify([s.index,s.link,s.material?.name??null,s.material?.origin??null,s.dataMaterialName])

function validSet(ids,count,allow=()=>true){
  if(!Array.isArray(ids)||ids.length>count)return null
  const out=new Set()
  for(const id of ids){
    if(!valid(id,count)||out.has(id)||!allow(id))return null
    out.add(id)
  }
  return out
}

export function materialSlotSelectionEligibility(state,readMaterialSlots){
  if(!state||typeof readMaterialSlots!=='function')return reject('尚未读取原生材质槽。')
  if(state.display!=='edit'||state.mode!=='f')return reject('请切换到编辑模式的面选择。')
  if(state.enabled!==true||!integer(state.epoch)||!integer(state.revision)||!exactName(state.object))
    return reject(state.disabledReason||'当前网格不能按材质槽选面。')
  if(state.selectBlock!==null)
    return reject(typeof state.selectBlock==='string'&&state.selectBlock?state.selectBlock:'尚未取得按槽选面权限。')
  const table=readMaterialSlots(state.info)
  if(table.block)return reject(table.block)
  const slot=table.activeIndex===null?null:table.slots[table.activeIndex]
  if(!slot)return reject('当前没有可读的原生活动材质槽。')
  const f=state.faces?.length,v=state.vertexCount,e=state.edges?.length
  if(!Array.isArray(state.faces)||!Array.isArray(state.edges)||!integer(v)||
    f>MATERIAL_SELECTION_MAX_FACES||v>MATERIAL_SELECTION_MAX_VERTICES||e>MATERIAL_SELECTION_MAX_EDGES)
    return reject('原始网格未就绪或超过按槽选面上限。')
  const hv=validSet(state.hidden?.v,v),he=validSet(state.hidden?.e,e),hf=validSet(state.hidden?.f,f)
  if(!hv||!he||!hf)return reject('原始网格的隐藏范围无效。')
  const selected=validSet(state.selectedIds,f,id=>!hf.has(id)&&Array.isArray(state.faces[id]))
  if(!selected)return reject('当前选区包含隐藏、重复或无效的原始面。')
  const history=validSet(state.history,f,id=>selected.has(id))
  if(!history)return reject('当前直接点击历史无效，请重新选面。')
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,
    index:slot.index,slotSignature:slotKey(slot),faceCount:f,
    mode:'f',selected:Object.freeze([...selected]),history:Object.freeze([...history]),
  })}
}

const fields=['epoch','revision','object','index','slotSignature','faceCount','mode']
function sameIds(a,b){
  if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)return false
  for(let i=0;i<a.length;i++)if(!integer(a[i])||a[i]!==b[i])return false
  return true
}
export function sameMaterialSlotSelectionScope(a,b){
  return !!a&&!!b&&fields.every(k=>a[k]===b[k])&&sameIds(a.selected,b.selected)&&sameIds(a.history,b.history)
}

export function captureMaterialSlotSelection(scope,action){
  return scope&&actionOk(action)?Object.freeze({scope,action}):null
}

const pair=(a,b)=>integer(a)&&integer(b)&&a!==b?(a<b?a+':'+b:b+':'+a):null

// Browser does not have polygon loop.edge_index. Reject definite adjacency,
// but leave ambiguous duplicate endpoint pairs to the authoritative worker.
function validMatchingFaces(state,ids,count){
  const hF=new Set(state.hidden.f),hV=new Set(state.hidden.v)
  let prior=-1
  const affected=new Set(),hiddenPairs=new Set()
  if(state.hidden.e.length){
    for(const edgeId of state.hidden.e){
      const edge=state.edges[edgeId]
      const key=Array.isArray(edge)&&edge.length===2?pair(edge[0],edge[1]):null
      if(key!==null)hiddenPairs.add(key)
    }
  }
  for(const id of ids){
    if(!valid(id,count)||id<=prior||hF.has(id))return false
    prior=id
    const face=state.faces[id]
    if(!Array.isArray(face)||face.length<3)return false
    for(let i=0;i<face.length;i++){
      const v=face[i]
      if(!valid(v,state.vertexCount)||hV.has(v))return false
      if(hiddenPairs.size){
        const key=pair(v,face[(i+1)%face.length])
        if(hiddenPairs.has(key))affected.add(key)
      }
    }
  }
  if(affected.size){
    const counts=new Map([...affected].map(k=>[k,0]))
    let complete=true
    for(const edge of state.edges){
      const key=Array.isArray(edge)&&edge.length===2?pair(edge[0],edge[1]):null
      if(key===null){complete=false;continue}
      if(counts.has(key))counts.set(key,counts.get(key)+1)
    }
    if(complete&&[...counts.values()].some(n=>n===1))return false
  }
  return true
}

export function applyMaterialSlotSelectionIntent(intent,reply,state,readMaterialSlots){
  const live=materialSlotSelectionEligibility(state,readMaterialSlots).scope
  if(!actionOk(intent?.action)||!sameMaterialSlotSelectionScope(intent.scope,live))return null
  const response=reply?.ids
  if(!reply||reply.object!==live.object||reply.revision!==live.revision||
    reply.index!==live.index||reply.faceCount!==live.faceCount||
    !Array.isArray(response)||response.length>live.faceCount||
    !validMatchingFaces(state,response,live.faceCount))return null
  const prior=new Set(live.selected),matches=new Set(response)
  const next=intent.action==='SELECT'
    ? [...live.selected,...response.filter(id=>!prior.has(id))]
    : live.selected.filter(id=>!matches.has(id))
  const kept=new Set(next)
  // Only an existing, still-selected direct pick may remain active. A bulk
  // addition is never equivalent to one or more point-and-click picks.
  return {action:intent.action,index:live.index,matched:response.length,
    changed:Math.abs(next.length-live.selected.length),selected:next,
    history:live.history.filter(id=>kept.has(id))}
}

export function materialSlotSelectionUrl(scope){
  const params=new URLSearchParams({object:scope.object,revision:String(scope.revision),index:String(scope.index)})
  return '/api/material-slot-faces?'+params
}

/**
 * Stateless transport injected from App. Call invalidate() from a flush:sync
 * reactive watcher on selection/context changes, including away-and-back
 * ABA. No optimistic updates and no POST or project writes.
 */
export function createMaterialSlotSelectionReader({getState,readMaterialSlots,read,onResult,onPending,onError}){
  let generation=0,pending=null
  function invalidate(){
    generation++
    if(pending){
      const old=pending;pending=null
      old.abort()
      onPending?.(null)
    }
  }
  async function run(intent){
    const live=materialSlotSelectionEligibility(getState(),readMaterialSlots).scope
    if(!actionOk(intent?.action)||!sameMaterialSlotSelectionScope(intent.scope,live))return false
    invalidate()
    const mine=generation,ctrl=new AbortController()
    pending=ctrl
    onPending?.({action:intent.action,index:live.index})
    const current=()=>pending===ctrl&&generation===mine&&!ctrl.signal.aborted&&
      sameMaterialSlotSelectionScope(live,materialSlotSelectionEligibility(getState(),readMaterialSlots).scope)
    const clear=()=>{if(pending===ctrl){pending=null;onPending?.(null)}}
    try{
      const reply=await read(live,ctrl.signal)
      if(!current())return false
      const applied=applyMaterialSlotSelectionIntent(intent,reply,getState(),readMaterialSlots)
      if(!applied){
        clear()
        onError?.('材质槽选面响应与当前原始网格不匹配，未改变选区。')
        return false
      }
      clear()
      onResult?.(applied)
      return true
    }catch(e){
      if(current()){
        clear()
        onError?.('按材质槽选面失败：'+(e?.message||'连接失败')+'。选区未改变。')
      }
      return false
    }finally{clear()}
  }
  return {run,invalidate}
}
