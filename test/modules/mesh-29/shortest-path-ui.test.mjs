import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/mesh-29/shortest-path-selection.mjs'
import {viewportSelectTree} from '../../../src/viewport-select-menu.mjs'

const mesh={name:'Two routes',vertices:[[0,0,0],[1.3,0,0],[2.7,0,0],[2,-5,0],[4,0,0],[7,0,0]],
  edges:[[0,1],[1,2],[2,4],[0,3],[3,4]],faces:[],hidden:{v:[],e:[],f:[]}}
const current={enabled:true,object:mesh.name,mode:'v',ids:[0,4],revision:6,mesh}
const scope=logic.shortestPathScope(current)
const valid={kind:'SHORTEST_PATH',object:mesh.name,revision:6,mode:'v',seeds:[0,4],ids:[0,1,2,4],
  vertices:[0,1,2,4],edges:[0,1,2],toggledOff:false}
const edgeScope=logic.shortestPathScope({...current,mode:'e',ids:[2,0]})
const edgeValid={...valid,mode:'e',seeds:[2,0],ids:[0,1,2],vertices:[4,2,1,0],edges:[2,1,0]}
test('Scope requires two visible matching-domain seeds and bounded same-object original mesh',()=>{
  assert.deepEqual(logic.shortestPathRequest(scope),{object:mesh.name,revision:6,selection:{kind:'SHORTEST_PATH',mode:'v',ids:[0,4]}})
  assert.deepEqual(logic.shortestPathRequest(edgeScope),{object:mesh.name,revision:6,selection:{kind:'SHORTEST_PATH',mode:'e',ids:[2,0]}})
  for(const patch of [{enabled:false},{object:'Other'},{mode:'f'},{ids:[0]},{ids:[0,0]},{ids:[0,1,2]},{ids:[0,50]},
    {ids:[0,true]},{revision:-1},{revision:'6'},{mesh:{...mesh,hidden:{v:[4]}}},
    {mesh:{...mesh,edges:Array(8001)}},{mode:'e',mesh:{...mesh,hidden:{v:[0]}}},
    {mode:'e',mesh:{...mesh,hidden:{e:[4]}}}]){
    assert.equal(logic.shortestPathScope({...current,...patch}),null)
  }
})
test('Vertex and edge native receipts prove coherent chain and exact original seed order; no fabricated search',()=>{
  assert.ok(logic.validateShortestPathReceipt(valid,scope))
  assert.ok(logic.validateShortestPathReceipt(edgeValid,edgeScope))
  for(const corrupt of [x=>x.revision++,x=>x.kind='MORE',x=>x.mode='e',x=>x.object='Other',x=>x.seeds.reverse(),
    x=>x.ids.reverse(),x=>x.ids=[0,2,4],x=>x.edges[1]=3,x=>x.vertices[1]=3,x=>x.vertices[2]=1,
    x=>x.edges=[] ,x=>x.toggledOff=true,x=>x.toggledOff=0,x=>x.edges.push(2)]){
    const bad=structuredClone(valid);corrupt(bad);assert.equal(logic.validateShortestPathReceipt(bad,scope),false)
  }
  assert.equal(logic.validateShortestPathReceipt(valid,{...scope,mesh:{...mesh,hidden:{e:[1]}}}),false)
  assert.equal(logic.validateShortestPathReceipt(valid,{...scope,mesh:{...mesh,hidden:{v:[2]}}}),false)
})
test('Only already-adjacent original elements can produce a validated native toggle-off',()=>{
  const vScope=logic.shortestPathScope({...current,ids:[0,1]})
  const receipt={...valid,ids:[],seeds:[0,1],vertices:[0,1],edges:[0],toggledOff:true}
  assert.ok(logic.validateShortestPathReceipt(receipt,vScope))
  assert.equal(logic.validateShortestPathReceipt({...receipt,ids:[0,1]},vScope),false)
  assert.equal(logic.validateShortestPathReceipt({...receipt,toggledOff:false},vScope),false)
  assert.equal(logic.validateShortestPathReceipt({...valid,toggledOff:true,ids:[]},scope),false)
  const eScope=logic.shortestPathScope({...current,mode:'e',ids:[0,1]})
  assert.ok(logic.validateShortestPathReceipt({...receipt,mode:'e',vertices:[0,1,2],edges:[0,1]},eScope))
})
const require=createRequire(new URL('../../../package.json',import.meta.url))
const {parse,babelParse,compileTemplate}=require('@vue/compiler-sfc')
const Vue=require('vue'),descriptor=parse(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')).descriptor
const script=descriptor.scriptSetup.content,ast=babelParse(script,{sourceType:'module'}).program.body
function app(t){
  const names=['regionPending','mirrorAdjustment','regionEpoch','shortestPathEligible','shortestPathEpoch','shortestPathInputReady','selectShortestPath']
  const picked=ast.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
    (n.type==='ExpressionStatement'&&/(regionEpoch|shortestPathEpoch)\+\+/.test(script.slice(n.start,n.end))))
  const code=picked.map(n=>script.slice(n.start,n.end)).join('\n')
  const {ref,shallowRef,computed,watch,effectScope}=Vue
  const state=shallowRef({revision:6,mesh}),calls=[],listeners=[],flags={modal:false,grab:false,circle:false,lasso:false}
  const dependencies={...logic,ref,shallowRef,computed,watch,canTopologyPreview:ref(true),
    state,mesh:computed(()=>state.value.mesh),name:ref(mesh.name),mode:ref('v'),sel:ref([0,4]),
    display:ref('edit'),tool:ref('select'),previewing:ref(false),inCamera:ref(false),workspace:ref('layout'),
    opSearchOpen:ref(false),vertexGroupDocumentEpoch:ref(1),meshContextOpen:ref(false),modelingMenu:ref(''),
    localTarget:ref(null),insetActive:ref(false),extrudeActive:ref(false),slideVertexActive:ref(false),duplicateElementsActive:ref(false),
    duplicatePlacement:ref(null),gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),
    knifeScope:ref(null),proportionalSession:ref(null),
    knifeModalPresent:()=>flags.modal,vp:{hasGrab:()=>flags.grab,isCircleSelecting:()=>flags.circle,isLassoSelecting:()=>flags.lasso},
    err:ref(''),status:ref(''),auth:'test-token',onUnmounted:callback=>listeners.push(callback),
    api(route,options){return new Promise((resolve,reject)=>calls.push({route,options,resolve,reject}))}}
  const owner=effectScope();t.after(()=>owner.stop())
  const instance=owner.run(()=>new Function(...Object.keys(dependencies),code+'\nreturn {regionPending,shortestPathEligible,selectShortestPath}')(...Object.values(dependencies)))
  return {...dependencies,...instance,calls,flags,listeners}
}
test('Actual App dispatches one authenticated read-only request and applies only raw selection, not archive state',async t=>{
  const ui=app(t),before=ui.state.value
  assert.ok(ui.selectShortestPath());assert.equal(ui.selectShortestPath(),false)
  assert.equal(ui.calls.length,1);assert.ok(ui.regionPending.value)
  const request=ui.calls[0];assert.equal(request.route,'/api/select-region')
  assert.deepEqual(request.options.headers,{'Content-Type':'application/json','X-Modeler-Token':'test-token'})
  assert.deepEqual(JSON.parse(request.options.body),logic.shortestPathRequest(scope))
  request.resolve(valid);await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(ui.sel.value,valid.ids)
  assert.equal(ui.state.value,before)
  assert.match(ui.status.value,/4 点 \/ 3 边.*未写入存档/)
  assert.equal(ui.regionPending.value,false)
})
test('Actual App rejects competing gestures, archive ABA, selection ABA, invalid result and detached view',async t=>{
  const flags=['modal','grab','circle','lasso'],ui=app(t)
  for(const key of flags){ui.flags[key]=true;assert.equal(ui.selectShortestPath(),false,key);ui.flags[key]=false}
  for(const ref of ['canTopologyPreview','gridFillOpen','vertexBevelOpen','individualExtrudeOpen','individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen','extrudeActive','knifeScope',
     'proportionalSession','localTarget','meshContextOpen','modelingMenu','opSearchOpen']){
    const previous=ui[ref].value;ui[ref].value=!previous;assert.equal(ui.selectShortestPath(),false,ref);ui[ref].value=previous
  }
  assert.equal(ui.calls.length,0)
  for(const drop of [u=>{u.sel.value=[0];u.sel.value=[0,4]},
      u=>{u.workspace.value='model';u.workspace.value='layout'},
      u=>{u.vertexGroupDocumentEpoch.value++},
      u=>{u.opSearchOpen.value=true;u.opSearchOpen.value=false},
      u=>{u.canTopologyPreview.value=false;u.canTopologyPreview.value=true},
      u=>{u.flags.modal=true},u=>{u.checkerOpen.value=true;u.checkerOpen.value=false},u=>{u.shrinkFattenOpen.value=true;u.shrinkFattenOpen.value=false},u=>{u.bisectOpen.value=true;u.bisectOpen.value=false},u=>{u.sphereOpen.value=true;u.sphereOpen.value=false},u=>{u.individualInsetOpen.value=true;u.individualInsetOpen.value=false},
      u=>{u.listeners.forEach(fn=>fn())}]){
    const a=app(t);assert.ok(a.selectShortestPath());drop(a);a.calls[0].resolve(valid)
    await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(a.sel.value,[0,4]);assert.equal(a.status.value,'')
    assert.equal(a.regionPending.value,false)
  }
  assert.ok(ui.selectShortestPath());ui.calls[0].resolve({...valid,edges:[0,3,2]})
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(ui.sel.value,[0,4]);assert.match(ui.err.value,/回执/)
  assert.ok(ui.selectShortestPath());ui.calls[1].reject(Error('两个种子之间没有可见路径'))
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(ui.sel.value,[0,4]);assert.match(ui.err.value,/没有可见路径/)
})
test('F3 and native Select submenu use the same App handler; tool sidebar only shows vertex/edge option',()=>{
  assert.match(script,/add\('select-shortest-path','选择最短路径',.*selectShortestPath/)
  const run=()=>true
  const entry=viewportSelectTree([{id:'select-shortest-path',label:'选择最短路径',enabled:true,run}])
      .find(x=>x.id==='linked').children.find(x=>x.id==='select-shortest-path')
  assert.equal(entry.run,run);assert.equal(entry.unimplemented,undefined)
  assert.match(descriptor.template.content,/v-if="mode!=='f'"[^>]+@click="selectShortestPath"/)
  assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'App.vue',id:'mesh29'}).errors,[])
})
