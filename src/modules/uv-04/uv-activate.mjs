// UV-04 UI. The server also validates revision, object, exact from/to and scope.
export const UV_ACTIVATE_MAX_MAPS=64 // Match UV-01's native read metadata bound.
const encoder=new TextEncoder()
const badName=/[\u0000\ud800-\udfff]/u
const isMap=name=>typeof name==='string'&&name.length>0&&!badName.test(name)&&encoder.encode(name).length<=63
const safeIndex=value=>Number.isSafeInteger(value)&&value>=0
const fails=reason=>({scope:null,reason})

export function uvActivateEligibility(state,entry='CHOOSE'){
  if(!['VIEWER','CHOOSE'].includes(entry)||!state?.enabled||!safeIndex(state.epoch)||!safeIndex(state.revision)||
      typeof state.object!=='string'||!state.object||state.object.length>256||state.object.includes('\0')){
    return fails('当前状态不能切换原生活动 UV 图层。')
  }
  if(state.activateBlock)return fails(state.activateBlock)
  if(Array.isArray(state.maps)&&state.maps.length>UV_ACTIVATE_MAX_MAPS){
    return fails(`UV 图层数量超过 ${UV_ACTIVATE_MAX_MAPS} 个上限。`)
  }
  if(!Array.isArray(state.maps)||state.maps.some(name=>!isMap(name))||new Set(state.maps).size!==state.maps.length){
    return fails('未取得可验证的原生 UV 图层列表。')
  }
  if(!state.maps.length)return fails('当前网格没有 UV 图层。')
  if(!isMap(state.active)||!state.maps.includes(state.active))return fails('未取得原生活动编辑图层。')
  if(state.maps.length<2)return fails('当前只有一个 UV 图层，不需要切换。')
  if(typeof state.viewerOpen!=='boolean')return fails('无法确认当前 UV 查看状态。')
  const viewedMap=state.viewerOpen?state.viewedMap??null:null
  if(viewedMap!==null&&!state.maps.includes(viewedMap))return fails('当前查看的 UV 图层已变化，请重新读取。')
  if(entry==='VIEWER'){
    if(!state.viewerOpen||!viewedMap)return fails('请先选择要设为活动的 UV 图层。')
    if(viewedMap===state.active)return fails('当前浏览的图层已是原生活动编辑图层。')
  }
  return {reason:null,scope:Object.freeze({epoch:state.epoch,revision:state.revision,object:state.object,
    entry,viewerOpen:state.viewerOpen,viewedMap,maps:Object.freeze([...state.maps]),fromMap:state.active,
    target:entry==='VIEWER'?viewedMap:null})}
}

const scopeKeys=['epoch','revision','object','entry','viewerOpen','viewedMap','fromMap','target']
export function sameUvActivateScope(captured,current){
  return !!captured&&!!current&&scopeKeys.every(key=>captured[key]===current[key])&&Array.isArray(captured.maps)&&
    Array.isArray(current.maps)&&captured.maps.length===current.maps.length&&
    captured.maps.every((name,index)=>name===current.maps[index])
}

export function uvActivateTarget(scope,target){
  if(!scope||!['VIEWER','CHOOSE'].includes(scope.entry)||!Array.isArray(scope.maps)){
    return {valid:false,reason:'请重新打开切换命令。'}
  }
  if(!isMap(target)||!scope.maps.includes(target))return {valid:false,reason:'请选择一个现有的原生 UV 图层。'}
  if(target===scope.fromMap)return {valid:false,reason:'所选图层已经是活动编辑图层。'}
  if(scope.entry==='VIEWER'&&target!==scope.target)return {valid:false,reason:'目标与打开对话框时浏览的图层不一致。'}
  return {valid:true,reason:null}
}

export function uvActivateCommand(draft,currentState){
  if(!draft?.scope||draft.invalidated)return null
  const current=uvActivateEligibility(currentState,draft.scope.entry).scope
  if(!sameUvActivateScope(draft.scope,current)||!uvActivateTarget(current,draft.target).valid)return null
  return {op:'uv_activate',object:current.object,data:{uvMap:draft.target,fromMap:current.fromMap}}
}

// A user can revisit the same displayed name while a write is pending (ABA).
// A monotonic view-intent counter, separate from automatic GET sequencing,
// prevents a metadata write from replacing a newer explicit browse decision.
export function shouldFollowUvWrite(before,after,target){
  return !!before&&!!after&&Number.isSafeInteger(before.intent)&&before.intent===after.intent&&
    before.epoch===after.epoch&&before.object===after.object&&before.viewerOpen===after.viewerOpen&&
    Number.isSafeInteger(before.revision)&&after.revision===before.revision+1&&
    (before.viewedMap===after.viewedMap||after.viewedMap===target)&&
    after.active===target&&Array.isArray(after.maps)&&after.maps.includes(target)
}
