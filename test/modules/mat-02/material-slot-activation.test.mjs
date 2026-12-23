import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import * as row from '../../../src/modules/mat-01/material-slots-ui.mjs'
import * as act from '../../../src/modules/mat-02/material-slot-activation.mjs'

const include=(dir,file)=>new URL(dir+file,import.meta.url)
const require=createRequire(include('../../../','package.json'))
const {computed,reactive}=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const material={name:' 已有材质 ◇ ',diffuseColor:[.2,.4,.2,1],origin:'LINKED',useNodes:true}
const info={
  slots:[
    {index:0,link:'DATA',material,dataMaterialName:material.name},
    {index:1,link:'DATA',material,dataMaterialName:material.name},
    {index:2,link:'OBJECT',material:null,dataMaterialName:'底层数据'},
  ],activeIndex:1,block:null,
}
const state=(patch={})=>({info,object:'原网格🪨',epoch:21,revision:42,enabled:true,display:'object',activateBlock:null,...patch})
const allowed=s=>act.materialSlotActivationEligibility(s,row.readMaterialSlots)
const command=(capture,s)=>act.materialSlotActivationCommand(capture,s,row.readMaterialSlots)

test('native zero-based slots may be empty or repeat the same material; current active/no-op is never posted',()=>{
  const input=state(), scope=allowed(input).scope
  assert(Object.isFrozen(scope)&&Object.isFrozen(scope.signatures))
  for(const index of [0,2]){
    const capture=act.captureMaterialSlotActivation(scope,index)
    assert.deepEqual(command(capture,input),{op:'material_slot_activate',object:'原网格🪨',revision:42,data:{index,fromIndex:1}})
  }
  for(const index of [-1,1,3,2.5,'0',NaN,null])assert.equal(act.captureMaterialSlotActivation(scope,index),null)
  assert.equal(info.activeIndex,1)
  assert.equal(info.slots[2].material,null)
})

test('stale object/document/revision/current slot/target table blocks rather than retargets',()=>{
  const capture=act.captureMaterialSlotActivation(allowed(state()).scope,2)
  for(const input of [
    state({object:'另一网格'}),state({epoch:22}),state({revision:43}),state({enabled:false}),
    state({info:{...info,activeIndex:0}}),
    state({info:{...info,slots:[...info.slots.slice(0,2),{...info.slots[2],dataMaterialName:'别的底层'}]}}),
    state({info:{...info,slots:[{...info.slots[0]}, {...info.slots[1],link:'OBJECT'}, {...info.slots[2]}]}}),
  ])assert.equal(command(capture,input),null)
})

test('Object-only and pending/lock/preview/multiple/read-only metadata do not write, but valid MAT01 info is still readable',()=>{
  for(const input of [state({display:'edit'}),state({enabled:false}),state({enabled:false,disabledReason:'请选择单个对象'}),
    state({activateBlock:'本地对象受保护'}),state({activateBlock:undefined}),state({info:{...info,activeIndex:null}})])
    assert.equal(allowed(input).scope,null)
  assert.match(allowed(state({display:'edit'})).reason,/编辑选择域/)
  assert.match(allowed(state({display:'edit',domain:'f',editEnabled:false})).reason,/独立、可写/)
  assert.equal(allowed(state({activateBlock:'本地对象受保护'})).reason,'本地对象受保护')
  assert.deepEqual(row.readMaterialSlots(state({activateBlock:'本地对象受保护'}).info),info)
  assert.equal(allowed(state({info:{slots:[],activeIndex:null,block:'预览帧不读取原始材质槽'}})).reason,'预览帧不读取原始材质槽')
  assert.match(allowed(state({info:{slots:[info.slots[0]],activeIndex:0,block:null}})).reason,/只有一个/)
})

test('actual Vue panel compiles; pending and native failure do not optimistically switch active readback',()=>{
  const proposed=fs.readFileSync(include('../../../src/modules/mat-01/','MaterialSlotsPanel.vue'),'utf8')
  const {descriptor,errors}=parse(proposed,{filename:'MaterialSlotsPanel.vue'})
  assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id:'mat02-act'})
  const template=compileTemplate({source:descriptor.template.content,filename:'MaterialSlotsPanel.vue',id:'mat02-act',compilerOptions:{bindingMetadata:script.bindings}})
  const css=compileStyle({source:descriptor.styles[0].content,filename:'MaterialSlotsPanel.vue',id:'mat02-act',scoped:true})
  assert.deepEqual(template.errors,[]);assert.deepEqual(css.errors,[])
  assert(template.code.includes('aria-current')&&template.code.includes('aria-disabled')&&template.code.includes('onClick'))

  const props=reactive({info,activation:allowed(state()),pendingIndex:null})
  const intents=[]
  const args={...row,...act,computed,defineProps:()=>props,defineEmits:()=> (event,value)=>intents.push([event,value])}
  const instance=new Function(...Object.keys(args),descriptor.scriptSetup.content.replace(/^import.*$/gm,'')+
    '\nreturn {table,active,canActivate,activate}')( ...Object.values(args))
  assert.equal(instance.active.value.index,1)
  assert.equal(instance.canActivate(1),false)
  instance.activate(1);assert.equal(intents.length,0)

  assert.equal(instance.canActivate(2),true)
  instance.activate(2);assert.equal(intents.at(-1)[1].index,2)
  assert.equal(instance.active.value.index,1)
  props.pendingIndex=2
  instance.activate(0);assert.equal(intents.length,1)
  assert.equal(instance.active.value.index,1)
  props.pendingIndex=null // simulated rejection: same authoritative MAT01 info
  assert.equal(instance.active.value.index,1)
  props.info={...info,activeIndex:2};props.activation=allowed(state({revision:43,info:props.info}))
  assert.equal(instance.active.value.index,2)
  assert.equal(instance.active.value.material,null)
})
