// Draft locations resolve the already integrated production contracts. In the
// checkout this file imports the same paths via ../mat-06 and ../mat-17.
import {materialCreateLinearRgb,materialCreateName} from '../mat-06/material-slot-create.mjs'
import {materialBindEligibility,sameMaterialBindScope,matchesMaterialBindReceipt} from '../mat-17/material-slot-bind.mjs'
export {sameMaterialBindScope as sameMaterialCreateBindScope}

export function materialCreateBindEligibility(state,readMaterialSlots){
  if(state?.display==='edit')return {scope:null,reason:'请切换到物体模式，再新建材质填入活动空槽。'}
  if(state?.createBindBlock!==null)return {
    scope:null,reason:typeof state?.createBindBlock==='string'&&state.createBindBlock.trim()?
      state.createBindBlock:'尚未确认新建并绑定材质的权限。',
  }
  const eligible=materialBindEligibility({...state,bindBlock:state.createBindBlock},readMaterialSlots)
  if(!eligible.scope)return eligible
  const knownNames=new Set()
  for(const row of eligible.scope.sourceSlots){
    if(row.dataMaterialName!==null)knownNames.add(row.dataMaterialName)
    if(row.material!==null)knownNames.add(row.material.name)
  }
  return {reason:null,scope:Object.freeze({...eligible.scope,knownNames:Object.freeze([...knownNames])})}
}

export function materialCreateBindCommand(draft,state,readMaterialSlots,stale=false){
  if(stale||!draft)return null
  const current=materialCreateBindEligibility(state,readMaterialSlots).scope
  if(!sameMaterialBindScope(draft.scope,current)||materialCreateName(draft.name,current.knownNames).error)return null
  const color=materialCreateLinearRgb(draft.hex)
  if(!color)return null
  return {op:'material_slot_create_bind',object:current.object,revision:current.revision,
    data:{index:current.index,fromCount:current.slotCount,name:draft.name,color}}
}

export function matchesMaterialCreateBindReceipt(result,captured,name,hex,readMaterialSlots){
  const color=materialCreateLinearRgb(hex)
  const receipt=result?.materialSlotCreateBind
  if(!color||materialCreateName(name,captured?.knownNames).error||
    !receipt||typeof readMaterialSlots!=='function')return false
  const expected=[...color.map(Math.fround),1]
  const colorMatches=rgba=>Array.isArray(rgba)&&rgba.length===4&&expected.every((v,i)=>rgba[i]===v)
  if(!colorMatches(receipt.diffuseColor)||!matchesMaterialBindReceipt(
      {...result,materialSlotBind:receipt},captured,name,readMaterialSlots))return false
  const row=readMaterialSlots(result.mesh.materialSlotInfo).slots[captured.index]
  return row?.material?.useNodes===true&&colorMatches(row.material.diffuseColor)
}
