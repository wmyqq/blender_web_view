// UV-02 UI draft only; server-side native preflight remains authoritative.
export const UV_UNWRAP_MAX_FACES = 2_000
export const UV_UNWRAP_MAX_SELECTED_LOOPS = 12_000
export const UV_UNWRAP_METHODS = Object.freeze([
  Object.freeze({value:'ANGLE_BASED',label:'基于角度（Angle Based）'}),
  Object.freeze({value:'CONFORMAL',label:'保角（Conformal）'}),
])

const encoder=new TextEncoder()
const exactName=(value,maxBytes)=>typeof value==='string'&&!!value&&!/[\u0000\ud800-\udfff]/u.test(value)
  &&encoder.encode(value).length<=maxBytes
const counter=value=>Number.isSafeInteger(value)&&value>=0
const fail=reason=>({reason,scope:null})

export function uvUnwrapEligibility(state) {
  if (!state||state.display!=='edit'||state.mode!=='f') return fail('请切换到编辑模式的面选择。')
  if (!state.enabled||!counter(state.epoch)||!counter(state.revision)||typeof state.object!=='string'||!state.object
      ||state.object.length>256||state.object.includes('\0')) return fail('当前状态不能写入 UV。')
  if (state.unwrapBlock) return fail(state.unwrapBlock)
  const active=state.uvInfo?.active
  if (state.uvInfo?.block!==null||!exactName(active,63)||!Array.isArray(state.uvInfo?.maps)||!state.uvInfo.maps.includes(active)) {
    return fail('当前原始网格没有可写的活动 UV 图层。')
  }
  if (typeof state.viewerOpen!=='boolean'||state.viewerOpen&&state.viewedMap!==active) {
    return fail('只可展开原生活动图层。请在查看器选择该图层，或关闭查看器后从 3D 视口展开。')
  }
  if (!Array.isArray(state.faces)||!Array.isArray(state.ids)||!state.ids.length) return fail('请先选择要展开的面。')
  if (state.ids.length>UV_UNWRAP_MAX_FACES) return fail(`每次最多展开 ${UV_UNWRAP_MAX_FACES} 个面。`)
  if (['v','e','f'].some(mode=>state.hidden?.[mode]?.length>0)) return fail('此版本不支持含隐藏元素的网格，请先显示所有网格元素。')
  const seen=new Set()
  let loops=0
  for(const id of state.ids){
    if(!Number.isInteger(id)||id<0||id>=state.faces.length||!Array.isArray(state.faces[id])||
       state.faces[id].length<3||seen.has(id)){
      return fail('选区包含隐藏或无效的原始面，请重新选择。')
    }
    seen.add(id)
    loops+=state.faces[id].length
    if(loops>UV_UNWRAP_MAX_SELECTED_LOOPS) return fail(`所选面的 UV 角点超过 ${UV_UNWRAP_MAX_SELECTED_LOOPS} 个上限。`)
  }
  const ids=Object.freeze([...seen].sort((a,b)=>a-b))
  return {reason:null,scope:Object.freeze({epoch:state.epoch,revision:state.revision,object:state.object,
    viewerOpen:state.viewerOpen,viewedMap:state.viewerOpen?state.viewedMap:null,uvMap:active,ids,loopCount:loops})}
}

const keys=['epoch','revision','object','viewerOpen','viewedMap','uvMap','loopCount']
export function sameUnwrapScope(captured,current) {
  return !!captured&&!!current&&keys.every(key=>captured[key]===current[key])
    &&Array.isArray(captured.ids)&&Array.isArray(current.ids)&&captured.ids.length===current.ids.length
    &&captured.ids.every((id,index)=>id===current.ids[index])
}

export function unwrapCommand({scope,method,invalidated=false}={}, currentState) {
  if (invalidated||!UV_UNWRAP_METHODS.some(item=>item.value===method)) return null
  const current=uvUnwrapEligibility(currentState).scope
  if(!sameUnwrapScope(scope,current))return null
  return {op:'uv_unwrap',object:current.object,revision:current.revision,
    data:{method,mode:'f',ids:[...current.ids],uvMap:current.uvMap}}
}
