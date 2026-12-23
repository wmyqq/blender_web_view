// Independent UV-06 candidate UI. No UV processing or native interaction in the browser.
export const UV_AVERAGE_MAX_FACES=2_000
export const UV_AVERAGE_MAX_LOOPS=12_000
const utf8=new TextEncoder()
const exactMap=name=>typeof name==='string'&&name.length>0&&!/[\u0000\ud800-\udfff]/u.test(name)&&utf8.encode(name).length<=63
const indexed=value=>Number.isSafeInteger(value)&&value>=0
const blocked=reason=>({reason,scope:null})

export function uvAverageScaleEligibility(state){
  if(!state?.enabled||!indexed(state.epoch)||!indexed(state.revision)||typeof state.object!=='string'||!state.object||
     state.object.length>256||state.object.includes('\0'))return blocked('当前状态不能统一活动 UV 岛比例。')
  if(state.averageBlock!==null)return blocked(state.averageBlock??'尚未取得统一活动 UV 岛比例的权限。')
  if(!Array.isArray(state.maps)||state.maps.length>64||state.maps.some(name=>!exactMap(name))||
     new Set(state.maps).size!==state.maps.length||!exactMap(state.active)||!state.maps.includes(state.active)){
    return blocked('当前网格没有可确认的原生活动 UV 图层。')
  }
  if(!indexed(state.faceCount)||state.faceCount<1||!indexed(state.loopCount)||state.loopCount<state.faceCount*3){
    return blocked('当前网格没有完整的原始面和 UV 角点。')
  }
  if(state.faceCount>UV_AVERAGE_MAX_FACES||state.loopCount>UV_AVERAGE_MAX_LOOPS){
    return blocked(`活动图层超过 ${UV_AVERAGE_MAX_FACES} 个面或 ${UV_AVERAGE_MAX_LOOPS} 个 UV 角点的上限。`)
  }
  if(['v','e','f'].some(mode=>state.hidden?.[mode]?.length>0)){
    return blocked('统一整层 UV 岛比例需要完整网格，请先显示全部网格元素。')
  }
  if(typeof state.viewerOpen!=='boolean'||state.viewerOpen&&state.viewedMap!==state.active){
    return blocked('只处理原生活动 UV 图层。请先查看活动图层，或关闭 UV 查看器再操作。')
  }
  return {reason:null,scope:Object.freeze({epoch:state.epoch,revision:state.revision,object:state.object,
    uvMap:state.active,maps:Object.freeze([...state.maps]),viewerOpen:state.viewerOpen,
    viewedMap:state.viewerOpen?state.viewedMap:null,faceCount:state.faceCount,loopCount:state.loopCount})}
}

const keys=['epoch','revision','object','uvMap','viewerOpen','viewedMap','faceCount','loopCount']
export function sameUvAverageScaleScope(captured,current){
  return !!captured&&!!current&&keys.every(key=>captured[key]===current[key])&&Array.isArray(captured.maps)&&
    Array.isArray(current.maps)&&captured.maps.length===current.maps.length&&captured.maps.every((name,i)=>name===current.maps[i])
}

export function uvAverageScaleCommand(draft,currentState){
  if(!draft?.scope||draft.invalidated)return null
  const current=uvAverageScaleEligibility(currentState).scope
  if(!sameUvAverageScaleScope(draft.scope,current))return null
  return {op:'uv_average',object:current.object,data:{uvMap:current.uvMap}}
}
