import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {materialRemoveEligibility,sameMaterialRemoveScope,materialRemoveCommand,validMaterialRemoveSession,
  matchesMaterialRemoveReceipt} from '../../../src/modules/mat-10/material-slot-remove.mjs'
import {readMaterialSlots} from '../../../src/modules/mat-01/material-slots-ui.mjs'

const checkout=new URL('../../../',import.meta.url)
const require=createRequire(new URL('package.json',checkout))
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const {computed,reactive}=require('vue')
const mat={name:' 槽材质 ',useNodes:true,origin:'LOCAL',diffuseColor:[.235,.46,.75,1]}
const overlay={name:'对照表现色',useNodes:false,origin:'LOCAL',diffuseColor:[.7,.21,.46,1]}
const slots=[
  {index:0,link:'DATA',material:mat,dataMaterialName:mat.name},
  {index:1,link:'DATA',material:mat,dataMaterialName:mat.name},
  {index:2,link:'OBJECT',material:overlay,dataMaterialName:mat.name},
  {index:3,link:'OBJECT',material:null,dataMaterialName:overlay.name},
  {index:4,link:'DATA',material:null,dataMaterialName:null},
]
const initial=(activeIndex=1)=>({slots,activeIndex,block:null})
const state=(patch={})=>({object:' 准确对象 ☂ ',workspace:'layout',epoch:7,revision:42,display:'object',
  faceCount:12,enabled:true,removeBlock:null,info:initial(),...patch})
const eligible=s=>materialRemoveEligibility(s,readMaterialSlots)
const command=(capture,s,sticky=false)=>materialRemoveCommand(capture,s,readMaterialSlots,sticky)

test('exact native active slot identity, full count, legal empty DATA/OBJECT and last slot on faceless object',()=>{
  for(const index of [0,1,2,3,4]){
    const s=state({info:initial(index)})
    const scope=eligible(s).scope
    assert.equal(scope.index,index)
    assert.equal(scope.higherCount,4-index)
    assert.equal(scope.materialName,slots[index].material?.name??null)
    assert.equal(scope.dataMaterialName,slots[index].dataMaterialName)
    assert.equal(scope.link,slots[index].link)
    assert.ok(Object.isFrozen(scope))
    assert.ok(validMaterialRemoveSession(scope))
    assert.deepEqual(command(scope,s),{op:'material_slot_remove',object:' 准确对象 ☂ ',revision:42,data:{index,fromCount:5}})
  }
  const last={slots:[slots[0]],activeIndex:0,block:null}
  assert.equal(eligible(state({info:last,faceCount:1})).scope,null)
  const noFaces=state({info:last,faceCount:0})
  assert.deepEqual(command(eligible(noFaces).scope,noFaces).data,{index:0,fromCount:1})
  const cap=state({info:{slots:Array.from({length:128},(_,index)=>({...slots[0],index})),activeIndex:127,block:null}})
  assert.deepEqual(command(eligible(cap).scope,cap).data,{index:127,fromCount:128})
})

test('native block is authoritative, invalid locally or missing models never offer removal',()=>{
  for(const patch of [{display:'edit'},{enabled:false},{removeBlock:undefined},
    {removeBlock:'隐藏面仍引用此槽，不移除。'},
    {removeBlock:'这会使现有材质失去最后一个存档引用，不移除。'},
    {info:{slots:[],activeIndex:null,block:null}},{info:{slots,activeIndex:null,block:null}},
    {info:{slots,activeIndex:5,block:null}},{faceCount:-1},{faceCount:30001},{workspace:''},{object:'坏\0名字'}]){
    const s=state(patch)
    assert.equal(eligible(s).scope,null)
    assert.equal(command(eligible(state()).scope,s),null)
  }
  assert.match(eligible(state({removeBlock:'隐藏面仍引用此槽，不移除。'})).reason,/隐藏面/)
  assert.match(eligible(state({removeBlock:'这会使现有材质失去最后一个存档引用，不移除。'})).reason,/最后一个存档引用/)
  assert.equal(sameMaterialRemoveScope({},{}),false)
})

test('ABA, exact document, original slot table, object, index, count and face state are never silently retargeted',()=>{
  const open=eligible(state()).scope
  for(const s of [state({object:'别的对象'}),state({revision:43}),state({epoch:8}),state({workspace:'inspect'}),
    state({info:initial(0)}),state({faceCount:13}),state({enabled:false}),
    state({info:{...initial(),slots:slots.slice(0,4)}}),
    state({info:{...initial(),slots:slots.map((r,i)=>i===4?{...r,material:mat,dataMaterialName:mat.name}:r)}})]){
    assert.equal(sameMaterialRemoveScope(open,eligible(s).scope),false)
    assert.equal(command(open,s),null)
  }
  // Caller makes any transient context change sticky with a sync watcher.
  assert.ok(sameMaterialRemoveScope(open,eligible(state()).scope))
  assert.equal(command(open,state(),true),null)
})

function readback(s,{activeIndex=1,remappedFaces=3}={}){
  const scope=eligible(s).scope
  return {revision:s.revision+1,mesh:{name:s.object,count:[18,20,s.faceCount],materialSlotInfo:{
    slots:s.info.slots.filter(x=>x.index!==scope.index).map((x,i)=>({...x,index:i})),activeIndex,block:null,
  }},materialSlotRemove:{index:scope.index,remainingCount:scope.slotCount-1,activeIndex,remappedFaces}}
}
test('readback rejects wrong object/version, extra rows, shifted binding, and malformed remap count',()=>{
  const s=state(),open=eligible(s).scope
  const valid=readback(s)
  assert.equal(matchesMaterialRemoveReceipt(valid,open,readMaterialSlots),true)
  const changed=[...valid.mesh.materialSlotInfo.slots]
  changed[1]={...changed[1],material:mat}
  for(const bad of [
    {...valid,revision:42},
    {...valid,mesh:{...valid.mesh,name:'另一个对象'}},
    {...valid,mesh:{...valid.mesh,count:[18,20,13]}},
    {...valid,mesh:{...valid.mesh,materialSlotInfo:{...valid.mesh.materialSlotInfo,slots:changed}}},
    {...valid,materialSlotRemove:{...valid.materialSlotRemove,remainingCount:3}},
    {...valid,materialSlotRemove:{...valid.materialSlotRemove,index:2}},
    {...valid,materialSlotRemove:{...valid.materialSlotRemove,activeIndex:0}},
    {...valid,materialSlotRemove:{...valid.materialSlotRemove,remappedFaces:13}},
  ])assert.equal(matchesMaterialRemoveReceipt(bad,open,readMaterialSlots),false)
  const last=state({info:{slots:[slots[0]],activeIndex:0,block:null},faceCount:0})
  assert.equal(matchesMaterialRemoveReceipt(readback(last,{activeIndex:null,remappedFaces:0}),eligible(last).scope,readMaterialSlots),true)
})

function inspect(source,filename){
  const {descriptor,errors}=parse(source,{filename})
  assert.deepEqual(errors,[])
  const sc=compileScript(descriptor,{id:'mat10'})
  const compile=compileTemplate({source:descriptor.template.content,filename,id:'mat10',
    compilerOptions:{bindingMetadata:sc.bindings}})
  assert.deepEqual(compile.errors,[])
  for(const style of descriptor.styles)assert.deepEqual(compileStyle({
    id:'mat10',filename,source:style.content,scoped:style.scoped}).errors,[])
  return descriptor
}
test('true Vue confirmation scope, cancel-first alert, no form or accidental Enter, and only positive command writes',()=>{
  const s=file=>fs.readFileSync(new URL(file,checkout),'utf8')
  const panel=inspect(s('src/modules/mat-01/MaterialSlotsPanel.vue'),'MaterialSlotsPanel.vue')
  assert.match(panel.template.content,/<button[^>]+:disabled="!removable"[\s\S]*?− 移除活动槽/u)
  const dialog=inspect(fs.readFileSync(new URL('../../../src/modules/mat-10/MaterialSlotRemoveDialog.vue',import.meta.url),'utf8'),'MaterialSlotRemoveDialog.vue')
  const html=dialog.template.content
  assert.match(html,/<AlertDialogCancel[\s\S]*?取消[\s\S]*?确认移除槽/u)
  assert.match(html,/不删除项目材质/u)
  assert.match(html,/仍使用原来的材质/u)
  assert.doesNotMatch(html,/<form|@submit|keydown.enter|<AlertDialogAction/u)
  const props=reactive({open:true,session:eligible(state()).scope,disabled:false,stale:false,reason:null})
  const events=[]
  const code=dialog.scriptSetup.content.replace(/^import[\s\S]*?from ['"][^'"]+['"]\s*$/gm,'')
  const fn=new Function('computed','defineProps','defineEmits','validMaterialRemoveSession',
    code+'\nreturn {canConfirm,confirm,status}')
  const dialogState=fn(computed,()=>props,()=> (...args)=>events.push(args),validMaterialRemoveSession)
  assert.equal(dialogState.canConfirm.value,true)
  props.stale=true;dialogState.confirm();assert.equal(events.length,0)
  assert.match(dialogState.status.value,/重新打开/)
  props.stale=false;props.disabled=true;dialogState.confirm();assert.equal(events.length,0)
  props.disabled=false;props.open=false;dialogState.confirm();assert.equal(events.length,0)
  props.open=true;dialogState.confirm();assert.deepEqual(events,[['confirm',props.session]])

  const app=inspect(s('src/App.vue'),'App.vue')
  const codeApp=app.scriptSetup.content
  const openFlow=codeApp.match(/function openMaterialRemove[\s\S]+?(?=function returnMaterialRemoveFocus)/u)?.[0]
  const confirmFlow=codeApp.match(/async function confirmMaterialRemove[\s\S]+?(?=const desc)/u)?.[0]
  assert.ok(openFlow&&confirmFlow)
  assert.doesNotMatch(openFlow,/\bedit\(/u)
  assert.match(confirmFlow,/materialRemoveCommand[\s\S]*?if\(!request\)return[\s\S]*?await edit/u)
  assert.match(confirmFlow,/matchesMaterialRemoveReceipt/u)
  assert.match(codeApp,/watch\(materialRemoveEligible[\s\S]*?materialRemoveStale.value=true[\s\S]*?flush:'sync'/u)
  assert.match(app.template.content,/@confirm="confirmMaterialRemove"/u)
})
