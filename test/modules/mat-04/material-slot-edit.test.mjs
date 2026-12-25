import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {readMaterialSlots} from '../../../src/modules/mat-01/material-slots-ui.mjs'
import {materialAssignEligibility} from '../../../src/modules/mat-03/material-slot-assign.mjs'
import {preserveUvPickHistory} from '../../../src/modules/uv-03/uv-create.mjs'
import * as logic from '../../../src/modules/mat-02/material-slot-activation.mjs'

const base=new URL('../../../',import.meta.url)
const require=createRequire(new URL('package.json',base))
const {computed,ref,shallowRef,watch}=require('vue')
const {parse,compileScript,compileTemplate,babelParse}=require('@vue/compiler-sfc')
const source=fs.readFileSync(new URL('src/App.vue',base),'utf8')
const {materialSlotActivationEligibility:eligible,captureMaterialSlotActivation:capture,materialSlotActivationCommand:command}=logic
const obj='编辑网格'
const mat={name:'带材质',origin:'LOCAL',useNodes:true,diffuseColor:[.2,.2,.2,1]}
const info={block:null,activeIndex:0,slots:[
  {index:0,link:'DATA',material:mat,dataMaterialName:mat.name},
  {index:1,link:'OBJECT',material:null,dataMaterialName:'底层数据'},
]}
const staticState={info,object:obj,display:'edit',domain:'f',epoch:4,revision:6,enabled:true,editEnabled:true,activateBlock:null}
const scope=(patch={})=>eligible({...staticState,...patch},readMaterialSlots).scope

test('MAT04 source retains exact MAT02 wire format and lower-level eligibility in object mode',()=>{
  const old=scope({display:'object',editEnabled:false,interactionBlocked:true})
  assert.deepEqual(command(capture(old,1),{...staticState,display:'object',domain:'e',editEnabled:false},readMaterialSlots),
    {op:'material_slot_activate',object:obj,revision:6,data:{index:1,fromIndex:0}})
  assert.equal(capture(old,0),null);assert.equal(capture(old,2),null)
  for(const domain of ['v','e','f']){
    const s=scope({domain})
    assert.equal(s.geometryMode,'edit')
    assert.deepEqual(command(capture(s,1),{...staticState,domain},readMaterialSlots).data,{index:1,fromIndex:0})
  }
})
test('edit scope requires independent writable selection, no exclusive action, no stale display/domain/object/slot',()=>{
  for(const patch of [{editEnabled:false},{interactionBlocked:true},{enabled:false},{domain:'x'},
    {activateBlock:'真实 native edit runtime 活跃'},{info:{...info,block:'预览'}},{object:''}])
    assert.equal(scope(patch),null)
  const captured=capture(scope(),1)
  for(const patch of [{display:'object'},{domain:'v'},{object:'另一个'},{revision:7},{epoch:5},
    {info:{...info,activeIndex:1}},{editEnabled:false},{interactionBlocked:true}])
    assert.equal(command(captured,{...staticState,...patch},readMaterialSlots),null)
})

// Use the actual App declarations without evaluating unrelated module setup.
const {descriptor:app,errors:appErrors}=parse(source,{filename:'App.vue'})
assert.deepEqual(appErrors,[])
assert(app.scriptSetup,'missing App.vue script setup')
const appSetup=app.scriptSetup.content
const appBody=babelParse(appSetup,{sourceType:'module'}).program.body
function appDeclarations(names){
  return names.map(name=>{
    const matches=appBody.filter(node=>
      node.type==='FunctionDeclaration'&&node.id?.name===name||
      node.type==='VariableDeclaration'&&node.declarations.some(d=>d.id.type==='Identifier'&&d.id.name===name))
    assert.equal(matches.length,1,'expected one App declaration for '+name)
    const [node]=matches
    if(node.type==='VariableDeclaration')assert.equal(node.declarations.length,1,'expected isolated App declaration for '+name)
    return appSetup.slice(node.start,node.end)
  }).join('\n')
}
function saved(revision=6,activeIndex=0){
  return {revision,mesh:{name:obj,editable:true,tooLarge:false,materialSlotActivateBlock:null,
    materialSlotInfo:{...info,activeIndex},hidden:{v:[],e:[],f:[]},vertices:[[0],[1],[2]],edges:[[0,1],[0,2],[1,2]],faces:[[0,1,2],[1,0,2],[2,0,1]]}}
}
function fixture(domain){
  const state=ref(saved()),name=ref(obj),display=ref('edit'),mode=ref(domain),vertexGroupDocumentEpoch=ref(4)
  const sel=ref([2,0]),meshPickHistory=shallowRef([0,2])
  watch([sel,mode,display],()=>{meshPickHistory.value=[]},{flush:'sync'})
  meshPickHistory.value=[0,2]
  const busy=ref(false),modelLocked=ref(false),objectPicked=ref(true),online=ref(true),previewing=ref(false),tool=ref('select')
  const mesh=computed(()=>state.value.mesh)
  const writable=computed(()=>!!mesh.value.editable&&!mesh.value.tooLarge&&online.value&&!busy.value&&!previewing.value&&objectPicked.value)
  const posted=[]
  const events=[]
  function api(path,init){
    assert.equal(path,'/api/edit')
    assert.equal(busy.value,true)
    return new Promise((resolve,reject)=>posted.push({request:JSON.parse(init.body),next:()=>resolve(saved(state.value.revision+1,1)),
      refuse:()=>reject(Object.assign(new Error('活动材质槽未改变'),{code:422}))}))
  }
  const modal=ref(false),slideVertexActive=ref(false)
  const args={beautifyOwner:ref(null),beautifyEntry:null,objectDeleteOpen:ref(false),objectKeepOffsetOwner:ref(null),objectIndividualSnapOwner:ref(null),objectActiveSnapOwner:ref(null),geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),...logic,readMaterialSlots,preserveUvPickHistory,computed,ref,state,name,display,mode,vertexGroupDocumentEpoch,
    sel,meshPickHistory,busy,modelLocked,objectPicked,online,previewing,tool,mesh,writable,
    api,accept(value,fit,ids){events.push({value,fit,ids});state.value=value;sel.value=[];sel.value=ids},
    globalThis:{document:{querySelector(selector){assert(selector.includes('data-state="open"'));return modal.value?{}:null}}},
    insetActive:ref(false),extrudeActive:ref(false),slideVertexActive,duplicateElementsActive:ref(false),weldDialog:ref(false),
    deleteDialog:ref(false),regionPending:ref(false),meshContextOpen:ref(false),opSearchOpen:ref(false),vp:null,
    inCamera:ref(false),localTarget:ref(null),numericTransform:ref(null),duplicatePlacement:ref(null),readOnlyObject:ref(null),
    status:ref(''),err:ref(''),auth:'fake'}
  const ui=new Function(...Object.keys(args),appDeclarations([
    'materialPending','materialSlotLiveState','materialActivation','writeMaterialSlot','desc','edit',
  ])+
    '\nreturn {materialPending,materialActivation,writeMaterialSlot}')( ...Object.values(args))
  return {ui,posted,modal,slideVertexActive,state,busy,events,display,mode,sel,meshPickHistory,mesh,writable}
}

test('actual candidate App and MAT02 worker wire shape preserve explicit v/e/f ordered picks and active history',async()=>{
  for(const domain of ['v','e','f']){
    const f=fixture(domain)
    const intent=capture(f.ui.materialActivation.value.scope,1)
    const pending=f.ui.writeMaterialSlot(intent)
    assert.equal(f.ui.materialPending.value,1)
    assert.equal(f.state.value.mesh.materialSlotInfo.activeIndex,0)
    assert.equal(f.mode.value,domain)
    assert.deepEqual(f.posted[0].request,{op:'material_slot_activate',revision:6,object:obj,data:{index:1,fromIndex:0}})
    await f.ui.writeMaterialSlot(intent)
    assert.equal(f.posted.length,1)
    f.posted[0].next();await pending
    assert.equal(f.ui.materialPending.value,null)
    assert.equal(f.state.value.mesh.materialSlotInfo.activeIndex,1)
    assert.equal(f.display.value,'edit');assert.equal(f.mode.value,domain)
    assert.deepEqual(f.events[0].ids,[2,0])
    assert.deepEqual(f.sel.value,[2,0]);assert.deepEqual(f.meshPickHistory.value,[0,2])
    if(domain==='f'){
      const assign=materialAssignEligibility({info:f.mesh.value.materialSlotInfo,
        assignBlock:null,display:'edit',mode:'f',enabled:true,epoch:4,revision:7,object:obj,
        faces:f.mesh.value.faces,edges:f.mesh.value.edges,hidden:f.mesh.value.hidden,selectedIds:f.sel.value},readMaterialSlots)
      assert.equal(assign.scope.index,1);assert.deepEqual(assign.scope.ids,[2,0])
    }
  }
})

test('actual App rejects open modal or exclusive edit interaction, and a native refusal keeps focus/selection',async()=>{
  const f=fixture('f'), intent=capture(f.ui.materialActivation.value.scope,1)
  f.modal.value=true;await f.ui.writeMaterialSlot(intent);f.modal.value=false
  f.slideVertexActive.value=true;await f.ui.writeMaterialSlot(intent);f.slideVertexActive.value=false
  assert.equal(f.posted.length,0)
  const waiting=f.ui.writeMaterialSlot(intent);f.posted[0].refuse();await waiting
  assert.equal(f.events.length,0);assert.equal(f.display.value,'edit');assert.equal(f.mode.value,'f')
  assert.deepEqual(f.sel.value,[2,0]);assert.deepEqual(f.meshPickHistory.value,[0,2])
  assert.equal(f.state.value.mesh.materialSlotInfo.activeIndex,0);assert.equal(f.ui.materialPending.value,null)
})

test('actual late App success retains the latest user domain or object-mode choice without reinstating old picks',async()=>{
  for(const later of ['edge','object']){
    const f=fixture('f'), intent=capture(f.ui.materialActivation.value.scope,1)
    const waiting=f.ui.writeMaterialSlot(intent)
    if(later==='edge'){
      f.mode.value='e';f.sel.value=[1];f.meshPickHistory.value=[1]
    }else{
      f.display.value='object';f.sel.value=[]
    }
    f.posted[0].next();await waiting
    if(later==='edge'){
      assert.equal(f.mode.value,'e');assert.deepEqual(f.sel.value,[1]);assert.deepEqual(f.meshPickHistory.value,[1])
    }else{
      assert.equal(f.display.value,'object');assert.deepEqual(f.sel.value,[]);assert.deepEqual(f.meshPickHistory.value,[])
    }
    assert.equal(f.state.value.mesh.materialSlotInfo.activeIndex,1)
  }
})

test('proposed MAT03 hint compiles and no longer says edit users universally must exit their selection',()=>{
  const candidate=fs.readFileSync(new URL('src/modules/mat-01/MaterialSlotsPanel.vue',base),'utf8')
  const {descriptor,errors}=parse(candidate,{filename:'MaterialSlotsPanel.vue'});assert.deepEqual(errors,[])
  const s=compileScript(descriptor,{id:'mat04-hint'})
  const t=compileTemplate({source:descriptor.template.content,filename:'MaterialSlotsPanel.vue',id:'mat04-hint',compilerOptions:{bindingMetadata:s.bindings}})
  assert.deepEqual(t.errors,[])
  assert(candidate.includes('点击另一槽可切换分配目标，不会改变当前选面'))
})
