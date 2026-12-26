import {sameUnwrapScope} from '../uv-02/uv-unwrap.mjs'
export const DEFAULT_SMART_PROJECT=Object.freeze({
  angleLimit:66,islandMargin:0,areaWeight:0,
  marginMethod:'SCALED',rotateMethod:'AXIS_ALIGNED_Y',
  correctAspect:true,scaleToBounds:false
})
const finite=(value,min,max)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max
export function smartProjectSettings(value) {
  if(!value||!finite(value.angleLimit,0,90)||!finite(value.islandMargin,0,1)||!finite(value.areaWeight,0,1)||
    !['SCALED','ADD','FRACTION'].includes(value.marginMethod)||
    !['AXIS_ALIGNED','AXIS_ALIGNED_X','AXIS_ALIGNED_Y'].includes(value.rotateMethod)||
    typeof value.correctAspect!=='boolean'||typeof value.scaleToBounds!=='boolean') return null
  return Object.fromEntries(Object.keys(DEFAULT_SMART_PROJECT).map(k=>[k,value[k]]))
}
const encoder=new TextEncoder()
const exactName=value=>typeof value==='string'&&!!value&&!/[\u0000\ud800-\udfff]/u.test(value)&&encoder.encode(value).length<=63
const counter=value=>Number.isSafeInteger(value)&&value>=0
const fail=reason=>({reason,scope:null})
export function smartProjectEligibility(state) {
  if(!state||state.display!=='edit'||state.mode!=='f')return fail('请切换到编辑模式的面选择。')
  if(!state.enabled||!counter(state.epoch)||!counter(state.revision)||typeof state.object!=='string'||
     !state.object||state.object.length>256||state.object.includes('\0'))return fail('当前状态不能写入 UV。')
  if(state.smartProjectBlock!==null)return fail(state.smartProjectBlock??'尚未取得智能投影权限')
  const max=state.smartProjectLimit
  if(!Number.isSafeInteger(max)||max<1||!Number.isSafeInteger(max*4))return fail('缺少原生网格上限')
  const active=state.uvInfo?.active
  if(state.uvInfo?.block!==null||!exactName(active)||!Array.isArray(state.uvInfo?.maps)||!state.uvInfo.maps.includes(active))
    return fail('当前原始网格没有可写的活动 UV 图层。')
  if(typeof state.viewerOpen!=='boolean'||state.viewerOpen&&state.viewedMap!==active)
    return fail('只可投影原生活动图层。')
  if(!Array.isArray(state.faces)||!Array.isArray(state.ids)||!state.ids.length||state.ids.length>max)
    return fail('请选择有效面，或减少超过网格上限的选区。')
  const hidden=new Set(state.hidden?.f??[])
  const seen=new Set();let loops=0
  for(const id of state.ids){
    if(!Number.isInteger(id)||id<0||id>=state.faces.length||!Array.isArray(state.faces[id])||
       state.faces[id].length<3||hidden.has(id)||seen.has(id))return fail('选区包含隐藏或无效的原始面。')
    seen.add(id);loops+=state.faces[id].length
    if(loops>max*4)return fail('所选面的 UV 角点超过网格上限。')
  }
  const ids=Object.freeze([...seen].sort((a,b)=>a-b))
  return {reason:null,scope:Object.freeze({epoch:state.epoch,revision:state.revision,object:state.object,
    viewerOpen:state.viewerOpen,viewedMap:state.viewerOpen?state.viewedMap:null,uvMap:active,ids,loopCount:loops})}
}
export function smartProjectCommand({scope,settings,invalidated=false}={},state) {
  const params=smartProjectSettings(settings)
  const current=smartProjectEligibility(state).scope
  if(invalidated||!params||!sameUnwrapScope(scope,current)) return null
  return {op:'uv_smart_project',object:current.object,revision:current.revision,
    data:{mode:'f',ids:[...current.ids],uvMap:current.uvMap,...params}}
}
