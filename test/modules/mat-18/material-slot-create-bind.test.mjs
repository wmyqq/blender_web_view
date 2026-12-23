import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {readMaterialSlots} from '../../../src/modules/mat-01/material-slots-ui.mjs'
import * as mat06 from '../../../src/modules/mat-06/material-slot-create.mjs'
import * as createBind from '../../../src/modules/mat-18/material-slot-create-bind.mjs'

const base=new URL('../../../',import.meta.url)
const require=createRequire(new URL('package.json',base))
const {computed,ref,reactive,watch,effectScope}=require('vue')
const {vModelText}=require('@vue/runtime-dom')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const name='机壳 e\u0301 + 🌐'
const old='机壳 é + 🌐'
const object='原生模型'
const hex='#2C80E5'
const color=mat06.materialCreateLinearRgb(hex)
const rgba=[...color.map(Math.fround),1]
const empty=index=>({index,link:'DATA',material:null,dataMaterialName:null})
const full=(index,name=old,patch={})=>({index,link:'DATA',material:{name,useNodes:true,origin:'LOCAL',diffuseColor:rgba,...patch},
  dataMaterialName:name})
const info={slots:[full(0),empty(1),empty(2)],activeIndex:1,block:null}
const state=(patch={})=>({info,enabled:true,display:'object',object,workspace:'layout',epoch:4,revision:17,faceCount:6,createBindBlock:null,...patch})
const eligible=s=>createBind.materialCreateBindEligibility(s,readMaterialSlots)
const draft=s=>({scope:eligible(s).scope,name,hex})
const command=(d,s,stale=false)=>createBind.materialCreateBindCommand(d,s,readMaterialSlots,stale)

test('fills existing true empty active DATA, including slot 128, with MAT06 exact name and linear color rather than appending',()=>{
  const s=state(), d=draft(s)
  assert(Object.isFrozen(d.scope)&&Object.isFrozen(d.scope.knownNames))
  assert.deepEqual(d.scope.knownNames,[old])
  assert.deepEqual(command(d,s),{op:'material_slot_create_bind',object,revision:17,data:{index:1,fromCount:3,name,color}})
  assert.equal(info.slots[1].material,null)
  assert.equal(info.slots.length,3)
  const cap=state({faceCount:0,info:{activeIndex:127,block:null,slots:Array.from({length:128},(_,i)=>empty(i))}})
  assert.deepEqual(command(draft(cap),cap).data,{index:127,fromCount:128,name,color})
  assert.deepEqual(command({...d,name:'材'.repeat(21),hex:'#000000'},s).data.color,[0,0,0])
  assert.deepEqual(command({...d,hex:'#ffffff'},s).data.color,[1,1,1])
  for(const bad of ['',old,'材'.repeat(21)+'X',' x','x ','a\u0000','a\u0085','\ud800'])
    assert.equal(command({...d,name:bad},s),null,bad)
  for(const bad of ['#123','#12aa34ef',' #2C80E5','2C80E5','rgba(0,1,1,1)'])
    assert.equal(command({...d,hex:bad},s),null,bad)
})

test('refuses backend blocks, unknown capability, no activity, occupied slots, OBJECT even if effectively empty, shared and hidden states',()=>{
  for(const changes of [{display:'edit'},{enabled:false},{workspace:''},{faceCount:undefined},
    {createBindBlock:undefined},{createBindBlock:'共享 Mesh 不支持'},{createBindBlock:'存在隐藏 Object 指针'}, {createBindBlock:'原始面索引异常'},
    {info:{...info,activeIndex:0}},{info:{...info,activeIndex:null}},{info:{slots:[],activeIndex:null,block:null}},
    {info:{...info,slots:[full(0),{...empty(1),link:'OBJECT'},empty(2)]}},
    {info:{...info,slots:[full(0),{...empty(1),link:'OBJECT',dataMaterialName:'下层材质'},empty(2)]}},
  ])assert.equal(eligible(state(changes)).scope,null)
  assert.match(eligible(state({createBindBlock:'共享 Mesh 不支持'})).reason,/共享/)
})

test('captured object, epoch, native rows, active index, mode, face count, workspace and revision must all be current',()=>{
  const s=state(), d=draft(s)
  for(const changes of [{object:'另一对象'},{epoch:5},{revision:18},{workspace:'modeling'},{faceCount:7},{display:'edit'},
    {info:{...info,activeIndex:2}},{info:{...info,slots:[full(0,'改过的旧材质'),empty(1),empty(2)]}},
    {info:{...info,slots:[full(0),full(1,name),empty(2)]}},
  ])assert.equal(command(d,state(changes)),null)
  assert.equal(command(d,s,true),null)
  assert.equal(command(null,s),null)
})

test('only R+1 native create-bind summary and actual expected rows succeed; wrong color, alpha, other slot edits or counts rejected',()=>{
  const scope=draft(state()).scope
  const receipt={index:1,name,diffuseColor:rgba}
  const saved={revision:18,mesh:{name:object,count:[8,12,scope.faceCount],
    materialSlotInfo:{...info,slots:[full(0),full(1,name),empty(2)]}},materialSlotCreateBind:receipt}
  const matches=value=>createBind.matchesMaterialCreateBindReceipt(value,scope,name,hex,readMaterialSlots)
  assert(matches(saved))
  for(const bad of [
    {...saved,revision:19},{...saved,materialSlotCreateBind:{...receipt,index:2}},{...saved,materialSlotCreateBind:{...receipt,name:old}},
    {...saved,materialSlotCreateBind:{...receipt,diffuseColor:[...color,1]}},
    {...saved,materialSlotCreateBind:{...receipt,diffuseColor:[...rgba.slice(0,3),.5]}},
    {...saved,mesh:{...saved.mesh,name:'另一个网格'}},{...saved,mesh:{...saved.mesh,count:[8,12,7]}},
    ...[
      {...saved.mesh.materialSlotInfo,activeIndex:0},
      {...saved.mesh.materialSlotInfo,slots:[full(0),full(1,name,{useNodes:false}),empty(2)]},
      {...saved.mesh.materialSlotInfo,slots:[full(0),full(1,name,{origin:'LINKED'}),empty(2)]},
      {...saved.mesh.materialSlotInfo,slots:[full(0),full(1,name,{diffuseColor:[0,0,0,1]}),empty(2)]},
      {...saved.mesh.materialSlotInfo,slots:[empty(0),full(1,name),empty(2)]},
      {...saved.mesh.materialSlotInfo,slots:[full(0),full(1,name),empty(2),empty(3)]},
    ].map(materialSlotInfo=>({...saved,mesh:{...saved.mesh,materialSlotInfo}})),
  ])assert.equal(matches(bad),false)
})

function inspect(text,file){
  const {descriptor,errors}=parse(text,{filename:file})
  assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id:'mat18'})
  assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:file,id:'mat18',
    compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
  for(const style of descriptor.styles)
    assert.deepEqual(compileStyle({source:style.content,filename:file,id:'mat18',scoped:style.scoped}).errors,[])
  return descriptor
}

test('derived Vue dialog guards exact target, IME, cancel/stale and describes effects on already assigned native faces',t=>{
  const source=fs.readFileSync(new URL('src/modules/mat-18/MaterialCreateBindDialog.vue',base),'utf8')
  assert.match(source,/from '..\/mat-06\/material-slot-create\.mjs'/)
  const compiled=inspect(source,'MaterialCreateBindDialog.vue')
  assert.match(compiled.template.content,/活动空槽.*session\.index/)
  assert.match(compiled.template.content,/已经使用此槽的面会立即显示新色；所有面的材质槽索引保持不变/)
  assert.match(compiled.template.content,/不追加槽，不替换现有材质，也不改变活动槽/)
  assert.doesNotMatch(compiled.template.content,/第一个材质槽|设为活动|新增槽/)
  const props=reactive({open:true,session:eligible(state()).scope,name:'临时文字',hex,disabled:false,stale:false,reason:null})
  const sent=[]
  const args={...mat06,computed,ref,watch,useId:()=>'test',defineProps:()=>props,defineEmits:()=>(kind,value)=>{
    if(kind==='update:name')props.name=value
    else if(kind==='update:hex')props.hex=value
    else sent.push([kind,value,props.name,props.hex])
  }}
  const scope=effectScope();t.after(()=>scope.stop())
  const ui=scope.run(()=>new Function(...Object.keys(args),compiled.scriptSetup.content.replace(/^import.*$/gm,'')+
    '\nreturn {nameDraft,hexDraft,nameComposing,colorComposing,canConfirm,hasOriginalFaces,chooseColor,keepIme,confirm}')( ...Object.values(args)))
  assert(ui.hasOriginalFaces.value)
  const text=Object.assign(new EventTarget(),{tagName:'INPUT',type:'text',value:props.name})
  vModelText.created(text,{modifiers:{}},{props:{'onUpdate:modelValue':value=>{ui.nameDraft.value=value}}})
  text.addEventListener('compositionstart',()=>{ui.nameComposing.value=true})
  text.addEventListener('compositionend',()=>{ui.nameComposing.value=false})
  text.dispatchEvent(new Event('compositionstart'));text.value=name;text.dispatchEvent(new Event('input'))
  ui.confirm();assert.equal(props.name,'临时文字');assert.equal(sent.length,0)
  let prevented=false;ui.keepIme({preventDefault(){prevented=true}});assert(prevented)
  text.dispatchEvent(new Event('compositionend'));assert.equal(props.name,name)
  ui.confirm();assert.deepEqual(sent,[['confirm',props.session,name,hex]])
  props.hex='#123';ui.confirm();assert.equal(sent.length,1)
  ui.chooseColor({target:{value:hex}});assert.equal(props.hex,hex)
  ui.colorComposing.value=true;ui.confirm();assert.equal(sent.length,1)
  ui.colorComposing.value=false;props.stale=true;ui.confirm();assert.equal(sent.length,1)
  props.open=false;props.stale=false;ui.confirm();assert.equal(sent.length,1)
  props.session=eligible(state({faceCount:0})).scope;assert(!ui.hasOriginalFaces.value)
  props.open=true;props.session={...props.session,index:3};assert(!ui.canConfirm.value)
})

test('Material panel candidate compiles; maintains both append commands and existing bind while exposing actual active empty DATA control',()=>{
  const source=fs.readFileSync(new URL('src/modules/mat-01/MaterialSlotsPanel.vue',base),'utf8')
  const {template,scriptSetup}=inspect(source,'MaterialSlotsPanel.vue')
  const declare=scriptSetup.content.match(/^const emit=defineEmits\(\[(.*)\]\)$/m)
  assert(declare)
  const events=[...declare[1].matchAll(/['"]([^'"]+)['"]/g)].map(match=>match[1])
  assert.equal(new Set(events).size,events.length)
  for(const expected of ['rename-material','remove-slot','slot-selection','activate','assign','create','edit-color','attach',
    'move-slot','change-link-mode','add-empty-slot','bind-existing','create-bind'])assert(events.includes(expected),expected)
  assert.match(template.content,/v-if="createBindAvailability&&trueEmptyData"/)
  assert.match(template.content,/新建纯色并填入此槽…/)
  assert.match(template.content,/绑定已有材质到活动空槽…/)
  assert.match(template.content,/新建纯色材质并追加 DATA 槽…/)
  assert.match(template.content,/追加已有材质…/)
  assert.match(template.content,/正在新建材质并填入此槽，等待 Blender 读回/)
  assert.match(scriptSetup.content,/!props.createBindPending&&props.createBindAvailability\?\.scope\?\.index===active.value.index/)
})
