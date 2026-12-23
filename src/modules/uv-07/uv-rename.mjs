// UV-07 UI draft only. The backend must validate exact native roles and dependencies again.
export const UV_RENAME_MAX_NAME_BYTES=63
const utf8=new TextEncoder()
const whole=value=>Number.isSafeInteger(value)&&value>=0
const reserved=name=>typeof name==='string'&&/^\.(?:pn|vs|es)\./.test(name)
const isExistingName=name=>typeof name==='string'&&name.length>0&&!/[\u0000\ud800-\udfff]/u.test(name)&&
  utf8.encode(name).length<=UV_RENAME_MAX_NAME_BYTES
const hasRole=(value,maps)=>value===null||isExistingName(value)&&maps.includes(value)
const block=reason=>({reason,scope:null})

export function uvRenameName(name,oldName,maps){
  const bytes=typeof name==='string'?utf8.encode(name).length:0
  if(typeof name!=='string'||!name.trim())return {bytes,error:'请输入新的 UV 图层名称。'}
  if(name===oldName)return {bytes,error:'名称未变化。'}
  if(/[\u0000-\u001f\u007f-\u009f\ud800-\udfff]/u.test(name))return {bytes,error:'名称不能包含控制字符或无效 Unicode 字符。'}
  if(name!==name.trim())return {bytes,error:'新名称首尾不能有空白，请手动去掉。'}
  if(reserved(name))return {bytes,error:'新名称不能以 .pn.、.vs. 或 .es. 开头，这些前缀保留给 Blender 的 UV 标记。'}
  if(bytes>UV_RENAME_MAX_NAME_BYTES)return {bytes,error:`新名称最多 ${UV_RENAME_MAX_NAME_BYTES} 个 UTF-8 字节。`}
  if(Array.isArray(maps)&&maps.includes(name))return {bytes,error:'已有完全同名的 UV 图层。'}
  return {bytes,error:null}
}

export function uvRenameEligibility(state){
  if(!state?.enabled||!whole(state.epoch)||!whole(state.revision)||!whole(state.intent)||typeof state.object!=='string'||
     !state.object||state.object.length>256||state.object.includes('\0'))return block('当前状态不能重命名 UV 图层。')
  if(state.renameBlock!==null)return block(state.renameBlock??'尚未取得重命名 UV 图层的权限。')
  if(!Array.isArray(state.maps)||!state.maps.length||state.maps.length>64||state.maps.some(name=>!isExistingName(name))||
     new Set(state.maps).size!==state.maps.length||!hasRole(state.active,state.maps)||!hasRole(state.render,state.maps)||
     !hasRole(state.clone,state.maps))return block('尚未取得可验证的原生 UV 图层及其身份。')
  if(typeof state.viewerOpen!=='boolean')return block('无法确认 UV 查看器的当前状态。')
  const viewedMap=state.maps.includes(state.viewedMap)?state.viewedMap:null
  const uvMap=state.viewerOpen?viewedMap:state.active
  if(!uvMap)return block(state.viewerOpen?'请先查看要重命名的原生 UV 图层。':'查看器关闭时只能重命名原生活动 UV 图层。')
  if(reserved(uvMap))return block('原图层使用了 Blender UV 标记的保留前缀，当前版本不能重命名。')
  return {reason:null,scope:Object.freeze({epoch:state.epoch,revision:state.revision,object:state.object,intent:state.intent,
    uvMap,maps:Object.freeze([...state.maps]),active:state.active,render:state.render,clone:state.clone,
    viewerOpen:state.viewerOpen,viewedMap})}
}

const keys=['epoch','revision','object','intent','uvMap','active','render','clone','viewerOpen','viewedMap']
const sameList=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((name,i)=>name===b[i])
export function sameUvRenameScope(captured,current){
  return !!captured&&!!current&&keys.every(key=>captured[key]===current[key])&&sameList(captured.maps,current.maps)
}

export function uvRenameCommand(draft,currentState){
  if(!draft?.scope||draft.invalidated)return null
  const current=uvRenameEligibility(currentState).scope
  if(!sameUvRenameScope(draft.scope,current)||uvRenameName(draft.newName,current.uvMap,current.maps).error)return null
  return {op:'uv_rename',object:current.object,data:{uvMap:current.uvMap,newName:draft.newName}}
}

// The old displayed name can disappear before the POST continuation runs, so the ordinary
// viewer watcher is allowed to have already switched to its passive fallback. A newer
// explicit user choice is tracked by `intent`, not merely the equality of displayed names.
export function shouldFollowUvRename(before,after,oldName,newName){
  if(!before||!after||!isExistingName(oldName)||reserved(oldName)||!Array.isArray(before.maps)||!before.maps.includes(oldName)||
     uvRenameName(newName,oldName,before.maps).error||before.uvMap!==oldName||before.viewedMap!==oldName||
     !whole(before.intent)||after.intent!==before.intent||!whole(before.epoch)||after.epoch!==before.epoch||
     after.object!==before.object||after.viewerOpen!==before.viewerOpen||!whole(before.revision)||
     after.revision!==before.revision+1)return false
  const renamed=name=>name===oldName?newName:name
  if(!sameList(before.maps.map(renamed),after.maps)||['active','render','clone'].some(key=>
    !hasRole(before[key],before.maps)||after[key]!==renamed(before[key])))return false
  const fallback=after.maps.includes(after.active)?after.active:after.maps[0]
  return after.viewedMap===oldName||after.viewedMap===newName||after.viewedMap===fallback
}
