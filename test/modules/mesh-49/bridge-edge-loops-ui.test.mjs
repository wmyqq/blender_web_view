import test from 'node:test'
import assert from 'node:assert/strict'
import {nativeFixture} from './bridge-test-data.mjs'
import {BRIDGE_LOOP_TYPES,BRIDGE_INTERPOLATIONS,BRIDGE_PROFILE_SHAPES,BRIDGE_LIMITS,bridgeEdgeLoopsDefaults,
 bridgeEdgeLoopsOptions,captureBridgeEdgeLoopsScope,sameBridgeEdgeLoopsBase,bridgeEdgeLoopsEligibility,
 sameBridgeEdgeLoopsScope,bridgeEdgeLoopsPreviewCommand,validBridgeEdgeLoopsPreview,bridgeEdgeLoopsCancel,
 bridgeEdgeLoopsCommand,validBridgeEdgeLoopsReceipt,bridgeEdgeLoopsOverlay} from '../../../src/modules/mesh-49/bridge-edge-loops-ui.mjs'
import {createBridgeEdgeLoopsController} from '../../../src/modules/mesh-49/bridge-edge-loops-controller.mjs'

test('matches all nine Blender bridge RNA defaults, enums and hard ranges',()=>{
 const draft=bridgeEdgeLoopsDefaults()
 assert.deepEqual(bridgeEdgeLoopsOptions(draft),{type:'SINGLE',useMerge:false,mergeFactor:.5,twistOffset:0,
  numberCuts:0,interpolation:'PATH',smoothness:1,profileShapeFactor:0,profileShape:'SMOOTH'})
 for(const [key,opts] of Object.entries({type:BRIDGE_LOOP_TYPES,interpolation:BRIDGE_INTERPOLATIONS,profileShape:BRIDGE_PROFILE_SHAPES})){
  for(const [value] of opts)assert.equal(bridgeEdgeLoopsOptions({...draft,[key]:value})[key],value)
  assert.equal(bridgeEdgeLoopsOptions({...draft,[key]:'UNKNOWN'}),null)
 }
 for(const [key,range] of Object.entries(BRIDGE_LIMITS)){
  for(const value of range)assert.equal(bridgeEdgeLoopsOptions({...draft,[key]:String(value)})[key],value)
  for(const value of [range[0]-1,range[1]+1,'Infinity',NaN,'0x10','',null,false]){
   assert.equal(bridgeEdgeLoopsOptions({...draft,[key]:value}),null,key+': '+value)
  }
 }
 for(const key of ['numberCuts','twistOffset'])assert.equal(bridgeEdgeLoopsOptions({...draft,[key]:.5}),null)
 assert.equal(bridgeEdgeLoopsOptions({...draft,useMerge:'false'}),null)
 assert.equal(bridgeEdgeLoopsOptions({...draft,profileShapeFactor:' -0 '}).profileShapeFactor,0)
 assert.equal(bridgeEdgeLoopsOptions({...draft,mergeFactor:'2.5e-1'}).mergeFactor,.25)
})

test('reuses native mesh scope for v/e/f but blocks bad snapshot, hidden IDs, feature off and duplicate IDs',()=>{
 for(const name of ['edge_default','vertex_merge','face_default']){
  const {live,draft}=nativeFixture(name),base=captureBridgeEdgeLoopsScope(live),scope=bridgeEdgeLoopsEligibility(live,draft)
  assert.ok(base&&scope)
  assert.deepEqual(base.ids,[...live.ids].reverse())
  assert.ok(sameBridgeEdgeLoopsBase(base,captureBridgeEdgeLoopsScope({...live,ids:[...live.ids].reverse()})))
  for(const invalid of [{enabled:false},{mode:'o'},{ids:[]},{ids:[-1]},{ids:[1,1]},{ids:[1e6]},
   {object:'Other'},{revision:null},{epoch:-1},{generation:1.5},{workspace:null},{mesh:{...live.mesh,bridgeEdgeLoopsBlock:'SHAPE_KEYS'}},
   {mesh:{...live.mesh,count:[0,0,0]}},{mesh:{...live.mesh,hidden:{[live.mode]:[live.ids[0]]}}}]){
   assert.equal(captureBridgeEdgeLoopsScope({...live,...invalid}),null)
  }
  assert.equal(sameBridgeEdgeLoopsBase(base,captureBridgeEdgeLoopsScope({...live,mesh:{...live.mesh}})),false)
  for(const altered of [{revision:8},{epoch:1},{generation:1},{workspace:'uv'},{ids:live.ids.slice(1)}]){
   assert.equal(sameBridgeEdgeLoopsScope(scope,bridgeEdgeLoopsEligibility({...live,...altered},draft)),false)
  }
 }
})

test('exact scoped preview and explicit confirmation accept growing, equal-count and shrinking topology results',()=>{
 for(const name of ['edge3','edge2','edge_default','vertex_merge','face_default']){
  const {live,draft,preview}=nativeFixture(name),scope=bridgeEdgeLoopsEligibility(live,draft),result=preview(7,1)
  const pq=bridgeEdgeLoopsPreviewCommand(scope,live,draft,1)
  assert.deepEqual(pq,{object:live.object,revision:7,sequence:1,bridge:{mode:live.mode,ids:result.sourceIds,...scope.options}})
  assert.equal(bridgeEdgeLoopsPreviewCommand(scope,live,draft,0),null)
  assert.ok(validBridgeEdgeLoopsPreview(result,scope,1))
  if(name==='vertex_merge')assert.deepEqual(result.after,[4,4,0])
  const sameCount={...result,...live.mesh,after:[...result.before],selected:[],selectedDomains:{v:[],e:[],f:[]}}
  assert.ok(validBridgeEdgeLoopsPreview(sameCount,scope,1),'no arbitrary growth assumption; backend decides if result is a change')
  assert.equal(bridgeEdgeLoopsCommand(scope,live,draft,result,1,false),null)
  assert.equal(bridgeEdgeLoopsCommand(scope,{...live,revision:8},draft,result,1,true),null)
  assert.equal(bridgeEdgeLoopsCommand(scope,live,{...draft,useMerge:!draft.useMerge},result,1,true),null)
  assert.deepEqual(bridgeEdgeLoopsCommand(scope,live,draft,result,1,true),{
   op:'bridge_edge_loops_native',object:'Samples',data:{...pq.bridge,confirm:true,sequence:1,proof:result.proof}})
  const overlay=bridgeEdgeLoopsOverlay(result)
  assert.deepEqual(overlay.moves,result.selectedDomains.v.map(i=>[result.vertices[i],result.vertices[i]]))
  assert.deepEqual(overlay.resultEdges,result.selectedDomains.e.map(i=>result.edges[i].map(v=>result.vertices[v])))
 }
})

test('corrupted native topology, flags, parameter/selection echoes and proof are rejected; only exact envelope can cancel',()=>{
 const {live,draft,preview}=nativeFixture('edge2')
 const scope=bridgeEdgeLoopsEligibility(live,draft),good=preview(7,1)
 for(const mutate of [r=>r.edges[0]=[0,100],r=>r.vertices[0][0]=Infinity,r=>r.faces[0]=[2,4,2],
  r=>r.selectedDomains.e=[1000],r=>r.selectedDomains.e.push(r.selectedDomains.e[0]),r=>r.hidden.e=[r.selected[0]],
  r=>r.selected=[1],r=>r.sourceIds.reverse(),r=>r.after[2]=0,r=>r.before[0]=7,r=>r.kind='BRIDGE_RIMS',
  r=>r.signature='abc',r=>r.options.numberCuts++,r=>r.options.unknown=false,r=>delete r.options.type]){
  const bad=preview(7,1);mutate(bad)
  assert.equal(validBridgeEdgeLoopsPreview(bad,scope,1),false,mutate.toString())
  assert.deepEqual(bridgeEdgeLoopsCancel(scope,bad,1),{object:live.object,revision:7,sequence:1,proof:good.proof})
 }
 for(const bad of [{object:'Other'},{proof:'bad'},{sequence:2},{revision:8}]){
  assert.equal(validBridgeEdgeLoopsPreview({...good,...bad},scope,1),false)
  assert.equal(bridgeEdgeLoopsCancel(scope,{...good,...bad},1),null)
 }
})

test('receipt matches proof geometry, per-domain selection, hidden state, active object and next revision',()=>{
 const {live,draft,preview,receipt}=nativeFixture('edge2'),scope=bridgeEdgeLoopsEligibility(live,draft),p=preview(7,4)
 assert.ok(validBridgeEdgeLoopsReceipt(receipt(8),scope,p,4))
 const native=receipt(8)
 native.mesh.edges[0].reverse()
 native.mesh.faces[0].push(native.mesh.faces[0].shift())
 native.mesh.vertices[0][0]+=5e-8
 assert.ok(validBridgeEdgeLoopsReceipt(native,scope,p,4),'native storage rounding, edge reversal and cyclic face start are allowed')
 for(const mutate of [r=>r.revision++,r=>r.mesh.name='Other',r=>r.mesh.count[0]+=1,
  r=>r.mesh.vertices[0][0]+=.01,r=>r.mesh.faces[0].reverse(),r=>r.mesh.hidden.e=[0],r=>r.selected=[],
  r=>r.bridgeEdgeLoops.signature='bad',r=>r.bridgeEdgeLoops.previewSignature='0'.repeat(64),
  r=>delete r.bridgeEdgeLoops.previewSignature,r=>r.bridgeEdgeLoops.faces[0].reverse(),r=>r.bridgeEdgeLoops.selectedDomains.v=[Infinity]]){
  const bad=receipt(8);mutate(bad);assert.equal(validBridgeEdgeLoopsReceipt(bad,scope,p,4),false,mutate.toString())
 }
})

test('native-certified remapping allows new native IDs, signature, and float coordinates only in the saved snapshot',()=>{
 const {live,draft,preview,receipt}=nativeFixture('edge2')
 const scope=bridgeEdgeLoopsEligibility(live,draft),p=preview(7,1),reply=receipt(8),r=reply.bridgeEdgeLoops
 const remap=([v,e,f])=>({v:i=>v-1-i,e:i=>e-1-i,f:i=>f-1-i})
 const map=remap(r.after)
 r.vertices.reverse()
 r.vertices[map.v(8)][0]+=8e-7
 r.edges=r.edges.map(e=>e.map(map.v)).reverse()
 r.faces=r.faces.map(f=>f.map(map.v)).reverse()
 for(const d of ['v','e','f']){
  r.selectedDomains[d]=r.selectedDomains[d].map(map[d]).sort((a,b)=>a-b)
  r.hidden[d]=r.hidden[d].map(map[d]).sort((a,b)=>a-b)
 }
 r.selected=[...r.selectedDomains.e];r.signature='ff'.repeat(32)
 reply.selected=[...r.selected]
 for(const k of ['vertices','edges','faces','hidden'])reply.mesh[k]=structuredClone(r[k])
 assert.deepEqual(r.after,p.after)
 assert.notDeepEqual(r.vertices,p.vertices)
 assert.notDeepEqual(r.edges,p.edges)
 assert.notDeepEqual(r.faces,p.faces)
 assert.notEqual(r.signature,p.signature)
 assert.ok(validBridgeEdgeLoopsReceipt(reply,scope,p,1))
 reply.mesh.vertices[map.v(8)][0]+=.01
 assert.equal(validBridgeEdgeLoopsReceipt(reply,scope,p,1),false,'the committed side must still match its own persisted geometry')
})

async function awaitPhase(c,phase){
 for(let i=0;i<200&&c.getState().phase!==phase;i++)await new Promise(r=>setTimeout(r,1))
 assert.equal(c.getState().phase,phase)
}
function createFixture(custom={}){
 const {live,draft,preview,receipt}=nativeFixture('edge2')
 const calls=[]
 let blocked=false
 const c=createBridgeEdgeLoopsController({getLive:()=>live,getDraft:()=>draft,blocked:()=>blocked,
  onState:()=>{},preview:async p=>{calls.push(['preview',p]);return preview(p.revision,p.sequence)},
  cancel:async p=>{calls.push(['cancel',p])},commit:async(p,ctx)=>{
   calls.push(['commit',p]);return validBridgeEdgeLoopsReceipt(receipt(8),ctx.scope,ctx.preview,ctx.sequence)
  },...custom})
 return {c,calls,live,draft,preview,setBlocked:b=>{blocked=b}}
}

test('only exact ready state allows explicit confirm, with no duplicate or optimistic commit',async()=>{
 const {c,calls}=createFixture()
 const old=c.getState();assert.ok(c.open());assert.equal(c.open(),false)
 await awaitPhase(c,'ready')
 const ready=c.getState()
 assert.deepEqual(calls.map(x=>x[0]),['preview'])
 assert.equal(await c.apply(ready,false),false)
 assert.equal(await c.apply(old,true),false)
 const saving=c.apply(ready,true)
 assert.equal(await c.apply(ready,true),false)
 assert.equal(c.cancel(),false)
 assert.equal(await saving,true)
 assert.equal(c.getState().phase,'idle')
 assert.deepEqual(calls.map(x=>x[0]),['preview','commit'])
})

test('stale pending scope retires delayed proof; new preview cannot race retirement',async()=>{
 let release,finishCancel
 const waiting=new Promise(r=>{release=r}),retiring=new Promise(r=>{finishCancel=r}),cancelled=[]
 const {c,live,preview}=createFixture({preview:()=>waiting,cancel:p=>{cancelled.push(p);return retiring}})
 assert.ok(c.open());live.revision++;c.observe()
 assert.equal(c.getState().phase,'retiring');assert.equal(c.open(),false)
 release(preview(7,1));await new Promise(r=>setTimeout(r,1))
 assert.equal(c.open(),false)
 assert.deepEqual(cancelled,[{object:'Samples',revision:7,sequence:1,proof:'ab'.repeat(32)}])
 finishCancel();await awaitPhase(c,'idle')
})

test('changing draft, feature availability or workspace invalidates even a ready proof',async()=>{
 for(const change of [f=>f.draft.twistOffset='-2',f=>f.setBlocked(true),f=>f.live.workspace='uv']){
  const fixture=createFixture(),{c,calls}=fixture
  assert.ok(c.open());await awaitPhase(c,'ready')
  const stale=c.getState();change(fixture)
  assert.equal(await c.apply(stale,true),false)
  await awaitPhase(c,'idle');assert.deepEqual(calls.map(x=>x[0]),['preview','cancel'])
 }
})

test('bad result retires proof before showing retryable error; failed write receipt is never retried',async()=>{
 const f=nativeFixture('edge2'),calls=[]
 const {c}=createFixture({preview:async req=>{
  calls.push('preview');const p=f.preview(req.revision,req.sequence)
  if(req.sequence===1)p.options.type='PAIRS'
  return p
 },cancel:async()=>{calls.push('cancel')},commit:async()=>{calls.push('commit');return false}})
 assert.ok(c.open());await awaitPhase(c,'error')
 assert.match(c.getState().stage,/无法核验/)
 assert.deepEqual(calls,['preview','cancel'])
 assert.ok(c.cancel());assert.ok(c.open());await awaitPhase(c,'ready')
 assert.equal(await c.apply(c.getState(),true),false)
 assert.equal(c.getState().phase,'idle')
 assert.deepEqual(calls,['preview','cancel','preview','commit','cancel'])
})
