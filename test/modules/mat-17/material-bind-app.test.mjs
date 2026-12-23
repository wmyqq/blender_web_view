import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import * as bind from '../../../src/modules/mat-17/material-slot-bind.mjs'
import {readMaterialSlots} from '../../../src/modules/mat-01/material-slots-ui.mjs'
import * as reuse from '../../../src/modules/mat-09/material-slot-attach.mjs'

const base=new URL('../../../',import.meta.url)
const require=createRequire(new URL('package.json',base))
const {ref,shallowRef,computed,watch,effectScope}=require('vue')
const {parse,babelParse}=require('@vue/compiler-sfc')
const read=path=>readFileSync(new URL(path,base),'utf8')
const app=read('src/App.vue')
const dialog=read('src/modules/mat-17/MaterialBindDialog.vue')
const panel=read('src/modules/mat-01/MaterialSlotsPanel.vue')
const {descriptor,errors}=parse(app,{filename:'App.vue'})
assert.deepEqual(errors,[])
const main=descriptor.scriptSetup.content
function section(start,end){
  const i=main.indexOf(start),j=main.indexOf(end,i+start.length)
  assert(i>=0&&j>i,'missing App setup section: '+start)
  return main.slice(i,j)
}
// MESH23 adds an independent controller after MAT17; isolate only this card.
const code=section('const materialBindOpen=','const proportionalOn=')
const appendCode=section('const materialAttachOpen=','const materialRemoveOpen=')
const names=[
  'materialBindOpen','materialBindSession','materialBindStale','materialBindPending','materialBindQuery',
  'materialBindSelected','materialBindCatalog','materialBindRequest','materialBindLoading','materialBindError',
  'materialBindControls','invalidateMaterialBindCatalog','scheduleMaterialBindCatalog','openMaterialBind',
  'returnMaterialBindFocus','confirmMaterialBind',
  'materialAttachOpen','materialAttachQuery','materialAttachSelected','materialAttachCatalog',
  'invalidateMaterialAttachCatalog','openMaterialAttach','confirmMaterialAttach',
]
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {resolve,reject,promise}}
const flush=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve()}
const exact=' 青 e\u0301 + 🌱 '
const object='原生 + 空 / 网格'
const empty=index=>({index,link:'DATA',material:null,dataMaterialName:null})
const filled=(index,name=exact)=>({index,link:'DATA',material:{name,origin:'LOCAL',useNodes:true,diffuseColor:[.11,.23,.45,1]},dataMaterialName:name})
const rawInfo={slots:[filled(0),empty(1),empty(2)],activeIndex:1,block:null}

function fixture(t,options={}){
  const args={ref,shallowRef,computed,watch,readMaterialSlots,...bind,...reuse,
    objectPicked:ref(true),name:ref(object),vertexGroupDocumentEpoch:ref(4),display:ref('object'),workspace:ref('layout'),
    propTab:ref('material'),writable:ref(true),tool:ref('select'),state:shallowRef({revision:20}),
    mesh:shallowRef({name:object,count:[12,24,7],materialSlotInfo:rawInfo,materialSlotBindBlock:null,materialSlotAttachBlock:null}),
    materialPending:ref(null),materialMovePending:ref(null),materialSlotFacesPending:ref(null),pendingFrame:ref(null),
    host:shallowRef(null),err:ref(''),status:ref(''),auth:'test-only-token',vp:{hasGrab:()=>false},...options,
  }
  for(const key of ['modelLocked','localTarget','numericTransform','insetActive','extrudeActive','slideVertexActive','duplicatePlacement',
    'duplicateElementsActive','regionPending','meshContextOpen','opSearchOpen','weldDialog','deleteDialog','materialAssignPending',
    'materialLinkModePending','materialEmptyAddPending'])args[key]??=ref(false)
  let timerIndex=0
  const timers=new Map(),reads=[],writes=[],focuses=[]
  const trigger={isConnected:true,disabled:false,focus:options=>focuses.push(['button',options])}
  args.host.value={querySelector:selector=>{
    assert.equal(selector,'canvas');return {focus:options=>focuses.push(['canvas',options])}
  }}
  args.setTimeout=(cb,delay)=>{const id=++timerIndex;timers.set(id,{cb,delay});return id}
  args.clearTimeout=id=>timers.delete(id)
  args.api=(path,config)=>{const d=deferred();reads.push({url:new URL(path,'http://example.test'),config,...d});return d.promise}
  args.edit=(...call)=>{const d=deferred();writes.push({call,...d});return d.promise}
  const scope=effectScope()
  const ui=scope.run(()=>new Function(...Object.keys(args),appendCode+code+'\nreturn {'+names.join(',')+'}')( ...Object.values(args)))
  t.after(()=>{ui.invalidateMaterialBindCatalog();ui.invalidateMaterialAttachCatalog();scope.stop()})
  const runTimer=delay=>{
    const next=timers.entries().next().value
    assert(next);const [id,job]=next
    assert.equal(job.delay,delay);timers.delete(id);void job.cb()
    return reads.at(-1)
  }
  const reply=(r,names=[exact],over={})=>{
    const {object,revision,q}=Object.fromEntries(r.url.searchParams)
    r.resolve({object,revision:Number(revision),q,materials:names.map(name=>({name})),truncated:false,block:null,...over})
    return flush()
  }
  const open=()=>ui.openMaterialBind({scope:ui.materialBindControls.value?.scope,trigger})
  const setActive=index=>{args.mesh.value={...args.mesh.value,materialSlotInfo:{...rawInfo,activeIndex:index}}}
  const choose=()=>{ui.materialBindSelected.value=exact}
  return {args,ui,reads,writes,timers,trigger,focuses,runTimer,reply,open,setActive,choose}
}

test('checkout App and Material panel/dialog wire independent MAT17 and MAT09 actions',()=>{
  assert.match(appendCode,/['"]\/api\/material-library\?['"]/)
  assert.doesNotMatch(appendCode,/materialBind|\/api\/material-library-bind\?/)
  assert.match(app,/@attach="openMaterialAttach"/)
  assert.match(app,/@confirm="confirmMaterialAttach"/)
  assert.match(app,/@bind-existing="openMaterialBind"/)
  assert.match(app,/@return-focus="returnMaterialBindFocus"/)
  assert.match(app,/\|\|materialBindOpen.value\|\|/)
  // Both catalog invalidators must be direct calls in the same actual unmount callback.
  // Additional independent cleanup may precede them without changing that contract.
  const cleanup=babelParse(main,{sourceType:'module'}).program.body.filter(node=>
    node.type==='ExpressionStatement'&&node.expression.type==='CallExpression'&&node.expression.callee.name==='onUnmounted')
  assert(cleanup.some(({expression})=>{
    const statements=expression.arguments[0]?.body?.body
    if(!Array.isArray(statements))return false
    const calls=statements.filter(node=>node.type==='ExpressionStatement'&&node.expression.type==='CallExpression'&&
      node.expression.callee.type==='Identifier'&&node.expression.arguments.length===0).map(node=>node.expression.callee.name)
    return calls.includes('invalidateMaterialBindCatalog')&&calls.includes('invalidateMaterialAttachCatalog')
  }),'both catalog invalidators must execute in the same onUnmounted callback')
  assert.match(app,/const preserveMeshSelection=.*'material_slot_bind'/)
  assert.match(app,/const uvPickBefore=.*'material_slot_bind'/)
  assert.match(dialog,/emit\('confirm',props.session\)/)
  assert.match(dialog,/@close-auto-focus="emit\('return-focus',\$event\)"/)
  assert.match(panel,/emit\('attach'\)/)
  assert.match(panel,/emit\('bind-existing'/)
})

test('bind-only reads when opened, exact URL+token, query ABA cancels stale reads without losing latest pending',async t=>{
  const f=fixture(t)
  const {ui,reads}=f
  assert.equal(reads.length,0);assert.equal(f.timers.size,0);assert.equal(ui.materialBindControls.value.scope.index,1)
  f.open()
  const start=f.runTimer(0)
  assert.equal(start.url.pathname,'/api/material-library-bind')
  assert.deepEqual(Object.fromEntries(start.url.searchParams),{object,revision:'20',q:''})
  assert.deepEqual(start.config.headers,{'X-Modeler-Token':'test-only-token'})
  ui.materialBindQuery.value=' 青 + '
  assert(start.config.signal.aborted);assert(ui.materialBindLoading.value)
  const middle=f.runTimer(180)
  assert.equal(middle.url.searchParams.get('q'),' 青 + ')
  ui.materialBindQuery.value=''
  const newest=f.runTimer(180)
  assert(middle.config.signal.aborted)
  await f.reply(start,['旧回包'])
  await f.reply(middle,['旧回包'])
  assert(ui.materialBindLoading.value);assert.equal(ui.materialBindCatalog.value,null)
  await f.reply(newest,[exact],{truncated:true})
  assert.equal(ui.materialBindLoading.value,false)
  assert.deepEqual(ui.materialBindCatalog.value.entries,[{name:exact}])
  assert.equal(ui.materialBindCatalog.value.context.index,1)
  assert.equal(ui.materialBindSelected.value,null)
  f.choose();ui.materialBindQuery.value='盒'.repeat(22)
  assert.equal(ui.materialBindCatalog.value,null)
  assert.equal(ui.materialBindSelected.value,null)
  assert.equal(ui.materialBindLoading.value,false)
  assert.equal(f.timers.size,0)
})

test('native active slot/epoch/revision/workspace ABA and tab leave are sticky; do not retarget queued user intent',async t=>{
  const f=fixture(t)
  const {ui,args}=f
  let captured=ui.materialBindControls.value.scope
  f.setActive(2);ui.openMaterialBind({scope:captured,trigger:f.trigger})
  assert(!ui.materialBindOpen.value)
  f.setActive(1)
  for(const [change,revert] of [
    [()=>f.setActive(2),()=>f.setActive(1)],
    [()=>{args.vertexGroupDocumentEpoch.value++},()=>{args.vertexGroupDocumentEpoch.value--}],
    [()=>{args.workspace.value='modeling'},()=>{args.workspace.value='layout'}],
    [()=>{args.propTab.value='mesh'},()=>{args.propTab.value='material'}],
    [()=>{args.state.value={revision:21}},()=>{args.state.value={revision:20}}],
    [()=>{args.writable.value=false},()=>{args.writable.value=true}],
  ]){
    f.open();captured=ui.materialBindSession.value
    const oldRead=f.runTimer(0)
    change();revert()
    assert(ui.materialBindStale.value);assert(oldRead.config.signal.aborted)
    await f.reply(oldRead);assert.equal(ui.materialBindCatalog.value,null)
    f.choose();await ui.confirmMaterialBind(captured)
    assert.equal(f.writes.length,0)
    ui.materialBindOpen.value=false
  }
  f.open();assert.equal(ui.materialBindStale.value,false)
})

test('explicit close aborts, 409 stays stale, ordinary failure permits fresh read, focus safely returns',async t=>{
  const f=fixture(t)
  const {ui}=f
  f.open();const before=f.runTimer(0);ui.materialBindOpen.value=false
  assert(before.config.signal.aborted)
  f.open();const valid=f.runTimer(0)
  await f.reply(before);assert.equal(ui.materialBindCatalog.value,null)
  valid.reject(Object.assign(new Error('临时读档错误'),{code:503}));await flush()
  assert.equal(ui.materialBindError.value,'临时读档错误');assert(!ui.materialBindStale.value)
  ui.scheduleMaterialBindCatalog(0)
  const retry=f.runTimer(0)
  retry.reject(Object.assign(new Error('版本已变'),{code:409}));await flush()
  assert(ui.materialBindStale.value)
  ui.scheduleMaterialBindCatalog(0)
  assert.equal(f.timers.size,0)
  ui.materialBindOpen.value=false
  const event={preventDefault(){this.prevented=true}}
  ui.returnMaterialBindFocus(event)
  assert(event.prevented)
  assert.deepEqual(f.focuses,[['button',{preventScroll:true}]])
  f.open();f.trigger.isConnected=false
  ui.returnMaterialBindFocus(event)
  assert.deepEqual(f.focuses.at(-1),['canvas',{preventScroll:true}])
})

test('actual confirmation checks opening identity, exact catalog choice, single native transaction and authoritative receipt',async t=>{
  const f=fixture(t)
  const {ui,args}=f
  f.open();const old=ui.materialBindSession.value;ui.materialBindOpen.value=false
  f.open();const current=ui.materialBindSession.value
  const r=f.runTimer(0)
  await f.reply(r)
  await ui.confirmMaterialBind(current)
  assert.equal(f.writes.length,0)
  f.choose()
  await ui.confirmMaterialBind(old)
  assert.equal(f.writes.length,0)
  const writing=ui.confirmMaterialBind(current)
  assert(ui.materialBindPending.value);assert(!ui.materialBindOpen.value)
  assert.deepEqual(f.writes[0].call,['material_slot_bind',{index:1,fromCount:3,name:exact},object])
  assert.equal(args.mesh.value.materialSlotInfo.slots[1].material,null)
  f.open();await ui.confirmMaterialBind(current);assert.equal(f.writes.length,1)
  const table={...rawInfo,slots:[filled(0),filled(1),empty(2)]}
  args.mesh.value={...args.mesh.value,materialSlotInfo:table}
  args.state.value={revision:21,mesh:args.mesh.value,materialSlotBind:{index:1,name:exact}}
  f.writes[0].resolve(true);await writing
  assert.equal(ui.materialBindPending.value,false);assert.match(args.status.value,/已绑定 .*槽 #1.*未更改面索引/)
  assert.equal(args.err.value,'')
})

test('wrong native receipt is flagged once, never replayed; late formerly-valid result cannot overwrite a different document status',async t=>{
  for(const changed of [false,true]){
    const f=fixture(t)
    f.open();await f.reply(f.runTimer(0));f.choose()
    const w=f.ui.confirmMaterialBind(f.ui.materialBindSession.value)
    assert.equal(f.writes.length,1)
    f.args.state.value={revision:21,mesh:f.args.mesh.value,materialSlotBind:{index:2,name:exact}}
    if(changed){f.args.vertexGroupDocumentEpoch.value++;f.args.status.value='另一项目已打开'}
    f.writes[0].resolve(true);await w
    assert.equal(f.writes.length,1)
    assert.equal(f.ui.materialBindPending.value,false)
    if(changed){assert.equal(f.args.status.value,'另一项目已打开');assert.equal(f.args.err.value,'')}
    else assert.match(f.args.err.value,/回执不一致.*不要重复提交/)
  }
})


test('existing append still uses its own exact catalog and action; bind does not borrow previously loaded append results',async t=>{
  const f=fixture(t)
  const {ui}=f
  ui.openMaterialAttach()
  const first=f.runTimer(0)
  assert.equal(first.url.pathname,'/api/material-library')
  assert.deepEqual(Object.fromEntries(first.url.searchParams),{object,revision:'20',q:''})
  assert.deepEqual(first.config.headers,{'X-Modeler-Token':'test-only-token'})
  await f.reply(first,[exact],{truncated:true})
  assert.deepEqual(ui.materialAttachCatalog.value.entries,[{name:exact}])
  assert.equal(ui.materialBindCatalog.value,null)
  assert.equal(ui.materialBindSelected.value,null)
  ui.materialAttachSelected.value=exact
  const attaching=ui.confirmMaterialAttach()
  assert.equal(f.writes.length,1)
  assert.deepEqual(f.writes[0].call,['material_slot_attach',{name:exact,fromCount:3,fromIndex:1},object])
  f.writes[0].resolve(true);await attaching
  f.open()
  const bindRead=f.runTimer(0)
  assert.equal(bindRead.url.pathname,'/api/material-library-bind')
  assert.equal(ui.materialBindCatalog.value,null)
  await f.reply(bindRead,[exact])
  assert.deepEqual(ui.materialBindCatalog.value.entries,[{name:exact}])
  assert.equal(ui.materialAttachCatalog.value,null)
  assert.equal(ui.materialBindSelected.value,null)
})
