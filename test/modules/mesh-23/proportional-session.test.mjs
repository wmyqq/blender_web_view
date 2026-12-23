import test from 'node:test'
import assert from 'node:assert/strict'
import * as p from '../../../src/modules/mesh-23/proportional-session.mjs'
const preference={on:true,radius:1,connectedOnly:true,falloff:'SMOOTH'}
const base={enabled:true,proportionalMoveBlock:null,display:'edit',mode:'v',epoch:5,revision:11,object:'模型',
  viewKey:'front-ortho:17',vertexCount:4,ids:[1]}
const flush=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve()}
function fixture(){
  let live={...base}
  const reads=[],moves=[],states=[],cancels=[],writes=[]
  const s=p.createProportionalSession({getLive:()=>live,read:request=>new Promise((resolve,reject)=>reads.push({request,resolve,reject})),
    onState:state=>states.push(state),onPreview:preview=>moves.push(preview),onCancel:r=>cancels.push(r),
    commit:data=>new Promise(resolve=>writes.push({data,resolve}))})
  const reply=(r,weights=[.2,1,.4,0],over={})=>r.resolve({...r.request,vertexCount:4,weights,...over})
  return {s,reads,moves,states,cancels,writes,reply,set:change=>{live={...live,...change};s.sync()}}
}
test('scope: O off stays plain; exact native eligibility requires one visible valid vertex-mode domain and a scoped view',()=>{
  const f=fixture()
  assert.equal(f.s.start({...preference,on:false}),'plain')
  assert.equal(f.reads.length,0)
  for(const change of [{mode:'e'},{ids:[1,1]},{ids:[8]},{proportionalMoveBlock:'有新修改器'},{enabled:false},{viewKey:''}]){
    const g=fixture();g.set(change);assert.equal(g.s.start(preference),'blocked');assert.equal(g.reads.length,0)
  }
  assert.equal(p.proportionalSettings({...preference,falloff:'LINEAR'}),null)
  assert.equal(p.nextProportionalRadius(1,1),1.1)
  assert.equal(p.nextProportionalRadius(.001,-1),.001)
  assert.equal(p.nextProportionalRadius(100,1),100)
  assert.equal(p.proportionalWheelSteps({deltaX:0,deltaY:120}),1)
  assert.equal(p.proportionalWheelSteps({deltaX:0,deltaY:-120}),-1)
  assert.equal(p.proportionalWheelSteps({deltaX:120,deltaY:3}),0)
})
test('read-only weight response schema; no local falloff and restores old affected points when shrinking radius',()=>{
  const req=p.proportionalRequest(p.proportionalScope(base),p.proportionalSettings(preference),1)
  const good={...req,vertexCount:4,weights:[.2,1,.4,0]}
  assert.deepEqual(p.readNativeProportionalWeights(good,req,4),good.weights)
  for(const changed of [{radius:2},{ids:[0]},{revision:12},{vertexCount:3},{weights:[0,1,.5]},{weights:[0,0,.5,0]},
    {weights:[0,1,NaN,0]},{weights:[0,1,-.01,0]}])assert.equal(p.readNativeProportionalWeights({...good,...changed},req,4),null)
  const verts=[[1,0,0],[2,0,0],[3,0,0],[4,0,0]]
  const first=p.proportionalPreviewChanges(verts,[0,2,0],good.weights)
  assert.deepEqual(first.affected,[0,1,2])
  const next=p.proportionalPreviewChanges(verts,[0,2,0],[0,1,0,0],first.affected)
  assert.deepEqual(next.affected,[1]);assert.deepEqual(next.changes,[[0,[1,0,0]],[1,[2,2,0]],[2,[3,0,0]]])
})
test('read once before G drag; pointer delta never calls backend; radius latest-only; Enter refuses pending and submits without weights',async()=>{
  const f=fixture(),s=f.s
  assert.equal(s.start(preference),'proportional')
  assert.equal(s.move([0,1,0]),false);assert.equal(await s.confirm(),false)
  s.radius(2);s.radius(.5);assert.equal(f.reads.length,1)
  f.reply(f.reads[0]);await flush()
  assert.equal(f.reads.length,2);assert.equal(f.reads[1].request.radius,.5);assert.equal(s.get().phase,'WAITING')
  f.reply(f.reads[1],[0,1,.1,0]);await flush()
  assert.equal(s.get().phase,'READY')
  for(let i=1;i<=30;i++)assert(s.move([i/100,0,0]))
  assert.equal(f.reads.length,2);assert.equal(f.writes.length,0)
  const writing=s.confirm()
  assert.equal(await s.confirm(),false);assert.equal(f.writes.length,1)
  assert.deepEqual(f.writes[0].data,{object:'模型',revision:11,
    data:{ids:[1],delta:[.3,0,0],radius:.5,connected:true}})
  f.writes[0].resolve(true);assert(await writing);assert.equal(s.get(),null)
})
test('after Escape or captured view/selection/revision ABA old read cannot resurrect old gesture',async()=>{
  for(const change of [{viewKey:'top'},{ids:[2]},{revision:12},{epoch:6}]){
    const f=fixture(),s=f.s;s.start(preference);f.set(change);f.set(base)
    assert.equal(s.get(),null);assert.equal(f.cancels.length,1)
    s.start(preference);f.reply(f.reads[0]);await flush();assert.equal(s.get().phase,'WAITING')
    f.reply(f.reads[1]);await flush();assert.equal(s.get().phase,'READY')
    s.cancel('escape');assert.equal(await s.confirm(),false);assert.equal(f.writes.length,0)
  }
})
test('failed native preview never silently falls back to unweighted G, explicit retry and cancel allowed',async()=>{
  const f=fixture(),s=f.s;s.start(preference);f.reads[0].reject(new Error('no native weights'));await flush()
  assert.equal(s.get().phase,'ERROR');assert.equal(await s.confirm(),false);assert.equal(s.move([1,0,0]),false)
  assert(s.retry());assert.equal(f.reads.length,2);s.cancel()
  f.reply(f.reads[1]);await flush();assert.equal(s.get(),null)
})
