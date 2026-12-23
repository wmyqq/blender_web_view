import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import * as createBind from '../../../src/modules/mat-18/material-slot-create-bind.mjs'
import {readMaterialSlots} from '../../../src/modules/mat-01/material-slots-ui.mjs'
import {DEFAULT_MATERIAL_CREATE_HEX,materialCreateLinearRgb} from '../../../src/modules/mat-06/material-slot-create.mjs'

const base=new URL('../../../',import.meta.url)
const require=createRequire(new URL('package.json',base))
const {ref,shallowRef,computed,watch,effectScope}=require('vue')
const {parse}=require('@vue/compiler-sfc')
const read=path=>readFileSync(new URL(path,base),'utf8')
const app=read('src/App.vue')
const {descriptor,errors}=parse(app,{filename:'App.vue'})
assert.deepEqual(errors,[])
const main=descriptor.scriptSetup.content
const start=main.indexOf('const materialCreateBindOpen='),end=main.indexOf('const materialBindOpen=',start+1)
assert(start>=0&&end>start)
const code=main.slice(start,end)
const names=['materialCreateBindOpen','materialCreateBindPending','materialCreateBindStale','materialCreateBindName',
  'materialCreateBindHex','materialCreateBindSession','materialCreateBindControls','openMaterialCreateBind',
  'returnMaterialCreateBindFocus','confirmMaterialCreateBind']
const name='机壳 e\u0301 + 🌱',object='原生对象',hex='#326FC7',color=materialCreateLinearRgb(hex)
const rgba=[...color.map(Math.fround),1]
const empty=index=>({index,link:'DATA',material:null,dataMaterialName:null})
const full=(index,name)=>({index,link:'DATA',material:{name,origin:'LOCAL',useNodes:true,diffuseColor:rgba},dataMaterialName:name})
const raw={activeIndex:1,block:null,slots:[full(0,'原材质'),empty(1),empty(2)]}
function fixture(t){
  const args={ref,shallowRef,computed,watch,readMaterialSlots,...createBind,DEFAULT_MATERIAL_CREATE_HEX,
    objectPicked:ref(true),name:ref(object),vertexGroupDocumentEpoch:ref(4),display:ref('object'),workspace:ref('layout'),
    propTab:ref('material'),writable:ref(true),tool:ref('select'),state:shallowRef({revision:20}),
    mesh:shallowRef({name:object,count:[12,24,7],materialSlotInfo:raw,materialSlotCreateBindBlock:null}),
    materialPending:ref(null),materialMovePending:ref(null),materialSlotFacesPending:ref(null),pendingFrame:ref(null),
    host:shallowRef(null),err:ref(''),status:ref(''),vp:{hasGrab:()=>false},
  }
  for(const key of ['modelLocked','localTarget','numericTransform','insetActive','extrudeActive','slideVertexActive','duplicatePlacement',
    'duplicateElementsActive','regionPending','meshContextOpen','opSearchOpen','weldDialog','deleteDialog','materialAssignPending',
    'materialLinkModePending','materialEmptyAddPending','materialBindPending','materialBindOpen','materialCreateOpen','materialAttachOpen','proportionalSession','knifeScope'])
    args[key]=ref(false)
  const edits=[],focuses=[]
  const trigger={isConnected:true,disabled:false,focus:opts=>focuses.push(['button',opts])}
  args.host.value={querySelector:selector=>{assert.equal(selector,'canvas');return {focus:opts=>focuses.push(['canvas',opts])}}}
  args.edit=(...call)=>new Promise(resolve=>edits.push({call,resolve}))
  const scope=effectScope()
  const ui=scope.run(()=>new Function(...Object.keys(args),code+'\nwatchMaterialCreateBindScope();return {'+names.join(',')+'}')( ...Object.values(args)))
  t.after(()=>scope.stop())
  const open=()=>ui.openMaterialCreateBind({scope:ui.materialCreateBindControls.value?.scope,trigger})
  const fill=()=>{ui.materialCreateBindName.value=name;ui.materialCreateBindHex.value=hex}
  const setActive=index=>{args.mesh.value={...args.mesh.value,materialSlotInfo:{...raw,activeIndex:index}}}
  return {args,ui,edits,trigger,focuses,open,fill,setActive}
}

test('checkout App exposes independent create-bind dialog, event, keyboard protection and selection preservation; former MAT17/MAT06 actions remain',()=>{
  const panel=read('src/modules/mat-01/MaterialSlotsPanel.vue')
  const dialog=read('src/modules/mat-18/MaterialCreateBindDialog.vue')
  assert.match(app,/@create-bind="openMaterialCreateBind"/)
  assert.match(app,/@confirm="confirmMaterialCreateBind" @return-focus="returnMaterialCreateBindFocus"/)
  assert.match(app,/\|\|materialCreateBindOpen.value\|\|/)
  assert.match(app,/const preserveMeshSelection=.*'material_slot_create_bind'/)
  assert.match(app,/const uvPickBefore=.*'material_slot_create_bind'/)
  assert.match(main,/^watchMaterialCreateBindScope\(\)$/m)
  assert.match(dialog,/emit\('confirm',props.session\)/)
  assert.match(panel,/emit\('create-bind'/)
  assert.match(app,/@bind-existing="openMaterialBind"/)
  assert.match(app,/@create="openMaterialCreate"/)
  assert.match(app,/api\('\/api\/material-library-bind\?'/)
  assert.doesNotMatch(code,/\bapi\(|\bfetch\(|material_slot_attach|\.material\s*=/)
})
test('opens from current active empty DATA only; original name/color reset on every opening, closes without writing',t=>{
  const f=fixture(t)
  const {ui,args}=f
  const old=ui.materialCreateBindControls.value.scope
  f.setActive(2);ui.openMaterialCreateBind({scope:old,trigger:f.trigger})
  assert(!ui.materialCreateBindOpen.value)
  f.setActive(1)
  for(const flag of ['materialBindOpen','materialCreateOpen','materialAttachOpen','materialBindPending','proportionalSession','knifeScope']){
    args[flag].value=true;f.open();assert(!ui.materialCreateBindOpen.value);args[flag].value=false
  }
  f.open();assert(ui.materialCreateBindOpen.value)
  assert.equal(ui.materialCreateBindName.value,'')
  assert.equal(ui.materialCreateBindHex.value,DEFAULT_MATERIAL_CREATE_HEX)
  f.fill();ui.materialCreateBindOpen.value=false
  assert.equal(f.edits.length,0)
  f.open()
  assert.equal(ui.materialCreateBindName.value,'')
  assert.equal(ui.materialCreateBindHex.value,DEFAULT_MATERIAL_CREATE_HEX)
})
test('active slot, epoch, revision, display, workspace, tab and eligibility ABA are sticky and prevent stale selected writes',async t=>{
  const f=fixture(t)
  const {ui,args}=f
  for(const [change,revert] of [
    [()=>f.setActive(2),()=>f.setActive(1)],
    [()=>{args.vertexGroupDocumentEpoch.value++},()=>{args.vertexGroupDocumentEpoch.value--}],
    [()=>{args.workspace.value='modeling'},()=>{args.workspace.value='layout'}],
    [()=>{args.propTab.value='mesh'},()=>{args.propTab.value='material'}],
    [()=>{args.state.value={revision:21}},()=>{args.state.value={revision:20}}],
    [()=>{args.display.value='edit'},()=>{args.display.value='object'}],
    [()=>{args.writable.value=false},()=>{args.writable.value=true}],
    [()=>{args.materialBindOpen.value=true},()=>{args.materialBindOpen.value=false}],
  ]){
    f.open();f.fill();const captured=ui.materialCreateBindSession.value
    change();revert()
    assert(ui.materialCreateBindStale.value)
    await ui.confirmMaterialCreateBind(captured)
    assert.equal(f.edits.length,0)
    ui.materialCreateBindOpen.value=false
  }
})
test('only current explicit confirm may submit exact payload; pending serializes; saved rows are authoritative',async t=>{
  const f=fixture(t)
  const {ui,args}=f
  f.open();const prior=ui.materialCreateBindSession.value;ui.materialCreateBindOpen.value=false
  f.open();const captured=ui.materialCreateBindSession.value
  await ui.confirmMaterialCreateBind(captured)
  assert.equal(f.edits.length,0)
  f.fill();ui.materialCreateBindHex.value='#123'
  await ui.confirmMaterialCreateBind(captured);assert.equal(f.edits.length,0)
  ui.materialCreateBindHex.value=hex
  await ui.confirmMaterialCreateBind(prior);assert.equal(f.edits.length,0)
  const pending=ui.confirmMaterialCreateBind(captured)
  assert(ui.materialCreateBindPending.value);assert(!ui.materialCreateBindOpen.value)
  assert.deepEqual(f.edits[0].call,['material_slot_create_bind',{index:1,fromCount:3,name,color},object])
  assert.equal(args.mesh.value.materialSlotInfo.slots[1].material,null)
  f.open();await ui.confirmMaterialCreateBind(captured);assert.equal(f.edits.length,1)
  args.mesh.value={...args.mesh.value,materialSlotInfo:{...raw,slots:[full(0,'原材质'),full(1,name),empty(2)]}}
  args.state.value={revision:21,mesh:args.mesh.value,materialSlotCreateBind:{index:1,name,diffuseColor:rgba}}
  f.edits[0].resolve(true);await pending
  assert(!ui.materialCreateBindPending.value);assert.match(args.status.value,/已新建 .*槽 #1.*未更改面索引/)
  assert.equal(args.err.value,'')
})
test('native failure or bad receipt is not replayed, newer doc status not overwritten; button/canvas focus returns',async t=>{
  for(const kind of ['refused','bad','new-document']){
    const f=fixture(t)
    f.open();f.fill()
    const pending=f.ui.confirmMaterialCreateBind(f.ui.materialCreateBindSession.value)
    if(kind==='refused'){f.args.err.value='原生拒绝';f.edits[0].resolve(false)}
    else{
      f.args.state.value={revision:21,mesh:f.args.mesh.value,materialSlotCreateBind:{index:2,name,diffuseColor:rgba}}
      if(kind==='new-document'){f.args.vertexGroupDocumentEpoch.value++;f.args.status.value='新工程'}
      f.edits[0].resolve(true)
    }
    await pending;assert.equal(f.edits.length,1);assert(!f.ui.materialCreateBindPending.value)
    if(kind==='refused')assert.equal(f.args.err.value,'原生拒绝')
    if(kind==='bad')assert.match(f.args.err.value,/回执不一致.*不要重复提交/)
    if(kind==='new-document')assert.equal(f.args.status.value,'新工程')
    const event={preventDefault(){this.prevented=true}}
    f.ui.returnMaterialCreateBindFocus(event)
    assert(event.prevented);assert.equal(f.focuses.at(-1)[0],'button')
    f.open();f.trigger.isConnected=false
    f.ui.returnMaterialCreateBindFocus(event);assert.equal(f.focuses.at(-1)[0],'canvas')
  }
})
