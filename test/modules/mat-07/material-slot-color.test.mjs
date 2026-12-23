import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {readMaterialSlots} from '../../../src/modules/mat-01/material-slots-ui.mjs'
import {materialCreateLinearRgb} from '../../../src/modules/mat-06/material-slot-create.mjs'
import * as logic from '../../../src/modules/mat-07/material-slot-color.mjs'

const require=createRequire(new URL('../../../package.json',import.meta.url))
const {computed,ref,reactive,watch}=require('vue')
const {vModelText}=require('@vue/runtime-dom')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const rgb=[Math.fround(.12),Math.fround(.22),Math.fround(.027)]
const mat={name:'纯色 艇身 #1',origin:'LOCAL',useNodes:true,diffuseColor:[...rgb,1]}
const info={slots:[{index:0,link:'DATA',material:mat,dataMaterialName:mat.name}],activeIndex:0,block:null}
const state=(overrides={})=>({display:'object',enabled:true,epoch:5,revision:17,object:'网格 #X',colorBlock:null,info,...overrides})
const admit=s=>logic.materialColorEditEligibility(s,readMaterialSlots)
const makeInfo=(slot)=>({...info,slots:[{...info.slots[0],...slot}]})

test('initial sRGB hex is a quantized view of exact native RGB, never a round-trip replacement',()=>{
  assert.equal(logic.materialColorInitialHex([0,0,0]),'#000000')
  assert.equal(logic.materialColorInitialHex([1,1,1]),'#FFFFFF')
  assert.equal(logic.materialColorInitialHex([.18,.18,.18]),'#767676')
  const {scope}=admit(state())
  assert.deepEqual(scope.fromColor,rgb)
  assert(Object.isFrozen(scope)&&Object.isFrozen(scope.fromColor))
  assert.notDeepEqual(materialCreateLinearRgb(scope.initialHex),rgb)
  for(const hex of [scope.initialHex,scope.initialHex.toLowerCase()]){
    assert.equal(logic.materialColorEditValue(hex,scope).unchanged,true)
    assert.equal(logic.materialColorEditCommand({scope,hex},state(),readMaterialSlots),null)
  }
})

test('valid change sends exact original native channels + converted new linear RGB, only active index',()=>{
  const scope=admit(state()).scope
  const hex='#123ABC'
  const expected={op:'material_slot_color',object:'网格 #X',revision:17,
    data:{index:0,fromColor:rgb,color:materialCreateLinearRgb(hex)}}
  const cmd=logic.materialColorEditCommand({scope,hex},state(),readMaterialSlots)
  assert.deepEqual(cmd,expected)
  assert.notEqual(cmd.data.fromColor,scope.fromColor)
  assert.deepEqual(mat.diffuseColor,[...rgb,1])
  for(const bad of ['#ff',' #ffeeee','#FFEEGG','#FFFFFF\n','#ffffffff',null])
    assert.equal(logic.materialColorEditCommand({scope,hex:bad},state(),readMaterialSlots),null)
})

test('Float32-equivalent and unchanged baseline color do not request a write',()=>{
  const fromColor=materialCreateLinearRgb('#C69B60').map(Math.fround)
  const material={...mat,diffuseColor:[...fromColor,1]}
  const opts=state({info:makeInfo({material})})
  const scope=admit(opts).scope
  assert.equal(scope.initialHex,'#C69B60')
  assert.notDeepEqual(materialCreateLinearRgb(scope.initialHex),fromColor)
  assert(materialCreateLinearRgb(scope.initialHex).every((value,i)=>Math.fround(value)===fromColor[i]))
  assert.equal(logic.materialColorEditValue('#c69b60',scope).unchanged,true)
  assert.equal(logic.materialColorEditCommand({scope,hex:'#c69b60'},opts,readMaterialSlots),null)
})

test('Object mode only, no shared/complex native-guard, no linked/OBJECT/empty/HDR/alpha or unknown colors',()=>{
  for(const patch of [{enabled:false},{display:'edit'},{colorBlock:undefined},{colorBlock:'复杂材质不能改纯色'},
    {info:{...info,activeIndex:null}},{info:makeInfo({material:null,dataMaterialName:null})},
    {info:makeInfo({link:'OBJECT'})},{info:makeInfo({material:{...mat,origin:'LINKED'}})},
    {info:makeInfo({material:{...mat,origin:'OVERRIDE'}})},{info:makeInfo({material:{...mat,useNodes:false}})},
    {info:makeInfo({material:{...mat,diffuseColor:null}})},{info:makeInfo({material:{...mat,diffuseColor:[.1,.1,.1,.5]}})},
    {info:makeInfo({material:{...mat,diffuseColor:[1.1,.1,.1,1]}})},{info:makeInfo({material:{...mat,diffuseColor:[Infinity,.1,.1,1]}})}])
    assert.equal(admit(state(patch)).scope,null)
  assert.equal(admit(state({colorBlock:'材质有多个使用者'})).reason,'材质有多个使用者')
  assert.equal(readMaterialSlots(state({colorBlock:'共享'}).info).slots.length,1)
})

test('stale object/epoch/revision/active slot and exact raw color changes in same quantized display shade reject',()=>{
  const now=state(), scope=admit(now).scope, forward=overrides=>logic.materialColorEditCommand({scope,hex:'#123ABC'},state(overrides),readMaterialSlots)
  const near=[Math.fround(rgb[0]+1e-6),rgb[1],rgb[2]]
  assert.equal(logic.materialColorInitialHex(near),scope.initialHex)
  for(const overrides of [{epoch:6},{revision:18},{object:'另一对象'},{display:'edit'},
    {info:{...info,activeIndex:null}},{info:makeInfo({material:{...mat,diffuseColor:[...near,1]}})},
    {info:makeInfo({material:{...mat,name:'改名材质'},dataMaterialName:'改名材质'})}])assert.equal(forward(overrides),null)
  assert.equal(logic.materialColorEditCommand({scope,hex:'#123ABC'},now,readMaterialSlots,true),null)
})

test('actual Reka dialog compiles and edit/cancel/IME/state guards preserve exact old RGB without optimistic writes',()=>{
  const from=fs.readFileSync(new URL('../../../src/modules/mat-07/MaterialColorDialog.vue',import.meta.url),'utf8')
  const {descriptor,errors}=parse(from,{filename:'MaterialColorDialog.vue'});assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id:'mat07-color'})
  const template=compileTemplate({source:descriptor.template.content,filename:'MaterialColorDialog.vue',id:'mat07-color',
    compilerOptions:{bindingMetadata:script.bindings}})
  assert.deepEqual(template.errors,[])
  assert.deepEqual(compileStyle({source:descriptor.styles[0].content,filename:'MaterialColorDialog.vue',id:'mat07-color',scoped:true}).errors,[])
  assert(template.code.includes('onUpdate:open')&&template.code.includes('fromColor'))
  const scope=admit(state()).scope
  const props=reactive({open:true,session:scope,hex:scope.initialHex,disabled:false,stale:false,reason:null})
  const sent=[]
  const args={...logic,materialCreateLinearRgb,computed,ref,watch,useId:()=>String(Math.random()),defineProps:()=>props,
    defineEmits:()=> (kind,value)=>{if(kind==='update:hex')props.hex=value;else sent.push([kind,props.hex])}}
  const ui=new Function(...Object.keys(args),descriptor.scriptSetup.content.replace(/^import.*$/gm,'')+
    '\nreturn {hexDraft,composing,canConfirm,chooseColor,confirm}')( ...Object.values(args))
  ui.confirm();assert.equal(sent.length,0)
  ui.chooseColor({target:{value:'#123ABC'}});assert.equal(props.hex,'#123ABC');assert.equal(ui.canConfirm.value,true)
  const input=Object.assign(new EventTarget(),{tagName:'INPUT',type:'text',value:props.hex})
  vModelText.created(input,{modifiers:{}},{props:{'onUpdate:modelValue':value=>{ui.hexDraft.value=value}}})
  input.addEventListener('compositionstart',()=>{ui.composing.value=true})
  input.addEventListener('compositionend',()=>{ui.composing.value=false})
  input.dispatchEvent(new Event('compositionstart'));input.value='#987654';input.dispatchEvent(new Event('input'))
  assert.equal(props.hex,'#123ABC')
  ui.confirm();assert.equal(sent.length,0)
  input.dispatchEvent(new Event('compositionend'));ui.confirm()
  assert.deepEqual(sent,[['confirm','#987654']])
  ui.chooseColor({target:{value:scope.initialHex.toLowerCase()}});ui.confirm();assert.equal(sent.length,1)
  props.hex='#123ABC';props.stale=true;ui.confirm();assert.equal(sent.length,1)
  props.open=false;props.stale=false;ui.confirm();assert.equal(sent.length,1)
  assert.deepEqual(scope.fromColor,rgb)
})

test('MAT06 candidate Material panel keeps other actions and compiles the new control inside Viewport Display',()=>{
  const file='MaterialSlotsPanel.vue'
  const edited=fs.readFileSync(new URL('../../../src/modules/mat-01/'+file,import.meta.url),'utf8')
  for(const event of ['create','assign','activate','edit-color'])assert(edited.includes("emit('"+event+"'"))
  assert(edited.indexOf('修改纯色…')>edited.indexOf('<summary>视口显示颜色'))
  assert(edited.indexOf('修改纯色…')<edited.indexOf('</details>',edited.indexOf('<summary>视口显示颜色')))
  const {descriptor,errors}=parse(edited,{filename:file});assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id:'mat07-panel'})
  assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:file,id:'mat07-panel',
    compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
})
