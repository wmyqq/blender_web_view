import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {readMaterialSlots} from '../../../src/modules/mat-01/material-slots-ui.mjs'
import * as logic from '../../../src/modules/mat-06/material-slot-create.mjs'

const require=createRequire(new URL('../../../package.json',import.meta.url))
const {computed,ref,reactive,watch}=require('vue')
const {vModelText}=require('@vue/runtime-dom')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const a={name:'旧材质 #',origin:'LOCAL',useNodes:true,diffuseColor:[.1,.3,.1,1]}
const existing={slots:[
  {index:0,link:'DATA',material:a,dataMaterialName:a.name},
  {index:1,link:'OBJECT',material:null,dataMaterialName:'被覆盖的 底层材质'},
],activeIndex:1,block:null}
const empty={slots:[],activeIndex:null,block:null}
const state=(patch={})=>({enabled:true,display:'object',object:'原始对象 模型',epoch:6,revision:3,
  faceCount:12,info:existing,createBlock:null,...patch})
const admit=s=>logic.materialCreateEligibility(s,readMaterialSlots)
const name='车身 内框 #/+é材质'
const hex='#FF0080'
const linear128=0.21586050011389926

test('new material literal Unicode spelling, bytes, exact duplicate, no trimming, controls or surrogate',()=>{
  const {materialCreateName:n}=logic
  assert.equal(n(name).error,null)
  assert.equal(n('材'.repeat(21)).bytes,63)
  assert.equal(n('材'.repeat(21)).error,null)
  assert.match(n('材'.repeat(21)+'!').error,/63/)
  for(const bad of ['', ' ', '\u3000','\u00A0',' a','a ','a\u007f','a\u0085','a\0','a\nb','\ud800','\udfff'])
    assert.equal(typeof n(bad).error,'string')
  assert(n(name,[name]).error)
  assert.equal(n('é',['e\u0301']).error,null)
  assert.equal(n('A',['a']).error,null)
  assert.equal(n(name+'🌞').error,null)
})

test('strict sRGB #RRGGBB to linear Blender RGB with no alpha field; no malformed default fallback',()=>{
  const {materialCreateLinearRgb:convert}=logic
  assert.deepEqual(convert('#000000'),[0,0,0])
  assert.deepEqual(convert('#ffffff'),[1,1,1])
  assert.deepEqual(convert(hex),[1,0,linear128])
  assert(Math.abs(convert('#0a0000')[0]-(10/255/12.92))<1e-15)
  assert(Math.abs(convert('#0b0000')[0]-(((11/255+0.055)/1.055)**2.4))<1e-15)
  for(const bad of ['#fff','#12345600','FF0080',' #abcdef','#abcdef ','#abcdef\n','#abcdex','rgb(0,0,0)',null])assert.equal(convert(bad),null)
})

test('zero slots/mesh without faces supported, first-slot warning scope has exact count, known names are only current rows',()=>{
  const zero=admit(state({info:empty})).scope
  assert.equal(zero.slotCount,0);assert.equal(zero.faceCount,12);assert.equal(zero.activeIndex,null)
  assert.equal(admit(state({info:empty,faceCount:0})).scope.faceCount,0)
  assert.deepEqual(admit(state()).scope.knownNames,[a.name,'被覆盖的 底层材质'])
  const cap={slots:Array.from({length:logic.MATERIAL_CREATE_SLOT_LIMIT},(_,index)=>({index,link:'DATA',material:null,dataMaterialName:null})),
    activeIndex:0,block:null}
  assert.match(admit(state({info:cap})).reason,/上限/)
  for(const patch of [{createBlock:undefined},{createBlock:'当前网格含隐藏元素'},{enabled:false},{display:'edit'},
    {faceCount:undefined},{info:{...existing,activeIndex:null}},{info:{...empty,block:'预览'}}])
    assert.equal(admit(state(patch)).scope,null)
})

test('command exact linear payload, immutable scope, blocked stale object/revision/known slots/activity and ABA invalidation',()=>{
  const captured=admit(state()).scope, draft={scope:captured,name,hex}
  assert(Object.isFrozen(captured)&&Object.isFrozen(captured.knownNames))
  assert.deepEqual(logic.materialCreateCommand(draft,state(),readMaterialSlots),
    {op:'material_slot_create',object:'原始对象 模型',revision:3,data:{name,color:[1,0,linear128]}})
  for(const variant of [{object:'另一对象'},{epoch:7},{revision:4},{info:empty},{faceCount:13},
    {info:{...existing,activeIndex:0}},{info:{...existing,slots:[existing.slots[0],{...existing.slots[1],dataMaterialName:'另一个'}]}},
    {enabled:false},{display:'edit'}])
    assert.equal(logic.materialCreateCommand(draft,state(variant),readMaterialSlots),null)
  assert.equal(logic.materialCreateCommand(draft,state(),readMaterialSlots,true),null)
  assert.equal(logic.materialCreateCommand({...draft,name:a.name},state(),readMaterialSlots),null)
  assert.equal(logic.materialCreateCommand({...draft,name:'被覆盖的 底层材质'},state(),readMaterialSlots),null)
  assert.equal(logic.materialCreateCommand({...draft,hex:'#123'},state(),readMaterialSlots),null)
})

test('actual dialog compiles and blocks IME partial/cancel/stale/invalid color, first-slot alert disappears without native faces',()=>{
  const source=fs.readFileSync(new URL('../../../src/modules/mat-06/MaterialCreateDialog.vue',import.meta.url),'utf8')
  const {descriptor,errors}=parse(source,{filename:'MaterialCreateDialog.vue'})
  assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id:'mat06-create'})
  const template=compileTemplate({source:descriptor.template.content,filename:'MaterialCreateDialog.vue',id:'mat06-create',
    compilerOptions:{bindingMetadata:script.bindings}})
  assert.deepEqual(template.errors,[])
  assert.deepEqual(compileStyle({source:descriptor.styles[0].content,filename:'MaterialCreateDialog.vue',id:'mat06-create',scoped:true}).errors,[])
  assert(template.code.includes('onUpdate:open')&&template.code.includes('firstWithFaces'))
  const props=reactive({open:true,session:admit(state({info:empty})).scope,name:'已输入',hex,disabled:false,stale:false,reason:null})
  const sent=[]
  const args={...logic,computed,ref,watch,useId:()=>String(Math.random()),defineProps:()=>props,defineEmits:()=> (kind,value)=>{
    if(kind==='update:name')props.name=value
    else if(kind==='update:hex')props.hex=value
    else sent.push([kind,props.name,props.hex])
  }}
  const api=new Function(...Object.keys(args),descriptor.scriptSetup.content.replace(/^import.*$/gm,'')+
    '\nreturn {nameDraft,hexDraft,nameComposing,colorComposing,canConfirm,firstWithFaces,chooseColor,keepIme,confirm}')( ...Object.values(args))
  const input=Object.assign(new EventTarget(),{tagName:'INPUT',type:'text',value:props.name})
  vModelText.created(input,{modifiers:{}},{props:{'onUpdate:modelValue':value=>{api.nameDraft.value=value}}})
  input.addEventListener('compositionstart',()=>{api.nameComposing.value=true})
  input.addEventListener('compositionend',()=>{api.nameComposing.value=false})
  input.dispatchEvent(new Event('compositionstart'));input.value=name;input.dispatchEvent(new Event('input'))
  assert.equal(props.name,'已输入');assert.equal(api.canConfirm.value,false)
  let imeEscapePrevented=false;api.keepIme({preventDefault(){imeEscapePrevented=true}});assert(imeEscapePrevented)
  api.confirm();assert.equal(sent.length,0)
  input.dispatchEvent(new Event('compositionend'));assert.equal(props.name,name)
  assert.equal(api.firstWithFaces.value,true)
  api.confirm();assert.deepEqual(sent,[['confirm',name,hex]])
  props.hex='#123';api.confirm();assert.equal(sent.length,1)
  api.chooseColor({target:{value:'#112233'}});assert.equal(props.hex,'#112233')
  props.stale=true;api.confirm();assert.equal(sent.length,1)
  props.open=false;props.stale=false;api.confirm();assert.equal(sent.length,1)
  props.session=admit(state({info:empty,faceCount:0})).scope;assert.equal(api.firstWithFaces.value,false)
  props.session=admit(state()).scope;assert.equal(api.firstWithFaces.value,false)
})

test('MAT06 entry compiles outside the native empty-slot rail and still exposes MAT01/02/03 operations',()=>{
  const source=fs.readFileSync(new URL('../../../src/modules/mat-01/MaterialSlotsPanel.vue',import.meta.url),'utf8')
  const create=source.indexOf('class="material-attach-button material-create-append"')
  assert(create>source.indexOf('class="material-id-section"'))
  assert.match(source.slice(create),/新建纯色材质并追加 DATA 槽…/u)
  assert(source.indexOf('添加空材质槽')<source.indexOf('当前网格没有材质槽。'))
  assert(source.includes("emit('create')")&&source.includes("emit('activate'")&&source.includes("emit('assign'"))
  const {descriptor,errors}=parse(source,{filename:'MaterialSlotsPanel.vue'})
  assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id:'mat06-entry'})
  assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'MaterialSlotsPanel.vue',id:'mat06-entry',
    compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
})
