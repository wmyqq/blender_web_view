import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {materialRenameEligibility,sameMaterialRenameScope,materialRenameCommand,validMaterialRenameSession,
  matchesMaterialRenameReceipt,validateMaterialRenameName} from '../../../src/modules/mat-11/material-slot-rename.mjs'
import {readMaterialSlots} from '../../../src/modules/mat-01/material-slots-ui.mjs'

const checkout=new URL('../../../',import.meta.url)
const require=createRequire(new URL('package.json',checkout))
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const {computed,ref,reactive}=require('vue')
const old='  Named Old  '
const mat={name:old,useNodes:true,origin:'LOCAL',diffuseColor:[.235,.46,.75,1]}
const other={name:'Already in Slot',useNodes:true,origin:'LOCAL',diffuseColor:[.7,.21,.46,1]}
const slot=(mat,index)=>({index,link:'DATA',material:mat,dataMaterialName:mat?.name??null})
const info=(rows=[slot(other,0),slot(mat,1)],activeIndex=1)=>({slots:rows,activeIndex,block:null})
const state=(patch={})=>({object:' 原始对象 ',workspace:'layout',epoch:5,revision:19,display:'object',
  faceCount:7,enabled:true,renameBlock:null,info:info(),...patch})
const eligible=s=>materialRenameEligibility(s,readMaterialSlots)
const draft=(s,n)=>({scope:eligible(s).scope,newName:n})
const command=(d,s,sticky=false)=>materialRenameCommand(d,s,readMaterialSlots,sticky)

test('exact old name, exact unicode/case and UTF-8 bytes; no trim, normalization, or hidden suffix',()=>{
  const s=state(),sc=eligible(s).scope
  assert.equal(sc.fromName,old)
  for(const [name,bytes] of [['材'.repeat(21),63],['😀'.repeat(15)+'材',63],
    ['Cafe\u0301',6],['Café',5],['Name With  Space',16],['Middle\ufeffInside',15]]){
    const parsed=validateMaterialRenameName(name,sc)
    assert.equal(parsed.name,name)
    assert.equal(parsed.bytes,bytes)
    assert.deepEqual(command(draft(s,name),s),{op:'material_slot_rename',object:s.object,revision:s.revision,
      data:{index:1,fromName:old,newName:name}})
  }
  assert.ok(validateMaterialRenameName(old,sc).unchanged)
  assert.equal(command(draft(s,old),s),null)
  for(const [name,reason] of [
    ['',/请输入/],['材'.repeat(22),/63/],['😀'.repeat(16),/63/],['x'.repeat(4097),/63/],
    ['.Hidden',/句点/],['  New',/空白/],['New\u00a0',/空白/],['\ufeffNew',/空白/],
    ['New\nName',/控制/],['New\u0085Name',/控制/],['New\tName',/控制/],
    ['New\u007fName',/控制/],['Bad\ud800Name',/Unicode/],['Already in Slot',/已使用/],
  ]){
    assert.match(validateMaterialRenameName(name,sc).error,reason)
    assert.equal(command(draft(s,name),s),null)
  }
  const caseState=state({info:info([slot(other,0),slot({...mat,name:'Copper'},1)])})
  assert.equal(command(draft(caseState,'COPPER'),caseState).data.newName,'COPPER')
})

test('only authoritative local standard DATA material; old non-dot names remain literal',()=>{
  for(const patch of [
    {enabled:false},{display:'edit'},{renameBlock:undefined},{renameBlock:'此材质被其他对象共享，未重命名。'},
    {info:info([slot(other,0),slot(null,1)])},
    {info:info([slot(other,0),slot({...mat,name:'.Hidden'},1)])},
    {info:info([slot(other,0),slot({...mat,useNodes:false},1)])},
    {info:info([slot(other,0),slot({...mat,origin:'LINKED'},1)])},
    {info:info([slot(other,0),{...slot(mat,1),link:'OBJECT'}])},
  ])assert.equal(eligible(state(patch)).scope,null)
  const s=state({info:info([slot(other,0),slot({...mat,name:'Raw\nOld'},1)])})
  assert.equal(command(draft(s,'New'),s).data.fromName,'Raw\nOld')
})

test('newer object/version/workspace/active/table or sticky ABA never retargets a draft',()=>{
  const s=state(),captured=draft(s,'Proposed Material')
  assert.ok(validMaterialRenameSession(captured.scope))
  for(const current of [
    state({object:'Other Object'}),state({revision:20}),state({epoch:6}),state({workspace:'model'}),
    state({faceCount:8}),state({info:info([slot(other,0),slot(mat,1)],0)}),
    state({info:info([slot(other,0),slot(mat,1),slot(null,2)])}),
    state({info:info([slot(other,0),slot({...mat,diffuseColor:[1,1,1,1]},1)])}),
    state({info:info([slot(other,0),slot({...mat,name:'Same Slot New Identity'},1)])}),
  ]){
    assert.equal(sameMaterialRenameScope(captured.scope,eligible(current).scope),false)
    assert.equal(command(captured,current),null)
  }
  assert.equal(command(captured,s,true),null)
  assert.equal(sameMaterialRenameScope({},{}),false)
})

test('only authority-confirmed name can change in remaining slot metadata and face count',()=>{
  const s=state(),sc=eligible(s).scope,n='Exact New'
  const valid={revision:20,mesh:{name:s.object,count:[10,15,7],materialSlotInfo:info([slot(other,0),slot({...mat,name:n},1)])},
    materialSlotRename:{index:1,fromName:old,newName:n}}
  assert.equal(matchesMaterialRenameReceipt(valid,sc,n,readMaterialSlots),true)
  for(const bad of [
    {...valid,revision:19},
    {...valid,materialSlotRename:{...valid.materialSlotRename,newName:n+'.001'}},
    {...valid,materialSlotRename:{...valid.materialSlotRename,fromName:old.trim()}},
    {...valid,mesh:{...valid.mesh,count:[10,15,8]}},
    {...valid,mesh:{...valid.mesh,materialSlotInfo:info([slot(other,0),slot({...mat,name:n,useNodes:false},1)])}},
    {...valid,mesh:{...valid.mesh,materialSlotInfo:info([slot(other,0),slot({...mat,name:n,diffuseColor:[1,0,0,1]},1)])}},
    {...valid,mesh:{...valid.mesh,materialSlotInfo:info([slot({...other,name:'unexpected'},0),slot({...mat,name:n},1)])}},
  ])assert.equal(matchesMaterialRenameReceipt(bad,sc,n,readMaterialSlots),false)
})

function inspect(source,filename){
  const {descriptor,errors}=parse(source,{filename})
  assert.deepEqual(errors,[])
  const compiled=compileScript(descriptor,{id:'mat11'})
  assert.deepEqual(compileTemplate({source:descriptor.template.content,filename,id:'mat11',
    compilerOptions:{bindingMetadata:compiled.bindings}}).errors,[])
  for(const style of descriptor.styles)assert.deepEqual(compileStyle({
    id:'mat11',filename,source:style.content,scoped:style.scoped}).errors,[])
  return descriptor
}

test('true Vue input gates no-op, IME, disabled/stale and confirms exact names; prior controls remain wired',()=>{
  const s=file=>fs.readFileSync(new URL(file,checkout),'utf8')
  const panel=inspect(s('src/modules/mat-01/MaterialSlotsPanel.vue'),'MaterialSlotsPanel.vue')
  assert.match(panel.template.content,/requestRemove[\s\S]*?requestMaterialRename[\s\S]*?MaterialSlotSelectionControls/u)
  const dia=inspect(fs.readFileSync(new URL('../../../src/modules/mat-11/MaterialSlotRenameDialog.vue',import.meta.url),'utf8'),'MaterialSlotRenameDialog.vue')
  assert.match(dia.template.content,/不会迁移其他项目的按名引用/u)
  assert.match(dia.template.content,/<textarea[^>]*rows="1"/u)
  assert.match(dia.template.content,/@compositionstart="composing=true"/u)
  assert.doesNotMatch(dia.template.content,/\bmaxlength\b|v-model\.trim|@keydown\.enter/u)
  const props=reactive({open:true,session:eligible(state()).scope,newName:old,disabled:false,stale:false,reason:null})
  const events=[]
  const code=dia.scriptSetup.content.replace(/^import[\s\S]*?from ['"][^'"]+['"]\s*$/gm,'')
  const fn=new Function('computed','ref','useId','watch','defineProps','defineEmits','MATERIAL_NAME_LIMIT_BYTES',
    'validMaterialRenameSession','validateMaterialRenameName',code+'\nreturn {canConfirm,composing,confirm,inputChanged,status}')
  const view=fn(computed,ref,()=>'test-id',()=>{},()=>props,()=> (...args)=>events.push(args),63,
    validMaterialRenameSession,validateMaterialRenameName)
  assert.equal(view.canConfirm.value,false)
  view.confirm();assert.equal(events.length,0)
  view.inputChanged({target:{value:' No automatic trim '}})
  assert.deepEqual(events.pop(),['update:newName',' No automatic trim '])
  props.newName='New exact title';view.composing.value=true
  view.confirm();assert.equal(events.length,0)
  view.composing.value=false;props.stale=true
  view.confirm();assert.equal(events.length,0)
  assert.match(view.status.value,/重新打开/)
  props.stale=false;props.disabled=true;view.confirm();assert.equal(events.length,0)
  props.disabled=false;view.confirm()
  assert.deepEqual(events,[['confirm',{scope:props.session,newName:'New exact title'}]])

  const app=inspect(s('src/App.vue'),'App.vue')
  assert.match(app.template.content,/<MaterialSlotRenameDialog[\s\S]*?<MaterialSlotRemoveDialog/u)
  const script=app.scriptSetup.content
  assert.match(script,/watch\(materialRenameEligible[\s\S]*?materialRenameStale.value=true[\s\S]*?flush:'sync'/u)
  const open=script.match(/function openMaterialRename[\s\S]+?(?=function returnMaterialRenameFocus)/u)?.[0]
  assert.ok(open);assert.doesNotMatch(open,/\bedit\(/u)
  const submit=script.match(/async function confirmMaterialRename[\s\S]+?(?=const desc)/u)?.[0]
  assert.ok(submit);assert.match(submit,/materialRenameCommand[\s\S]*?if\(!request\)return[\s\S]*?await edit/u)
  assert.match(submit,/matchesMaterialRenameReceipt/u)
})
