import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {materialSlotSelectionEligibility,captureMaterialSlotSelection,applyMaterialSlotSelectionIntent,
  createMaterialSlotSelectionReader,materialSlotSelectionUrl} from '../../../src/modules/mat-08/material-slot-selection.mjs'
import {readMaterialSlots} from '../../../src/modules/mat-01/material-slots-ui.mjs'

const checkout=new URL('../../../',import.meta.url)
const require=createRequire(new URL('package.json',checkout))
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const mat={name:' 一样的材质 ',useNodes:false,origin:'LOCAL',diffuseColor:[.2,.7,.3,1]}
const slots=[
  {index:0,link:'DATA',material:mat,dataMaterialName:mat.name},
  {index:1,link:'DATA',material:mat,dataMaterialName:mat.name},
  {index:2,link:'DATA',material:null,dataMaterialName:null},
  {index:3,link:'OBJECT',material:null,dataMaterialName:mat.name},
]
const mesh=()=>{
  const faces=Array.from({length:6},(_,i)=>[3*i,3*i+1,3*i+2])
  const edges=faces.flatMap(([a,b,c])=>[[a,b],[b,c],[c,a]])
  return {faces,edges,vertexCount:18}
}
const state=(props={})=>({info:{slots,activeIndex:1,block:null},selectBlock:null,
  object:'原网格 / ? 选面',epoch:4,revision:9,display:'edit',mode:'f',enabled:true,...mesh(),
  hidden:{v:[],e:[],f:[]},selectedIds:[4,1,0],history:[4,0],...props})
const scope=s=>materialSlotSelectionEligibility(s,readMaterialSlots).scope
const intent=(s,a='SELECT')=>captureMaterialSlotSelection(scope(s),a)
const response=(s,ids=[0,2,5],patch={})=>({object:s.object,revision:s.revision,index:s.info.activeIndex,
  faceCount:s.faces.length,ids,...patch})
const apply=(q,r,s)=>applyMaterialSlotSelectionIntent(q,r,s,readMaterialSlots)

test('slot identity is native zero-based even for duplicate materials and empty DATA or OBJECT slots',()=>{
  for(const activeIndex of [0,1,2,3]){
    const s=state({info:{slots,activeIndex,block:null},selectedIds:[],history:[]})
    assert.equal(scope(s).index,activeIndex)
    const url=new URL(materialSlotSelectionUrl(scope(s)),'http://localhost')
    assert.equal(url.pathname,'/api/material-slot-faces')
    assert.deepEqual(Object.fromEntries(url.searchParams),{object:s.object,revision:'9',index:String(activeIndex)})
    assert.equal(apply(intent(s),response(s,[2]),s).index,activeIndex)
  }
  const old=state(),different=state({info:{slots,activeIndex:0,block:null}})
  assert.equal(apply(intent(old),response(different),different),null)
  for(const bad of [state({selectBlock:undefined}),state({selectBlock:'原生网格禁止选面'}),
    state({mode:'e'}),state({display:'object'}),state({enabled:false}),state({info:{slots:[],activeIndex:null,block:null}}),
    state({selectedIds:[4,4],history:[]}),state({selectedIds:[4],history:[5]}),
    state({hidden:{f:[4],e:[],v:[]}}),state({vertexCount:30001})])
    assert.equal(scope(bad),null)
  const s=state({faces:[],edges:[],vertexCount:0,selectedIds:[],history:[]})
  assert.equal(apply(intent(s),response(s,[]),s).changed,0,'an existing real slot on an empty mesh can match no faces')
})

test('union and difference preserve nonmatching faces and only surviving ordered real clicks',()=>{
  const s=state()
  assert.deepEqual(apply(intent(s),response(s),s),{action:'SELECT',index:1,matched:3,changed:2,
    selected:[4,1,0,2,5],history:[4,0]})
  assert.deepEqual(apply(intent(s,'DESELECT'),response(s),s),{action:'DESELECT',index:1,matched:3,changed:1,
    selected:[4,1],history:[4]})
  const after=state({selectedIds:[4,1,0,2,5],history:[4,0]})
  assert.equal(apply(intent(after),response(after),after).changed,0)
  assert.deepEqual(apply(intent(s,'DESELECT'),response(s,[2,5]),s).history,[4,0])
  assert.deepEqual(apply(intent(s),response(s,[]),s).selected,[4,1,0])
  assert.deepEqual(s.selectedIds,[4,1,0])
  assert.deepEqual(s.history,[4,0])
})

test('strict response scope/visible original face validation fails whole batch; unrelated hidden geometry remains valid',()=>{
  const s=state()
  for(const reply of [response(s,[0,2,2]),response(s,[2,0]),response(s,[0,6]),
    response(s,[0,2.5]),response(s,['0']),response(s,new Array(2)),response(s,[],{object:'other'}),
    response(s,[],{revision:8}),response(s,[],{index:0}),response(s,[],{faceCount:2})])
    assert.equal(apply(intent(s),reply,s),null)
  const hiddenFace=state({hidden:{v:[],e:[],f:[2]}})
  assert.equal(apply(intent(hiddenFace),response(hiddenFace,[0,2]),hiddenFace),null)
  const hiddenVertex=state({hidden:{v:[6],e:[],f:[]}})
  assert.equal(apply(intent(hiddenVertex),response(hiddenVertex,[0,2]),hiddenVertex),null)
  const hiddenEdge=state({hidden:{v:[],e:[6],f:[]}})
  assert.equal(apply(intent(hiddenEdge),response(hiddenEdge,[0,2]),hiddenEdge),null)
  assert.deepEqual(apply(intent(hiddenEdge),response(hiddenEdge,[0,5]),hiddenEdge).selected,[4,1,0,5])
  const hiddenDuplicate=state({edges:[...mesh().edges,[6,7]],hidden:{v:[],e:[18],f:[]}})
  assert.ok(apply(intent(hiddenDuplicate),response(hiddenDuplicate,[2]),hiddenDuplicate),
    'duplicate endpoints are not loop.edge_index; the exact native query is authoritative')
})

test('async abort and generation ignore reversed responses, ABA, failures and changed ordered actual picks',async()=>{
  let s=state()
  const pending=[],results=[],errors=[],calls=[]
  const reader=createMaterialSlotSelectionReader({getState:()=>s,readMaterialSlots,
    read:(captured,signal)=>new Promise((resolve,reject)=>calls.push({captured,signal,resolve,reject})),
    onPending:x=>pending.push(x),onResult:x=>results.push(x),onError:x=>errors.push(x)})
  const a=reader.run(intent(s)),b=reader.run(intent(s,'DESELECT'))
  assert.equal(calls.length,2)
  assert.equal(calls[0].signal.aborted,true)
  assert.equal(results.length,0,'no optimistic selection or history')
  calls[0].resolve(response(s))
  assert.equal(await a,false)
  assert.deepEqual(pending.at(-1),{action:'DESELECT',index:1},'old finally cannot clear newer pending')
  calls[1].resolve(response(s))
  assert.equal(await b,true)
  assert.equal(results[0].action,'DESELECT')
  assert.deepEqual(results[0].history,[4])

  const old=s
  const aba=reader.run(intent(s))
  s=state({object:'other'});reader.invalidate()
  s=old;reader.invalidate()
  calls[2].resolve(response(s))
  assert.equal(await aba,false)
  assert.equal(results.length,1)
  assert.equal(pending.at(-1),null)

  const changed=reader.run(intent(s))
  s=state({history:[0,4]})
  calls[3].resolve(response(s))
  assert.equal(await changed,false)
  assert.equal(results.length,1)
  assert.equal(errors.length,0,'stale transport is silent rather than overwriting newer status')

  const malformed=reader.run(intent(s))
  calls[4].resolve(response(s,[0,2,2]))
  assert.equal(await malformed,false)
  assert.match(errors[0],/不匹配/)
  assert.equal(results.length,1)

  const fail=reader.run(intent(s))
  calls[5].reject(new Error('读超时'))
  assert.equal(await fail,false)
  assert.match(errors[1],/读超时.*未改变/)
  assert.equal(results.length,1)
  assert.equal(pending.at(-1),null)

  const staleCapture=intent(s)
  s=state({revision:10})
  assert.equal(await reader.run(staleCapture),false)
  assert.equal(calls.length,6,'invalid rendered snapshot must not send')
})

function inspect(source,filename){
  const {descriptor,errors}=parse(source,{filename})
  assert.deepEqual(errors,[])
  const sc=compileScript(descriptor,{id:'mat08-ui'})
  const {errors:templateErrors}=compileTemplate({source:descriptor.template.content,filename,id:'mat08-ui',
    compilerOptions:{bindingMetadata:sc.bindings}})
  assert.deepEqual(templateErrors,[])
  for(const style of descriptor.styles)assert.deepEqual(compileStyle({
    id:'mat08-ui',filename,source:style.content,scoped:style.scoped}).errors,[])
  return descriptor
}
test('compiled Vue leaf beside Assign, no POST/edit call, pending scoped to material panel and canvas cancels stale read',()=>{
  const s=file=>fs.readFileSync(new URL(file,checkout),'utf8')
  const panel=inspect(s('src/modules/mat-01/MaterialSlotsPanel.vue'),'MaterialSlotsPanel.vue')
  assert.match(panel.template.content,/分配给所选面[\s\S]*?<MaterialSlotSelectionControls/u)
  const component=inspect(fs.readFileSync(new URL('../../../src/modules/mat-08/MaterialSlotSelectionControls.vue',import.meta.url),'utf8'),
    'MaterialSlotSelectionControls.vue')
  assert.match(component.template.content,/@click="activate\('SELECT'\)"/u)
  assert.match(component.template.content,/@click="activate\('DESELECT'\)"/u)
  assert.match(component.template.content,/role="status"/u)
  const app=inspect(s('src/App.vue'),'App.vue')
  const script=app.scriptSetup.content
  const reader=script.match(/const materialSlotFacesReader=[\s\S]+?(?=const materialAssignPending)/u)?.[0]
  assert.ok(reader)
  assert.match(reader,/api\(materialSlotSelectionUrl\(scope\)/u)
  assert.doesNotMatch(reader,/method:'POST'|\bedit\(/u)
  assert.match(reader,/if\(result.changed\)\{\s*sel.value=result.selected[\s\S]+?meshPickHistory.value=result.history/u)
  assert.match(script,/watch\(\[materialSlotFaceSelection,workspace,propTab,objectSelection\].*flush:'sync'/u)
  assert.match(app.template.content,/@pointerdown.capture="cancelMaterialSlotReadFromViewport"/u)
})
