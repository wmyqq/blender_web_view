import {sameUnwrapScope} from '../uv-02/uv-unwrap.mjs'

// Blender 4.3.2 bpy.ops.uv.follow_active_quads.mode (3D View).
export const FOLLOW_ACTIVE_QUADS_MODES=Object.freeze([
  Object.freeze(['EVEN','均匀（Even）']),
  Object.freeze(['LENGTH','长度（Length）']),
  Object.freeze(['LENGTH_AVERAGE','平均长度（Length Average）']),
])
export const DEFAULT_FOLLOW_ACTIVE_QUADS=Object.freeze({edgeLengthMode:'LENGTH_AVERAGE'})

export function followActiveQuadsSettings(settings){
  const mode=settings?.edgeLengthMode
  return FOLLOW_ACTIVE_QUADS_MODES.some(([value])=>mode===value)?{edgeLengthMode:mode}:null
}

const utf8=new TextEncoder()
const exactMap=value=>typeof value==='string'&&value.length>0&&!/[\u0000\ud800-\udfff]/u.test(value)&&
  utf8.encode(value).length<=63
const counter=value=>Number.isSafeInteger(value)&&value>=0
const fail=reason=>({reason,scope:null})

export function followActiveQuadsEligibility(state){
  if(state?.display!=='edit'||state.mode!=='f')return fail('请切换到编辑模式的面选择。')
  if(!state.enabled||!counter(state.epoch)||!counter(state.revision)||typeof state.object!=='string'||!state.object||
     state.object.length>256||state.object.includes('\0'))return fail('当前状态不能写入 UV。')
  if(state.followActiveQuadsBlock!==null)
    return fail(state.followActiveQuadsBlock??'尚未取得沿活动四边面展开权限。')
  const max=state.followActiveQuadsLimit
  if(!Number.isSafeInteger(max)||max<1||!Number.isSafeInteger(max*4))return fail('缺少原生网格上限。')
  const map=state.uvInfo?.active
  if(state.uvInfo?.block!==null||!exactMap(map)||!Array.isArray(state.uvInfo.maps)||!state.uvInfo.maps.includes(map))
    return fail('当前原始网格没有可写的活动 UV 图层。')
  if(typeof state.viewerOpen!=='boolean'||state.viewerOpen&&state.viewedMap!==map)
    return fail('只能展开原生活动 UV 图层。请查看活动图层，或关闭 UV 查看器。')
  const {ids,faces,hidden,activeFace}=state
  if(!Array.isArray(faces)||!Array.isArray(ids)||!ids.length)
    return fail('请选择要展开的面，并点选一个四边面作为活动面。')
  if(ids.length>max)return fail('所选面数超过原生网格上限。')
  if(hidden?.f!=null&&!Array.isArray(hidden.f))return fail('缺少有效的面可见性信息。')
  const hiddenFaces=new Set(hidden?.f??[])
  const visibleFace=id=>counter(id)&&id<faces.length&&!hiddenFaces.has(id)&&Array.isArray(faces[id])&&faces[id].length>=3
  if([...hiddenFaces].some(id=>!counter(id)||id>=faces.length))return fail('缺少有效的面可见性信息。')
  const selected=new Set()
  let loopCount=0,quadCount=0
  for(const id of ids){
    if(!visibleFace(id)||selected.has(id))return fail('选区包含隐藏、重复或无效的原始面。')
    selected.add(id)
    loopCount+=faces[id].length
    if(faces[id].length===4)quadCount++
    if(loopCount>max*4)return fail('所选面的 UV 角点超过原生网格上限。')
  }
  // Caller provides activeMeshElement from current direct-pick history only,
  // never an index guessed from the ordered/bulk selection.
  if(!visibleFace(activeFace)||!selected.has(activeFace))
    return fail('请点选一个已选四边面作为活动面。批量选择后可 Shift 点击目标面两次，取消再加选。')
  if(faces[activeFace].length!==4||new Set(faces[activeFace]).size!==4)
    return fail('活动面必须是四边面。请最后点选一个四边面。')
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,
    viewerOpen:state.viewerOpen,viewedMap:state.viewerOpen?state.viewedMap:null,
    uvMap:map,ids:Object.freeze([...selected].sort((a,b)=>a-b)),loopCount,quadCount,activeFace,
  })}
}

export function sameFollowActiveQuadsScope(captured,current){
  return sameUnwrapScope(captured,current)&&captured.activeFace===current.activeFace&&captured.quadCount===current.quadCount
}

export function followActiveQuadsCommand({scope,settings,invalidated=false}={},state){
  const params=followActiveQuadsSettings(settings)
  if(invalidated||!params)return null
  const current=followActiveQuadsEligibility(state).scope
  if(!sameFollowActiveQuadsScope(scope,current))return null
  return {op:'uv_follow_active_quads',object:current.object,revision:current.revision,
    data:{mode:'f',ids:[...current.ids],uvMap:current.uvMap,activeFace:current.activeFace,...params}}
}
