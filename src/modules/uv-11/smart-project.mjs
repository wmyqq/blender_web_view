import {uvUnwrapEligibility,sameUnwrapScope} from '../uv-02/uv-unwrap.mjs'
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
export function smartProjectCommand({scope,settings,invalidated=false}={},state) {
  const params=smartProjectSettings(settings)
  const current=uvUnwrapEligibility(state).scope
  if(invalidated||!params||!sameUnwrapScope(scope,current)) return null
  return {op:'uv_smart_project',object:current.object,revision:current.revision,
    data:{mode:'f',ids:[...current.ids],uvMap:current.uvMap,...params}}
}
