import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import * as row from '../../../src/modules/mat-01/material-slots-ui.mjs'
import * as activate from '../../../src/modules/mat-02/material-slot-activation.mjs'
import * as assign from '../../../src/modules/mat-03/material-slot-assign.mjs'

const require=createRequire(new URL('../../../package.json',import.meta.url))
const {computed,reactive}=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const material={name:' 已有材质 # + ',origin:'LOCAL',useNodes:true,diffuseColor:[.13,.6,.1,1]}
const other={...material,name:'对照材质'}
const info={slots:[
  {index:0,link:'DATA',material:other,dataMaterialName:other.name},
  {index:1,link:'OBJECT',material,dataMaterialName:'底层网格'},
  {index:2,link:'OBJECT',material:null,dataMaterialName:'不是可用材质'},
],activeIndex:1,block:null}
const state=(patch={})=>({enabled:true,display:'edit',mode:'f',object:'原网格',epoch:6,revision:3,info,
  assignBlock:null,faces:[[0,1,2],[1,0,3],[4,5,6],[6,5,7]],
  edges:[[0,1],[1,2],[2,0],[0,3],[3,1],[4,5],[6,4],[5,6],[5,7],[7,6],[0,4]],hidden:{v:[],e:[],f:[]},selectedIds:[3,1],...patch})
const eligibility=s=>assign.materialAssignEligibility(s,row.readMaterialSlots)
const command=(scope,s)=>assign.materialAssignCommand(scope,s,row.readMaterialSlots)

test('copy intact ordered raw face IDs and current native active index only; OBJECT override remains effective',()=>{
  const input=state(), scope=eligibility(input).scope
  assert.equal(scope.index,1)
  assert.equal(scope.materialName,material.name)
  assert(Object.isFrozen(scope)&&Object.isFrozen(scope.ids))
  assert.deepEqual(command(scope,input),{op:'material_slot_assign',object:'原网格',revision:3,data:{mode:'f',index:1,ids:[3,1]}})
  assert.deepEqual(input.selectedIds,[3,1])
  assert.equal(info.slots[1].link,'OBJECT')
  assert.equal(info.activeIndex,1)
})

test('no slot/readonly/unready/object-vertex-edge modes disabled while metadata remains read-only available',()=>{
  for(const override of [
    {display:'object'},{mode:'v'},{mode:'e'},{enabled:false},{assignBlock:undefined},
    {assignBlock:'共享几何不允许分配'},{info:{...info,activeIndex:null}},
    {info:{slots:[],activeIndex:null,block:null}},{info:{...info,block:'只读预览'}},
  ])assert.equal(eligibility(state(override)).scope,null)
  assert.equal(row.readMaterialSlots(state({assignBlock:'网格不可写'}).info).slots.length,3)
})

test('an existing empty DATA or OBJECT slot is a valid exact target, without creating or falling back to material',()=>{
  for(const link of ['DATA','OBJECT']){
    const empty={index:2,link,material:null,dataMaterialName:link==='DATA'?null:'不应当回退的底层'}
    const input=state({info:{...info,activeIndex:2,slots:[...info.slots.slice(0,2),empty]}})
    const scope=eligibility(input).scope
    assert.equal(scope.materialName,null)
    assert.deepEqual(command(scope,input).data,{mode:'f',index:2,ids:[3,1]})
  }
})

test('hidden, duplicate, erased, malformed and oversized face scopes are rejected atomically',()=>{
  for(const override of [
    {selectedIds:[]},
    {selectedIds:[0,0]},{selectedIds:[0,4]},{selectedIds:['1']},
    {selectedIds:[1,-1]},{selectedIds:[1,Infinity]},{faces:[[],[],[],[]]},{hidden:undefined},
    {selectedIds:Array(assign.MATERIAL_ASSIGN_MAX_FACES+1).fill(1)},
  ])assert.equal(eligibility(state(override)).scope,null)
  assert.equal(eligibility(state()).scope.ids[0],3)
})

test('allows unrelated hidden elements; rejects a selected face, an actual face vertex or uniquely mapped boundary edge',()=>{
  const unrelated=state({hidden:{v:[4],e:[6,10],f:[2]}})
  assert.equal(eligibility(unrelated).scope.edgeCheckDeferred,false)
  assert.deepEqual(command(eligibility(unrelated).scope,unrelated).data.ids,[3,1])
  assert.match(eligibility(state({hidden:{v:[],e:[],f:[1]}})).reason,/隐藏/)
  assert.match(eligibility(state({hidden:{v:[0],e:[],f:[]}})).reason,/隐藏点/)
  assert.match(eligibility(state({hidden:{v:[],e:[0],f:[]}})).reason,/隐藏边/)
})

test('duplicate endpoint pairs, malformed or missing original edge arrays leave exact hidden-edge identity for Blender',()=>{
  const baseline=state()
  for(const edges of [undefined,[...baseline.edges,[1,0]],[...baseline.edges,null]]){
    const input=state({edges,hidden:{v:[],e:[0],f:[]}})
    const scope=eligibility(input).scope
    assert.equal(scope.edgeCheckDeferred,true)
    assert.deepEqual(command(scope,input).data,{mode:'f',index:1,ids:[3,1]})
  }
  assert.equal(command(eligibility(baseline).scope,state({edges:undefined,hidden:{v:[],e:[0],f:[]}})),null)
})

test('rendered scope cannot be retargeted to another selection, object, active slot, epoch or revision',()=>{
  const scope=eligibility(state()).scope
  for(const override of [
    {selectedIds:[1,3]},{selectedIds:[3,0]},{object:'另一个'},{epoch:7},{revision:4},{enabled:false},
    {info:{...info,activeIndex:0}},{info:{...info,slots:[info.slots[0],{...info.slots[1],material:other},info.slots[2]]}},
    {info:{...info,slots:[info.slots[0],{...info.slots[1],dataMaterialName:'不再同一槽状态'},info.slots[2]]}},
  ])assert.equal(command(scope,state(override)),null)
})

test('candidate Vue Material Properties keeps real active and forwards scope only when the one Assign action is ready',()=>{
  const proposed=fs.readFileSync(new URL('../../../src/modules/mat-01/MaterialSlotsPanel.vue',import.meta.url),'utf8')
  const {descriptor,errors}=parse(proposed,{filename:'MaterialSlotsPanel.vue'})
  assert.deepEqual(errors,[])
  const s=compileScript(descriptor,{id:'mat03-assign'})
  const template=compileTemplate({source:descriptor.template.content,filename:'MaterialSlotsPanel.vue',id:'mat03-assign',
    compilerOptions:{bindingMetadata:s.bindings}})
  const style=compileStyle({source:descriptor.styles[0].content,filename:'MaterialSlotsPanel.vue',id:'mat03-assign',scoped:true})
  assert.deepEqual(template.errors,[]);assert.deepEqual(style.errors,[])
  assert(proposed.includes('分配给所选面')&&proposed.includes('该槽没有材质，不会新建材质。')&&!proposed.includes('取消选择所用面'))
  const props=reactive({info,activation:null,pendingIndex:null,assignment:eligibility(state()),assignPending:false})
  const intents=[]
  const args={...row,...activate,computed,defineProps:()=>props,defineEmits:()=> (event,value)=>intents.push([event,value])}
  const instance=new Function(...Object.keys(args),descriptor.scriptSetup.content.replace(/^import.*$/gm,'')+
    '\nreturn {table,active,canAssign,assign}')( ...Object.values(args))
  assert.equal(instance.active.value.index,1)
  assert.equal(instance.canAssign.value,true)
  instance.assign()
  assert.equal(intents.length,1)
  assert.equal(intents[0][0],'assign')
  assert.deepEqual(intents[0][1].ids,[3,1])
  props.assignPending=true;instance.assign()
  assert.equal(intents.length,1)
  props.assignPending=false;props.info={...info,activeIndex:0};instance.assign()
  assert.equal(intents.length,1)
  assert.equal(instance.active.value.index,0)
})
