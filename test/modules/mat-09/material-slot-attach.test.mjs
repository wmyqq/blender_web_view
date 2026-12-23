import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {readMaterialSlots} from '../../../src/modules/mat-01/material-slots-ui.mjs'
import * as act from '../../../src/modules/mat-09/material-slot-attach.mjs'
// Source transformation tests retain the previously verified precursors as read-only fixtures.
const patchSource=fs.readFileSync(new URL('./panel-patch.fixture.txt',import.meta.url),'utf8')
const {addMaterialAttachEntry}=await import('data:text/javascript;base64,'+Buffer.from(patchSource).toString('base64'))

const require=createRequire(new URL('../../../package.json',import.meta.url))
const {computed,ref,reactive,watch}=require('vue')
const {vModelText}=require('@vue/runtime-dom')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const exact=' 漆面 #é + '
const alt='漆面 #e\u0301 + '
const linkedSameName={name:exact,diffuseColor:[.2,.5,.25,1],origin:'LINKED',useNodes:true}
const material={...linkedSameName,origin:'LOCAL'}
const info={slots:[
  {index:0,link:'DATA',material,dataMaterialName:exact},
  {index:1,link:'OBJECT',material:linkedSameName,dataMaterialName:null},
  {index:2,link:'DATA',material:null,dataMaterialName:null},
],activeIndex:1,block:null}
const empty={slots:[],activeIndex:null,block:null}
const state=(overrides={})=>({info,enabled:true,display:'object',object:'模型 #1',epoch:5,revision:23,
  faceCount:10,reuseBlock:null,catalogRequest:55,query:'',...overrides})
const eligible=s=>act.materialReuseEligibility(s,readMaterialSlots)
const context=s=>act.materialReuseRequestContext(eligible(s).scope,s.catalogRequest,s.query)
const reply=(c,names=[exact,alt],overrides={})=>({object:c.object,revision:c.revision,q:c.q,
  materials:names.map(name=>({name})),truncated:false,block:null,...overrides})
const directory=(s,names=[exact,alt],overrides={})=>{
  const c=context(s)
  return act.readMaterialReuseCatalog(reply(c,names,overrides),c,c)
}
const command=(s,opts={})=>act.materialReuseCommand({
  scope:eligible(s).scope,name:exact,catalog:directory(s).catalog,...opts,
},s,readMaterialSlots)

test('exact native case/Unicode/whitespace and capped query are not normalized; same name local/linked rows are not assumed same ID',()=>{
  for(const valid of ['', ' ', ' 漆面　', '材'.repeat(21), 'é','e\u0301'])
    assert(act.validMaterialReuseQuery(valid))
  for(const invalid of ['材'.repeat(21)+'!','\ud800','contains\u0000',null])
    assert(!act.validMaterialReuseQuery(invalid))
  const s=state()
  assert.deepEqual(eligible(s).scope.localMaterialNames,[exact])
  assert.deepEqual(directory(s).catalog.entries,[{name:exact},{name:alt}])
  assert.deepEqual(directory(state({query:' #é '}),[exact]).catalog.entries,[{name:exact}])
  assert.equal(directory(state({query:' #é '}),[alt]).catalog,null)
  assert.equal(directory(state({query:'UPPER'}),['notUpper']).catalog,null)
})

test('request generation, echoed q/object/revision and strict directory shape guard late/ABA responses; truncation accepts known-cert exact rows',()=>{
  const first=context(state({query:'漆面'}))
  const afterABA=context(state({query:'漆面',catalogRequest:57}))
  const incoming=reply(first)
  assert.equal(act.readMaterialReuseCatalog(incoming,first,afterABA).catalog,null)
  assert.equal(act.readMaterialReuseCatalog(incoming,first,{...first,epoch:6}).catalog,null)
  for(const changed of [{revision:24},{object:'另一网格'},{q:' 漆面'},{truncated:undefined},
    {materials:[{name:exact},{name:exact}]},{materials:[{name:exact,libraryPath:'/must/not/leak'}]},
    {materials:Array.from({length:129},(_,i)=>({name:'漆面'+i}))}]){
    assert.equal(act.readMaterialReuseCatalog({...incoming,...changed},first,first).catalog,null)
  }
  assert.match(act.readMaterialReuseCatalog({...incoming,block:'超过项目扫描上限'},first,first).reason,/上限/)
  const truncated=act.readMaterialReuseCatalog({...incoming,truncated:true},first,first).catalog
  assert.equal(truncated.truncated,true)
  assert.equal(truncated.entries[0].name,exact)
})

test('command exact native name, base slot count/index; repeat already used local allowed and zero slots sends null source',()=>{
  assert.deepEqual(command(state()),{op:'material_slot_attach',object:'模型 #1',revision:23,
    data:{name:exact,fromCount:3,fromIndex:1}})
  assert.deepEqual(command(state({info:empty,faceCount:0})).data,{name:exact,fromCount:0,fromIndex:null})
  assert.equal(command(state(),{name:exact.trim()}),null)
  assert.equal(command(state(),{name:null}),null)
  assert.equal(command(state(),{catalog:null}),null)
  const proven=state()
  const scope=eligible(proven).scope, catalog=directory(proven).catalog
  const draft={scope,name:exact,catalog}
  for(const changes of [{object:'另一个'},{revision:24},{epoch:6},{display:'edit'},{enabled:false},
    {query:'漆面'},{catalogRequest:57},{faceCount:11},{info:{...info,activeIndex:0}},{info:empty}]){
    assert.equal(act.materialReuseCommand(draft,state(changes),readMaterialSlots),null)
  }
  assert.equal(act.materialReuseCommand(draft,proven,readMaterialSlots,true),null)
})

test('Object mode/only independent writable snapshot from front and native explicit attach block; read-only list untouched',()=>{
  for(const over of [{display:'edit'},{enabled:false},{reuseBlock:undefined},{reuseBlock:'共享Mesh不能追加'},
    {info:{...info,activeIndex:null}},{info:{...info,block:'预览'}},{faceCount:undefined}])
    assert.equal(eligible(state(over)).scope,null)
  assert.equal(readMaterialSlots(state({reuseBlock:'阻塞'}).info).slots.length,3)
})

test('Vue chooser compiles and never auto-selects; exact explicit choice, Chinese IME, stale request and canceled dialog do not submit',()=>{
  const from=fs.readFileSync(new URL('../../../src/modules/mat-09/MaterialAttachDialog.vue',import.meta.url),'utf8')
  const {descriptor,errors}=parse(from,{filename:'MaterialAttachDialog.vue'});assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id:'mat09-attach'})
  const template=compileTemplate({source:descriptor.template.content,filename:'MaterialAttachDialog.vue',id:'mat09-attach',
    compilerOptions:{bindingMetadata:script.bindings}})
  assert.deepEqual(template.errors,[])
  assert.deepEqual(compileStyle({source:descriptor.styles[0].content,filename:'MaterialAttachDialog.vue',id:'mat09-attach',scoped:true}).errors,[])
  assert(from.includes("catalog.truncated")&&from.includes("原来使用默认索引 0"))
  const s=state(), catalog=directory(s,[exact,alt],{truncated:true}).catalog
  const props=reactive({open:true,session:eligible(s).scope,catalog,request:s.catalogRequest,query:'',selectedName:null,
    disabled:false,stale:false,reason:null,loading:false,error:null})
  const sent=[]
  const map={'update:query':'query','update:selectedName':'selectedName'}
  const args={...act,computed,ref,watch,useId:()=>String(Math.random()),defineProps:()=>props,
    defineEmits:()=> (kind,value)=>{if(map[kind])props[map[kind]]=value;else sent.push([kind,props.selectedName])}}
  const ui=new Function(...Object.keys(args),descriptor.scriptSetup.content.replace(/^import.*$/gm,'')+
    '\nreturn {queryModel,composing,canConfirm,entries,selectMaterial,confirm,localSlotCount}')( ...Object.values(args))
  assert.equal(ui.entries.value.length,2)
  ui.confirm();assert.equal(sent.length,0)
  ui.selectMaterial({target:{value:exact.trim()}});assert.equal(ui.canConfirm.value,false)
  ui.selectMaterial({target:{value:exact}});assert.equal(ui.localSlotCount.value,1);ui.confirm()
  assert.deepEqual(sent,[['confirm',exact]])
  const input=Object.assign(new EventTarget(),{tagName:'INPUT',type:'search',value:props.query})
  vModelText.created(input,{modifiers:{}},{props:{'onUpdate:modelValue':value=>{ui.queryModel.value=value}}})
  input.addEventListener('compositionstart',()=>{ui.composing.value=true})
  input.addEventListener('compositionend',()=>{ui.composing.value=false})
  input.dispatchEvent(new Event('compositionstart'));input.value='漆面';input.dispatchEvent(new Event('input'))
  assert.equal(props.query,'')
  ui.confirm();assert.equal(sent.length,1)
  input.dispatchEvent(new Event('compositionend'))
  assert.equal(props.query,'漆面');assert.equal(props.selectedName,null)
  assert.equal(ui.entries.value.length,0)
  props.query='';props.request++
  assert.equal(ui.entries.value.length,0)
  ui.selectMaterial({target:{value:exact}});ui.confirm();assert.equal(sent.length,1)
  props.stale=true;ui.confirm();assert.equal(sent.length,1)
  props.open=false;props.stale=false;ui.confirm();assert.equal(sent.length,1)
})

test('real candidate Material panel retains MAT06 actions and entry discoverable above no-slots message',()=>{
  const file='MaterialSlotsPanel.vue'
  const source=fs.readFileSync(new URL('./panel-mat06.fixture.vue',import.meta.url),'utf8')
  const changed=addMaterialAttachEntry(source)
  for(const event of ['create','assign','activate','attach'])assert(changed.includes("emit('"+event+"'"))
  assert(changed.indexOf('追加已有材质…')<changed.indexOf('当前网格没有材质槽。'))
  const {descriptor,errors}=parse(changed,{filename:file});assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id:'mat09-entry'})
  assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:file,id:'mat09-entry',
    compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
})

test('actual MAT08 candidate retains its exact slot-selection emit and binding while adding attach',()=>{
  const file='MaterialSlotsPanel.vue'
  const original=fs.readFileSync(new URL('./panel-mat08.fixture.vue',import.meta.url),'utf8')
  const source=addMaterialAttachEntry(original)
  const emitLine=/^const emit=defineEmits.*$/m
  assert.equal(source.match(emitLine)?.[0],original.match(emitLine)?.[0].replace(/\]\)$/ ,",'attach'])"))
  assert(source.includes("@pick=\"emit('slot-selection',$event)\""))
  assert(source.includes("emit('edit-color')"))
  assert.throws(()=>addMaterialAttachEntry(source))
  const {descriptor,errors}=parse(source,{filename:file})
  assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id:'mat09-retain-mat08'})
  const template=compileTemplate({source:descriptor.template.content,filename:file,id:'mat09-retain-mat08',
    compilerOptions:{bindingMetadata:script.bindings}})
  assert.deepEqual(template.errors,[])
  assert(template.code.includes("emit('slot-selection',")&&template.code.includes("emit('attach')"))
})

test('MAT09 integrated material panel compiles both MAT08 slot selection and existing-material attachment',()=>{
  const filename='MaterialSlotsPanel.vue'
  const source=fs.readFileSync(new URL('../../../src/modules/mat-01/'+filename,import.meta.url),'utf8')
  const {descriptor,errors}=parse(source,{filename})
  assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id:'mat09-integrated-panel'})
  const result=compileTemplate({source:descriptor.template.content,filename,id:'mat09-integrated-panel',
    compilerOptions:{bindingMetadata:script.bindings}})
  assert.deepEqual(result.errors,[])
  assert(result.code.includes("emit('slot-selection',")&&result.code.includes("emit('attach')"))
})
