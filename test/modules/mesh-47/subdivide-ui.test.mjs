import test from 'node:test'
import assert from 'node:assert/strict'
import {
 captureSubdivideScope,sameSubdivideBase,sameSubdivideScope,subdivideDefaults,subdivideOptions,subdivideEligibility,
 subdividePreviewCommand,validSubdividePreview,subdivideCancel,subdivideCommand,validSubdivideReceipt,subdivideOverlay
} from '../../../src/modules/mesh-47/subdivide-ui.mjs'
import {createSubdivideController} from '../../../src/modules/mesh-47/subdivide-controller.mjs'

const mesh={
 name:'Mixed',subdivideMeshBlock:null,count:[7,7,2],
 vertices:[[0,0,0],[2,0,0],[2,2,0],[0,2,0],[3,1,0],[4,0,0],[5,0,0]],
 edges:[[0,1],[1,2],[2,3],[3,0],[1,4],[4,2],[5,6]],
 faces:[[0,1,2,3],[1,4,2]],hidden:{v:[5,6],e:[6],f:[]}
}
const live={enabled:true,object:'Mixed',mesh,mode:'e',ids:[2,1],revision:4,epoch:2,generation:3,workspace:'modeling'}
const draft={...subdivideDefaults(),cuts:'2',smoothness:'.15',ngon:false,quadcorner:'FAN',fractal:'1e-2',fractalAlongNormal:'.8',seed:'4'}
const scope=subdivideEligibility(live,draft),serial=7,proof='ab'.repeat(32),signature='ce'.repeat(32)
// Protocol fixtures, not an independent assertion of Blender's subdivision topology.
function native(s=scope){
 const selectedDomains={v:[1,2,3,7,8],e:[1,2,7,8],f:[0,1]}
 return {
  object:s.object,kind:'SUBDIVIDE_MESH',mode:s.mode,sourceIds:[...s.ids].sort((a,b)=>a-b),options:{...s.options},
  before:s.before,after:[9,9,2],vertices:[...mesh.vertices,[2,.666667419,0],[1.33,2,0]],
  edges:[[0,1],[1,7],[2,8],[3,0],[1,4],[4,2],[5,6],[7,2],[8,3]],
  faces:[[0,1,7,2,8,3],[1,4,2,7]],hidden:{v:[5,6],e:[6],f:[]},
  signature,selectedDomains,selected:selectedDomains[s.mode]
 }
}
const preview=(s=scope,sequence=serial)=>({...native(s),revision:s.revision,sequence,proof})
function receipt(s=scope){
 const r=native(s)
 return {
  revision:s.revision+1,selected:r.selected,subdivideMesh:r,
  mesh:{...mesh,count:r.after,hidden:structuredClone(r.hidden),
   vertices:r.vertices.map(p=>p.map(n=>Number(n.toFixed(7)))),edges:structuredClone(r.edges),faces:structuredClone(r.faces)}
 }
}
test('exact Blender RNA fields: defaults, all quad corner enums, hard bounds and integer parameters',()=>{
 assert.deepEqual(subdivideOptions(subdivideDefaults()),{cuts:1,smoothness:0,ngon:true,quadcorner:'STRAIGHT_CUT',fractal:0,fractalAlongNormal:0,seed:0})
 for(const quadcorner of ['INNERVERT','PATH','STRAIGHT_CUT','FAN'])assert.equal(subdivideOptions({...draft,quadcorner}).quadcorner,quadcorner)
 const hard={...draft,cuts:100,smoothness:1000,fractal:1000000,fractalAlongNormal:1,seed:2147483647}
 assert.deepEqual(subdivideOptions(hard),hard)
 for(const mutation of [{cuts:0},{cuts:101},{cuts:'1.5'},{cuts:''},{cuts:' '},{cuts:'0xff'},{cuts:true},{cuts:'NaN'},
  {smoothness:-.01},{smoothness:1000.001},{smoothness:'1/2'},{smoothness:null},{fractal:-1},{fractal:1000001},
  {fractalAlongNormal:1.001},{fractalAlongNormal:-.001},{seed:-1},{seed:2147483648},{seed:0.1},
  {ngon:1},{quadcorner:'INTENTIONAL_WRONG'},{smoothness:Infinity}]){
  assert.equal(subdivideOptions({...draft,...mutation}),null,JSON.stringify(mutation))
 }
 assert.equal(subdivideOptions({...draft,smoothness:'-0'}).smoothness,0)
})
test('visible v/e/f scopes support mixed geometry and preserve ordered selection identity',()=>{
 for(const [mode,ids] of [['v',[0,2,1]],['e',[2,1,0]],['f',[1,0]]]){
  const now={...live,mode,ids},captured=captureSubdivideScope(now)
  assert.ok(captured);assert.notEqual(captured.ids,ids);assert.deepEqual(captured.ids,ids)
  const s=subdivideEligibility(now,draft)
  assert.ok(validSubdividePreview(preview(s),s,serial))
  assert.ok(validSubdivideReceipt(receipt(s),s,preview(s),serial))
  assert.notEqual(sameSubdivideBase(captured,captureSubdivideScope({...now,ids:[...ids].reverse()})),true)
 }
 for(const change of [{enabled:false},{ids:[]},{ids:[1,1]},{ids:[6]},{ids:[7]},{ids:[-1]},{ids:['0']},{ids:[0.5]},
  {object:'Elsewhere'},{revision:1.25},{epoch:-1},{generation:null},{workspace:null},{mode:'object'},
  {mesh:{...mesh,subdivideMeshBlock:'共有网格'}},{mesh:{...mesh,hidden:{e:{0:6}}}},
  {mesh:{...mesh,count:[7,7,3]}},{mesh:{...mesh,edges:null}}]){
  assert.equal(captureSubdivideScope({...live,...change}),null,JSON.stringify(change))
 }
 assert.ok(captureSubdivideScope({...live,mode:'v',ids:[4]}),'native decides whether selected vertices contain an edge')
})
test('preview/cancel/confirm bind full native parameters, object, revision, sequence, generation and selection',()=>{
 const p=preview()
 const want={mode:'e',ids:[1,2],cuts:2,smoothness:.15,ngon:false,quadcorner:'FAN',fractal:.01,fractalAlongNormal:.8,seed:4}
 assert.deepEqual(subdividePreviewCommand(scope,live,draft,serial),{object:mesh.name,revision:4,sequence:serial,subdivide:want})
 assert.deepEqual(subdivideCommand(scope,live,draft,p,serial,true),{op:'subdivide_mesh',object:mesh.name,data:{...want,confirm:true,sequence:serial,proof}})
 assert.deepEqual(subdivideCancel(scope,p,serial),{object:mesh.name,revision:4,sequence:serial,proof})
 assert.equal(subdivideCommand(scope,live,draft,p,serial,false),null)
 assert.equal(subdividePreviewCommand(scope,live,draft,0),null)
 for(const diff of [{mode:'v'},{ids:[1,2]},{revision:5},{epoch:3},{generation:4},{workspace:'layout'},{mesh:{...mesh}},{enabled:false}]){
  assert.equal(subdividePreviewCommand(scope,{...live,...diff},draft,serial),null)
  assert.equal(subdivideCommand(scope,{...live,...diff},draft,p,serial,true),null)
 }
 for(const diff of [{cuts:'3'},{smoothness:'.16'},{ngon:true},{quadcorner:'PATH'},{fractal:'1'},{fractalAlongNormal:'1'},{seed:'5'}]){
  assert.equal(sameSubdivideScope(scope,subdivideEligibility(live,{...draft,...diff})),false)
  assert.equal(subdivideCommand(scope,live,{...draft,...diff},p,serial,true),null)
 }
 assert.equal(subdivideCancel(scope,{...p,revision:5},serial),null)
 assert.ok(subdivideCancel(scope,{...p,faces:null},serial),'retire a malformed result only using its exact envelope')
})
test('preview rejects malformed topology, source or proof and never draws hidden points/edges',()=>{
 const p=preview()
 for(const mutate of [
  x=>{x.proof='fake'},x=>{x.signature='fake'},x=>{x.sequence++},x=>{x.revision++},x=>{x.object='Other'},
  x=>{x.mode='f'},x=>{x.sourceIds.reverse()},x=>{x.kind='SUBDIVIDE_WIRE'},x=>{x.options.seed++},
  x=>{x.options.extra=true},x=>{x.before[0]++},x=>{x.after[0]++},x=>{x.vertices[7][0]=NaN},
  x=>{x.edges[7]=[7,-1]},x=>{x.faces[0]=[1,1,2]},x=>{x.hidden.v=[0,0]},x=>{x.selectedDomains.e.push(6)},
  x=>{x.selected=[]},x=>{x.selectedDomains.f=[2]}
 ]){
  const x=structuredClone(p);mutate(x);assert.equal(validSubdividePreview(x,scope,serial),false,mutate.toString())
 }
 const unchanged={...p,after:mesh.count,vertices:mesh.vertices,edges:mesh.edges,faces:mesh.faces,hidden:mesh.hidden,
  selected:[1,2],selectedDomains:{v:[1,2,3],e:[1,2],f:[]}}
 assert.equal(validSubdividePreview(unchanged,scope,serial),false,'Blender no-op never authorizes a write')
 const overlay=subdivideOverlay(p)
 assert.deepEqual(overlay.moves,p.selectedDomains.v.map(i=>[p.vertices[i],p.vertices[i]]))
 assert.deepEqual(overlay.resultEdges,p.selectedDomains.e.map(i=>p.edges[i].map(v=>p.vertices[v])))
 assert.equal(overlay.object,'Mixed')
})
test('confirm accepts only native preview-equal results and matching rounded viewport snapshot',()=>{
 const p=preview()
 assert.ok(validSubdivideReceipt(receipt(),scope,p,serial))
 const alternate=receipt()
 alternate.mesh.edges[0].reverse();alternate.mesh.faces[0].push(alternate.mesh.faces[0].shift())
 assert.ok(validSubdivideReceipt(alternate,scope,p,serial),'viewport edge endpoints and cyclic start are representational only')
 for(const mutate of [
  x=>{x.revision++},x=>{x.mesh.count=[0,0,0]},x=>{x.mesh.name='Other'},x=>{x.selected=[]},
  x=>{x.subdivideMesh.signature=proof},x=>{x.subdivideMesh.options.smoothness=0},x=>{x.subdivideMesh.vertices[7][0]+=1e-9},
  x=>{x.subdivideMesh.hidden.v=[]},x=>{x.subdivideMesh.faces[0].push(x.subdivideMesh.faces[0].shift())},
  x=>{x.mesh.hidden.v=[]},x=>{x.mesh.vertices[7][0]+=.000002},x=>{x.mesh.edges[2]=[8,1]},x=>{x.mesh.faces[0].reverse()}
 ]){
  const x=receipt();mutate(x);assert.equal(validSubdivideReceipt(x,scope,p,serial),false,mutate.toString())
 }
})
const deferred=()=>{
 let resolve,reject
 const promise=new Promise((y,n)=>{resolve=y;reject=n})
 return {promise,resolve,reject}
}
const drain=async()=>{for(let i=0;i<16;i++)await Promise.resolve()}
function harness(){
 let current=live,typed=draft,blocked=false
 const requests=[],cancels=[],commits=[],states=[],errors=[]
 const request=deferred(),retirement=deferred(),confirmation=deferred()
 const controller=createSubdivideController({
  getLive:()=>current,getDraft:()=>typed,blocked:()=>blocked,preview:payload=>{requests.push(payload);return request.promise},
  cancel:payload=>{cancels.push(payload);return retirement.promise},
  commit:(payload,receipt)=>{commits.push([payload,receipt]);return confirmation.promise},onState:s=>states.push(s),onCommitError:e=>errors.push(e)
 })
 return {controller,request,retirement,confirmation,requests,cancels,commits,states,errors,
  change({next=live,nextDraft=draft,isBlocked=false}={}){current=next;typed=nextDraft;blocked=isBlocked;controller.observe()}}
}
test('controller opens one preview, commits once from the exact rendered ready state, and never sends on Enter without explicit confirmation',async()=>{
 const h=harness(),c=h.controller
 assert.equal(c.open(),true);assert.equal(c.open(),false)
 assert.deepEqual(h.states.map(x=>x.phase),['pending']);assert.equal(h.commits.length,0)
 assert.equal(await c.apply(c.getState(),true),false)
 h.request.resolve(preview(scope,1));await drain()
 const ready=c.getState()
 assert.equal(ready.phase,'ready')
 assert.equal(await c.apply({...ready},true),false);assert.equal(await c.apply(ready,false),false)
 const apply=c.apply(ready,true)
 assert.equal(c.getState().phase,'committing')
 assert.equal(c.cancel(),false);assert.equal(await c.apply(ready,true),false)
 h.confirmation.resolve(true);assert.equal(await apply,true)
 assert.equal(h.commits.length,1);assert.deepEqual(h.cancels,[])
 assert.deepEqual(h.states.map(x=>x.phase),['pending','ready','committing','idle'])
})
test('pending scope revocation retires late proof before a subsequent request and cannot commit',async()=>{
 for(const diff of [{next:{...live,epoch:5}},{next:{...live,generation:9}},{nextDraft:{...draft,cuts:'4'}},{isBlocked:true}]){
  const h=harness(),c=h.controller
  assert.equal(c.open(),true);h.change(diff);assert.equal(c.getState().phase,'retiring')
  assert.equal(c.open(),false)
  h.request.resolve(preview(scope,1));await drain()
  assert.deepEqual(h.cancels,[{object:mesh.name,revision:4,sequence:1,proof}])
  assert.equal(c.open(),false);assert.equal(h.commits.length,0)
  h.retirement.resolve();await drain();assert.equal(c.getState().phase,'idle')
  h.change();assert.equal(c.open(),true);await drain();assert.equal(h.requests[1].sequence,2)
 }
})
test('ready draft cancellation retires before reuse, malformed preview never confirms; failures can reconfigure',async()=>{
 {
  const h=harness(),c=h.controller
  c.open();h.request.resolve(preview(scope,1));await drain()
  const ready=c.getState()
  assert.equal(c.cancel(),true);assert.equal(c.cancel(),false);assert.equal(await c.apply(ready,true),false)
  assert.equal(h.cancels.length,1);assert.equal(c.open(),false)
  h.retirement.resolve();await drain();assert.equal(c.getState().phase,'idle')
 }
 for(const corrupt of ['shape','envelope','network']){
  const h=harness(),c=h.controller
  c.open()
  if(corrupt==='network')h.request.reject(new Error('预览失败'))
  else h.request.resolve({...preview(scope,1),...(corrupt==='shape'?{faces:[[]]}:{revision:99})})
  h.retirement.resolve();await drain()
  const bad=c.getState()
  assert.equal(bad.phase,'error')
  assert.match(bad.stage,/无法核验|预览失败/)
  assert.equal(h.cancels.length,corrupt==='shape'?1:0)
  assert.equal(await c.apply(bad,true),false);assert.equal(h.commits.length,0)
  assert.equal(c.cancel(),true);assert.equal(c.getState().phase,'idle')
 }
})
test('ambiguous commit never repeats, retires the attempted proof and reports the error',async()=>{
 const h=harness(),c=h.controller
 c.open();h.request.resolve(preview(scope,1));await drain()
 const ready=c.getState(),result=c.apply(ready,true)
 const e=new Error('connection dropped')
 h.confirmation.reject(e);h.retirement.resolve()
 assert.equal(await result,false);assert.equal(await c.apply(ready,true),false)
 assert.deepEqual(h.errors,[e]);assert.equal(h.cancels.length,1);assert.equal(h.commits.length,1)
 assert.equal(c.getState().phase,'idle')
})
