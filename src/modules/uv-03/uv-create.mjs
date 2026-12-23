// UV-03 UI. Native validates the archived object and map again.
export const UV_CREATE_MAX_MAPS=8
export const UV_CREATE_MAX_NAME_BYTES=63
export const UV_CREATE_METHODS=Object.freeze([
  Object.freeze({value:'EMPTY',label:'空白图层（Empty）'}),
  Object.freeze({value:'COPY_ACTIVE',label:'复制活动 UV 坐标（Copy Active）'}),
])

const utf8=new TextEncoder()
const integer=value=>Number.isSafeInteger(value)&&value>=0
const fails=reason=>({reason,scope:null})
const badSourceName=/[\u0000\ud800-\udfff]/u
const badNewName=/[\u0000-\u001f\u007f-\u009f\ud800-\udfff]/u
const reservedPrefix=name=>typeof name==='string'&&/^\.(?:pn|vs|es)\./.test(name)
const isExactMap=(name)=>typeof name==='string'&&name.length>0&&!badSourceName.test(name)
  &&utf8.encode(name).length<=UV_CREATE_MAX_NAME_BYTES

export function uvCreateName(name,maps=[]){
  const bytes=typeof name==='string'?utf8.encode(name).length:0
  if(typeof name!=='string'||!name.trim())return {bytes,error:'请输入 UV 图层名称。'}
  if(badNewName.test(name))return {bytes,error:'名称不能包含控制字符或无效 Unicode 字符。'}
  if(name!==name.trim())return {bytes,error:'名称首尾不能有空白，请手动去掉。'}
  if(reservedPrefix(name))return {bytes,error:'名称不能以 .pn.、.vs. 或 .es. 开头，这些前缀保留给 Blender 的 UV 标记。'}
  if(bytes>UV_CREATE_MAX_NAME_BYTES)return {bytes,error:`名称最多 ${UV_CREATE_MAX_NAME_BYTES} 个 UTF-8 字节。`}
  if(Array.isArray(maps)&&maps.includes(name))return {bytes,error:'已有完全同名的 UV 图层。'}
  return {bytes,error:null}
}

export function uvCreateEligibility(state){
  if(!state?.enabled||!integer(state.epoch)||!integer(state.revision)||typeof state.object!=='string'||!state.object
      ||state.object.length>256||state.object.includes('\0'))return fails('当前状态不能创建 UV 图层。')
  if(state.createBlock)return fails(state.createBlock)
  if(!Array.isArray(state.maps)||state.maps.some(name=>!isExactMap(name))||new Set(state.maps).size!==state.maps.length
      ||state.active!==null&&!state.maps.includes(state.active))return fails('尚未取得有效的原生 UV 图层列表。')
  if(state.maps.length>=UV_CREATE_MAX_MAPS)return fails(`每个网格最多 ${UV_CREATE_MAX_MAPS} 个 UV 图层。`)
  return {reason:null,scope:Object.freeze({epoch:state.epoch,revision:state.revision,object:state.object,
    maps:Object.freeze([...state.maps]),active:state.active})}
}

export function sameUvCreateScope(captured,current){
  return !!captured&&!!current&&['epoch','revision','object','active'].every(key=>captured[key]===current[key])
    &&Array.isArray(captured.maps)&&Array.isArray(current.maps)&&captured.maps.length===current.maps.length
    &&captured.maps.every((name,index)=>name===current.maps[index])
}

export function uvCreateMethod(method,scope){
  if(method==='EMPTY')return {valid:true,sourceMap:null,reason:null}
  if(method==='COPY_ACTIVE'&&reservedPrefix(scope?.active)){
    return {valid:false,sourceMap:null,reason:'活动图层使用了 Blender 内部 UV 标记的保留前缀，不能作为复制源。'}
  }
  if(method==='COPY_ACTIVE'&&isExactMap(scope?.active)&&Array.isArray(scope?.maps)&&scope.maps.includes(scope.active)){
    return {valid:true,sourceMap:scope.active,reason:null}
  }
  return {valid:false,sourceMap:null,
    reason:method==='COPY_ACTIVE'?'当前没有可复制的原生活动 UV 图层。':'请选择有效的初始化方式。'}
}

export function uvCreateCommand(draft,currentState){
  if(!draft||draft.invalidated)return null
  const current=uvCreateEligibility(currentState).scope
  if(!sameUvCreateScope(draft.scope,current)||uvCreateName(draft.name,current.maps).error)return null
  const mode=uvCreateMethod(draft.method,current)
  return mode.valid?{op:'uv_create',object:current.object,data:{name:draft.name,method:draft.method,sourceMap:mode.sourceMap}}:null
}

// Keep direct-click order through a metadata-only successful write. Never
// reconstruct click history from a bulk selection, stale document, or new domain.
export function preserveUvPickHistory(before,after,mesh){
  if(!before||!after||before.display!=='edit'||after.display!=='edit'||
    !['epoch','object','mode'].every(k=>before[k]===after[k])||
    !Number.isSafeInteger(before.revision)||after.revision!==before.revision+1||
    !Array.isArray(before.ids)||!Array.isArray(after.ids)||before.ids.length!==after.ids.length||
    !before.ids.every((id,i)=>id===after.ids[i])||!Array.isArray(before.history))return []
  const values=mesh?.[{v:'vertices',e:'edges',f:'faces'}[after.mode]]
  if(!Array.isArray(values)||new Set(before.history).size!==before.history.length)return []
  const selected=new Set(after.ids),hidden=new Set(mesh.hidden?.[after.mode]??[])
  return before.history.every(id=>Number.isInteger(id)&&id>=0&&id<values.length&&selected.has(id)&&!hidden.has(id))?
    [...before.history]:[]
}
