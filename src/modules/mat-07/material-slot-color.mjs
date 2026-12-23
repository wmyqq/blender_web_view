import {materialCreateLinearRgb} from '../mat-06/material-slot-create.mjs'

const safeCount=value=>Number.isSafeInteger(value)&&value>=0
const exactObject=value=>typeof value==='string'&&value.length>0&&value.length<=256&&!value.includes('\0')
const fail=reason=>({scope:null,reason})
const channel=value=>Number.isFinite(value)&&value>=0&&value<=1
const rgbValid=rgb=>Array.isArray(rgb)&&rgb.length===3&&channel(rgb[0])&&channel(rgb[1])&&channel(rgb[2])

export function materialColorInitialHex(linear){
  if(!rgbValid(linear))return null
  return '#'+linear.map(value=>{
    const srgb=value<=0.0031308?12.92*value:1.055*value**(1/2.4)-0.055
    return Math.round(srgb*255).toString(16).padStart(2,'0')
  }).join('').toUpperCase()
}

export function materialColorEditEligibility(state,readMaterialSlots){
  if(!state||typeof readMaterialSlots!=='function')return fail('尚未读取原生材质槽。')
  if(state.display!=='object')return fail('请切换到物体模式再修改纯色。')
  if(state.enabled!==true||!safeCount(state.epoch)||!safeCount(state.revision)||!exactObject(state.object))
    return fail(state.disabledReason||'当前对象不能修改纯色。')
  if(state.colorBlock!==null)return fail(
    typeof state.colorBlock==='string'&&state.colorBlock?state.colorBlock:'尚未取得修改纯色的权限。')
  const table=readMaterialSlots(state.info)
  if(table.block)return fail(table.block)
  const slot=table.activeIndex===null?null:table.slots[table.activeIndex]
  const material=slot?.material
  if(slot?.link!=='DATA'||!material||material.origin!=='LOCAL'||material.useNodes!==true)
    return fail('只支持原生活动 DATA 槽中的本地纯色材质。')
  const rgba=material.diffuseColor
  if(!Array.isArray(rgba)||rgba.length!==4||rgba[3]!==1||![rgba[0],rgba[1],rgba[2]].every(channel))
    return fail('现有颜色不是可编辑的不透明原生纯色。')
  const fromColor=Object.freeze(rgba.slice(0,3))
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,index:slot.index,materialName:material.name,
    fromColor,initialHex:materialColorInitialHex(fromColor),
  })}
}

const fields=['epoch','revision','object','index','materialName','initialHex']
export function sameMaterialColorEditScope(before,live){
  return !!before&&!!live&&fields.every(key=>before[key]===live[key])&&
    rgbValid(before.fromColor)&&rgbValid(live.fromColor)&&before.fromColor.every((n,i)=>Object.is(n,live.fromColor[i]))
}

export function materialColorEditValue(hex,scope){
  const color=materialCreateLinearRgb(hex)
  if(!color)return {color:null,error:'请输入 #RRGGBB 格式的十六进制颜色。',unchanged:false}
  if(!rgbValid(scope?.fromColor)||materialColorInitialHex(scope.fromColor)!==scope?.initialHex)
    return {color:null,error:'缺少有效的原始颜色。',unchanged:false}
  if(hex.toUpperCase()===scope.initialHex||color.every((n,i)=>Math.fround(n)===Math.fround(scope.fromColor[i])))
    return {color:null,error:null,unchanged:true}
  return {color,error:null,unchanged:false}
}

export function materialColorEditCommand(draft,state,readMaterialSlots,invalidated=false){
  if(invalidated||!draft)return null
  const live=materialColorEditEligibility(state,readMaterialSlots).scope
  if(!sameMaterialColorEditScope(draft.scope,live))return null
  const {color}=materialColorEditValue(draft.hex,live)
  if(!color)return null
  return {op:'material_slot_color',object:live.object,revision:live.revision,
    data:{index:live.index,fromColor:[...live.fromColor],color}}
}
