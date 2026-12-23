import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {readMaterialSlots} from '../../../src/modules/mat-01/material-slots-ui.mjs'
import {MATERIAL_REUSE_QUERY_LIMIT_BYTES,validMaterialReuseQuery} from '../../../src/modules/mat-09/material-slot-attach.mjs'
import * as bind from '../../../src/modules/mat-17/material-slot-bind.mjs'

const base=new URL('../../../',import.meta.url)
const require=createRequire(new URL('package.json',base))
const {computed,ref,reactive,watch}=require('vue')
const {vModelText}=require('@vue/runtime-dom')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const exact=' 青 e\u0301 + 🌱 '
const alt=' 青 é + 🌱 '
const material={name:exact,origin:'LOCAL',useNodes:true,diffuseColor:[.11,.23,.45,1]}
const empty=index=>({index,link:'DATA',material:null,dataMaterialName:null})
const full=(index,m=material)=>({index,link:'DATA',material:m,dataMaterialName:m.name})
const info={slots:[full(0),empty(1),empty(2)],activeIndex:1,block:null}
const state=(patch={})=>({info,enabled:true,display:'object',object:'原生角色 01',workspace:'layout',epoch:4,revision:20,
  faceCount:6,bindBlock:null,catalogRequest:7,query:'',...patch})
const admissible=s=>bind.materialBindEligibility(s,readMaterialSlots)
const context=s=>bind.materialBindRequestContext(admissible(s).scope,s.catalogRequest,s.query)
const response=(ctx,names=[exact,alt],changes={})=>({object:ctx.object,revision:ctx.revision,q:ctx.q,
  materials:names.map(name=>({name})),truncated:false,block:null,...changes})
const catalog=(s,names=[exact,alt],changes={})=>{
  const ctx=context(s)
  return bind.readMaterialBindCatalog(response(ctx,names,changes),ctx,ctx).catalog
}
const draft=s=>({scope:admissible(s).scope,name:exact,catalog:catalog(s)})
const command=(d,s,stale=false)=>bind.materialBindCommand(d,s,readMaterialSlots,stale)

test('active true empty DATA can bind existing name at exact index, including 128 slots without needing append eligibility',()=>{
  const baseState=state(), d=draft(baseState)
  assert.deepEqual(command(d,baseState),{op:'material_slot_bind',object:'原生角色 01',revision:20,
    data:{index:1,fromCount:3,name:exact}})
  assert.deepEqual(d.scope.localMaterialNames,[exact])
  assert(Object.isFrozen(d.scope)&&Object.isFrozen(d.scope.sourceSlots)&&Object.isFrozen(d.scope.sourceSlots[0].material.diffuseColor))
  const cap=state({info:{activeIndex:127,block:null,slots:Array.from({length:128},(_,i)=>empty(i))},faceCount:0})
  assert.deepEqual(command(draft(cap),cap).data,{index:127,fromCount:128,name:exact})
  assert.equal(d.scope.sourceSlots[1].material,null)
  assert.equal(info.slots.length,3)
})

test('occupied DATA and empty OBJECT explicitly refused; native shared/linked/latent/hidden blocks are authoritative',()=>{
  for(const over of [{display:'edit'},{enabled:false},{workspace:''},{bindBlock:undefined},
    {bindBlock:'共享网格不能绑定'},{bindBlock:'存在潜伏 Object 指针'},{bindBlock:'链接对象不能写入'},
    {info:{...info,activeIndex:0}},
    {info:{...info,slots:[full(0),{...empty(1),link:'OBJECT'},empty(2)]}},
    {info:{...info,slots:[full(0),{...empty(1),link:'OBJECT',dataMaterialName:'底层材质'},empty(2)]}},
    {info:{slots:[],activeIndex:null,block:null}},
    {info:{...info,slots:[full(0),{...empty(1),dataMaterialName:'不一致的真实指针'},empty(2)]}},
  ])assert.equal(admissible(state(over)).scope,null)
  assert.match(admissible(state({info:{...info,activeIndex:0}})).reason,/不替换/)
  assert.match(admissible(state({info:{...info,slots:[full(0),{...empty(1),link:'OBJECT'},empty(2)]}})).reason,/不写 OBJECT/)
})

test('uses MAT09 raw search grammar with an extra binding target, block and R/object/q/slot/request ABA guards',()=>{
  const s=state({query:' 青 '})
  const first=context(s)
  assert.equal(first.q,' 青 ');assert.equal(first.index,1)
  assert.equal(context(state({query:'砂'.repeat(21)+'x'})),null)
  const incoming=response(first,[exact,alt],{truncated:true})
  const accepted=bind.readMaterialBindCatalog(incoming,first,first).catalog
  assert.deepEqual(accepted.entries.map(x=>x.name),[exact,alt])
  assert.equal(accepted.truncated,true)
  assert.equal(bind.readMaterialBindCatalog({...incoming,index:2},first,first).catalog,null)
  assert.equal(bind.readMaterialBindCatalog({...incoming,q:'青'},first,first).catalog,null)
  assert.equal(bind.readMaterialBindCatalog({...incoming,block:'拒绝绑到此槽'},first,first).reason,'拒绝绑到此槽')
  assert.equal(bind.readMaterialBindCatalog({...incoming,materials:[{name:exact},{name:exact}]},first,first).catalog,null)
  assert.equal(bind.readMaterialBindCatalog(incoming,first,{...first,request:9}).catalog,null)
  assert.equal(bind.readMaterialBindCatalog(incoming,first,{...first,index:2}).catalog,null)
})

test('exact listed native names, same selected slot/revision/workspace/table, no stale or retargeting on send',()=>{
  const s=state(), d=draft(s)
  for(const changes of [{object:'另一对象'},{revision:21},{epoch:5},{workspace:'modeling'},{faceCount:7},{display:'edit'},
    {query:'青'},{catalogRequest:8},{info:{...info,activeIndex:2}},
    {info:{...info,slots:[full(0,{...material,name:'别的材质'}),empty(1),empty(2)]}},
    {info:{...info,slots:[full(0),full(1),empty(2)]}},
  ])assert.equal(command(d,state(changes)),null)
  for(const name of [exact.trim(),'unknown','青',''])assert.equal(command({...d,name},s),null)
  assert.equal(command(d,s,true),null)
  assert.equal(command({...d,catalog:null},s),null)
  assert.doesNotMatch(JSON.stringify(command(d,s)),/material_slot_attach|append|newName/)
})

test('only an authoritative R+1 receipt that fills exactly one active DATA slot and leaves all other slots passes',()=>{
  const s=state(), d=draft(s)
  const good={revision:21,mesh:{name:s.object,count:[8,9,s.faceCount],
    materialSlotInfo:{...info,slots:[full(0),full(1),empty(2)]}},materialSlotBind:{index:1,name:exact}}
  const matches=value=>bind.matchesMaterialBindReceipt(value,d.scope,exact,readMaterialSlots)
  assert(matches(good))
  for(const bad of [
    {...good,revision:20},{...good,materialSlotBind:{index:2,name:exact}},
    {...good,materialSlotBind:{index:1,name:alt}},
    {...good,mesh:{...good.mesh,name:'另一个网格'}},
    {...good,mesh:{...good.mesh,count:[8,9,7]}},
    {...good,mesh:{...good.mesh,materialSlotInfo:{...info,activeIndex:0,slots:[full(0),full(1),empty(2)]}}},
    {...good,mesh:{...good.mesh,materialSlotInfo:{...info,slots:[full(0),full(1),empty(2),empty(3)]}}},
    {...good,mesh:{...good.mesh,materialSlotInfo:{...info,slots:[empty(0),full(1),empty(2)]}}},
    {...good,mesh:{...good.mesh,materialSlotInfo:{...info,slots:[full(0),full(1,{...material,origin:'LINKED'}),empty(2)]}}},
  ])assert.equal(matches(bad),false)
})

function inspect(source,file){
  const {descriptor,errors}=parse(source,{filename:file});assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id:'mat17-bind'})
  const compiled=compileTemplate({source:descriptor.template.content,filename:file,id:'mat17-bind',
    compilerOptions:{bindingMetadata:script.bindings}})
  assert.deepEqual(compiled.errors,[])
  for(const style of descriptor.styles)assert.deepEqual(compileStyle({source:style.content,filename:file,id:'mat17-bind',scoped:style.scoped}).errors,[])
  return descriptor
}

test('actual MAT09-derived chooser compiles and requires a fresh explicit item; IME, recycled query and stale slot cannot confirm',()=>{
  const artifact=fs.readFileSync(new URL('src/modules/mat-17/MaterialBindDialog.vue',base),'utf8')
  const descriptor=inspect(artifact,'MaterialBindDialog.vue')
  assert.match(descriptor.scriptSetup.content,/from ['"]\.\.\/mat-09\/material-slot-attach\.mjs['"]/)
  assert.match(descriptor.template.content,/按材质显示或渲染时，已经使用此槽的面会立即采用所选材质；原有面的材质槽索引保持不变/)
  assert.match(descriptor.template.content,/不追加槽、不新建材质，也不替换其他槽中的材质/)
  assert.doesNotMatch(descriptor.template.content,/设为活动|新增槽|追加独立槽/)
  const s=state(), props=reactive({
    open:true,session:admissible(s).scope,catalog:catalog(s),request:s.catalogRequest,query:s.query,
    selectedName:null,disabled:false,stale:false,reason:null,loading:false,error:null,
  })
  const sent=[]
  const key={'update:query':'query','update:selectedName':'selectedName'}
  const args={computed,ref,watch,useId:()=>'test',MATERIAL_REUSE_QUERY_LIMIT_BYTES,validMaterialReuseQuery,
    defineProps:()=>props,defineEmits:()=>(kind,value)=>{if(key[kind])props[key[kind]]=value;else sent.push([kind,props.selectedName,value])}}
  const ui=new Function(...Object.keys(args),descriptor.scriptSetup.content.replace(/^import.*$/gm,'')+
    '\nreturn {queryModel,composing,canConfirm,hasOriginalFaces,selectMaterial,confirm,localSlotCount}')( ...Object.values(args))
  assert.equal(ui.hasOriginalFaces.value,true)
  ui.confirm();assert.equal(sent.length,0)
  ui.selectMaterial({target:{value:exact.trim()}});assert(!ui.canConfirm.value)
  ui.selectMaterial({target:{value:exact}});assert.equal(ui.localSlotCount.value,1)
  assert(ui.canConfirm.value);ui.confirm();assert.deepEqual(sent,[['confirm',exact,props.session]])
  assert.strictEqual(sent[0][2],props.session)
  const input=Object.assign(new EventTarget(),{tagName:'INPUT',type:'search',value:props.query})
  vModelText.created(input,{modifiers:{}},{props:{'onUpdate:modelValue':value=>{ui.queryModel.value=value}}})
  input.addEventListener('compositionstart',()=>{ui.composing.value=true})
  input.addEventListener('compositionend',()=>{ui.composing.value=false})
  input.dispatchEvent(new Event('compositionstart'));input.value='青';input.dispatchEvent(new Event('input'))
  ui.confirm();assert.equal(sent.length,1);assert.equal(props.query,'')
  input.dispatchEvent(new Event('compositionend'));assert.equal(props.query,'青');assert.equal(props.selectedName,null)
  props.query='';props.request++;props.selectedName=exact
  ui.confirm();assert.equal(sent.length,1)
  props.request=s.catalogRequest;props.session=admissible(state({info:{...info,activeIndex:2}})).scope
  assert(!ui.canConfirm.value)
  props.session=admissible(s).scope;props.stale=true;ui.confirm();assert.equal(sent.length,1)
  props.stale=false;props.open=false;ui.confirm();assert.equal(sent.length,1)
  props.session=admissible(state({faceCount:0})).scope;assert(!ui.hasOriginalFaces.value)
})

test('checkout Material panel compiles the distinct bind action and preserves MAT09/14/15/16 controls',()=>{
  const target=fs.readFileSync(new URL('src/modules/mat-01/MaterialSlotsPanel.vue',base),'utf8')
  const panel=inspect(target,'MaterialSlotsPanel.vue')
  const declaration=panel.scriptSetup.content.match(/^const emit=defineEmits\(\[(.*)\]\)$/m)
  assert(declaration)
  const events=[...declaration[1].matchAll(/['"]([^'"]+)['"]/g)].map(match=>match[1])
  assert.equal(new Set(events).size,events.length)
  for(const expected of ['rename-material','remove-slot','slot-selection','activate','assign','create','edit-color','attach',
    'move-slot','change-link-mode','add-empty-slot','bind-existing'])assert(events.includes(expected),expected)
  assert.match(panel.template.content,/v-if="bindAvailability&&trueEmptyData"/)
  assert.match(panel.template.content,/绑定已有材质到活动空槽…/)
  assert.match(panel.template.content,/增加|添加空材质槽/)
  assert.match(panel.template.content,/追加已有材质/)
})
