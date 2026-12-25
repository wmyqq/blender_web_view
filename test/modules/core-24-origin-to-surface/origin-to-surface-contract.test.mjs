import test from 'node:test'
import assert from 'node:assert/strict'
import * as c from '../../../src/modules/core-24-origin-to-surface/origin-to-surface-contract.mjs'
import {float32Bits as fbits,float32FromBits as fvalue} from '../../../src/modules/geometry-origin/geometry-origin-contract.mjs'
import {createOriginToSurfaceProof} from '../../../server/modules/core-24-origin-to-surface/origin-to-surface-proof.mjs'
import {createOriginToSurfaceWorkflow} from '../../../server/modules/core-24-origin-to-surface/origin-to-surface-workflow.mjs'
const clone=structuredClone,bits=x=>x.map(fbits),decode=x=>x.map(fvalue),f=Math.fround
const flags={use_transform_data_origin:false,use_transform_skip_children:false,use_keyframe_insert_auto:false}
const positions=[[2,0,0],[8,0,0],[2,6,0],[10,6,0],[28,6,0],[10,12,0],[20,12,8],[23,15,10]]
const edges=[[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[6,7]],faces=[[0,1,2],[3,5,4]]
const peerPositions=[[2,0,0],[6,0,0],[2,4,0],[2,0,2]],peerEdges=[[0,1],[1,2],[2,0],[0,3],[1,3],[2,3]],peerFaces=[[0,2,1],[0,1,3],[1,2,3],[2,0,3]]
const topology={edges,faces,hidden:{v:[2],e:[3],f:[1]}}
const matrix=p=>[1,0,0,p[0],0,1,0,p[1],0,0,1,p[2],0,0,0,1]
function transform(origin){
 const m=matrix(origin)
 return {matrix:m,matrixBits:bits(m),origin:[...origin],originBits:bits(origin),rotationMode:'XYZ',eulerBits:bits([0,0,0]),
  quaternionBits:bits([.5,.5,-0,.5]),axisAngleBits:bits([.75,1,0,-0]),scaleBits:bits([1,1,1])}
}
function cursor(){
 const p=[8,-3,7],m=matrix(p)
 return {mode:'XYZ',location:p,locationBits:bits(p),matrixBits:bits(m),eulerBits:bits([0,0,0]),
  quaternionBits:bits([1,0,-0,0]),axisAngleBits:bits([0,0,1,0])}
}
function plan({p=positions,centre=[13,6.5,0],t=[10,-5,2],top=topology,pivot='MEDIAN_POINT',version=[5,3,1]}={}){
 const u=t.map((x,i)=>f(x+centre[i])),q=p.map(row=>row.map((x,i)=>f(x-centre[i]))),w=p.map(row=>row.map((x,i)=>f(x+t[i])))
 const count=[p.length,top.edges.length,top.faces.length]
 return {kind:c.originToSurfaceKind,target:c.originToSurfaceTarget,object:'A',mesh:'AMesh',nativeVersion:version,
  buildHash:version[0]===5?'6dba84d904e6':null,pivot,flags:clone(flags),centerSource:'SURFACE_AREA',
  center:[...centre],centerBits:bits(centre),count,witnessCells:count.reduce((a,b)=>a+b,3*top.faces.length)+32,
  positionsBeforeBits:p.map(bits),positionsAfterBits:q.map(bits),worldBits:w.map(bits),topology:clone(top),
  transformBefore:transform(t),transformAfterExpected:transform(u),cursor:cursor(),scene:'Scene',frame:7,subframe:.25,
  archivedSelection:{active:'D',selected:['D']},protectedDigest:'a'.repeat(64),ownershipDigest:'b'.repeat(64)}
}
const command=p=>({target:p.target,object:p.object})
const request=(p,sequence=3,revision=7)=>({object:p.object,revision,sequence,selection:command(p)})
const confirm=(p,proof,sequence=3,revision=7)=>({op:c.originToSurfaceOp,object:p.object,revision,data:{...command(p),sequence,proof,confirm:true}})
const cancel=(p,proof,sequence=3,revision=7)=>({object:p.object,revision,sequence,proof})
const context=p=>({block:null,nativeVersion:clone(p.nativeVersion),buildHash:p.buildHash,pivot:p.pivot,flags:clone(p.flags),centerSource:p.centerSource,cursor:clone(p.cursor)})
function meta(p,after){
 return {block:null,actionBlock:after?'Geometry already centered; no change':null,mesh:p.mesh,count:clone(p.count),witnessCells:p.witnessCells,
  positionsBits:clone(after?p.positionsAfterBits:p.positionsBeforeBits),transform:clone(after?p.transformAfterExpected:p.transformBefore),
  protectedDigest:p.protectedDigest,ownershipDigest:p.ownershipDigest,worldBits:clone(p.worldBits)}
}
function receipt(p){
 return {native:{target:p.target,object:p.object,centerSource:p.centerSource,center:[...p.center],
  originBeforeBits:clone(p.transformBefore.originBits),originAfterBits:clone(p.transformAfterExpected.originBits),
  positionsBeforeBits:clone(p.positionsBeforeBits),positionsAfterBits:clone(p.positionsAfterBits),worldBits:clone(p.worldBits)},
  actualTransform:clone(p.transformAfterExpected),actualProtectedDigest:p.protectedDigest,actualOwnershipDigest:p.ownershipDigest,
  archivedSelectionBefore:clone(p.archivedSelection),archivedSelectionAfter:clone(p.archivedSelection)}
}
const row=(name,count)=>({name,kind:'MESH',collections:['Collection'],parent:null,hidden:false,viewportHidden:false,viewportGloballyHidden:false,
 renderHidden:false,renderVisibilityEditable:true,selectableInView:true,inspection:null,count,editable:true})
const r7=n=>n===1/256?.0039062:Number(n.toFixed(7))
function state(p,after=false,{raw=false}={}){
 const m=meta(p,after),t=m.transform
 const s={scene:p.scene,frame:p.frame,timeline:{frame:p.frame,subframe:p.subframe,fps:24},version:p.nativeVersion.join('.'),buildHash:p.buildHash,
  transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor.location]},objectSelection:clone(p.archivedSelection),originToSurfaceContext:context(p),
  objects:[row('A',clone(p.count)),row('D',[4,6,4])],sceneCamera:null,layout:[{name:'Layout',screen:'Layout',areas:[],view:null}],
  mesh:{name:p.object,count:clone(p.count),editable:true,vertices:m.positionsBits.map(x=>decode(x).map(r7)),matrix:clone(t.matrix),position:clone(t.origin),
   edges:clone(p.topology.edges),faces:clone(p.topology.faces),hidden:clone(p.topology.hidden),tri:p.topology.faces.map((x,i)=>[...x,i]),triNormals:p.topology.faces.map(()=>[[0,0,1],[0,0,1],[0,0,1]]),
   rotation:[0,0,0],scale:[1,1,1],dimensions:{raw:[4,4,2]},transformLocks:{position:[false,false,false],rotation:[false,false,false],scale:[false,false,false]},
   objectHidden:false,meshUsers:1,sharedObjectTransform:false,mirror:false,vertexGroupInfo:{groups:[{name:'Group',weight:.5}]},
   uvInfo:{maps:[{name:'UV',pins:[-0,0]}]},uvRoleInfo:{render:'UV',clone:null},materialSlotInfo:{slots:[{material:'Mat'}]},
   materialColors:{color:[.5,.5,.5]},sharpEdges:[1],seamEdges:[2],faceMaterialKeys:[0,0],
   modifiers:[],modifierInfo:[],edgeFaceCounts:[],nonManifoldEdges:[],looseGeometry:{v:[],e:[],f:[]},evaluated:null,originToSurface:m},
  context:[{name:'D',kind:'MESH',matrix:matrix([-10,3,.5]),vertices:clone(peerPositions),edges:clone(peerEdges),faces:clone(peerFaces),surfaceSource:'ORIGINAL',
   materialColors:{color:[1,0,0]},hidden:{v:[],e:[],f:[]},tri:peerFaces.map((x,i)=>[...x,i])}]}
 if(!raw){s.revision=7+Number(after);s.originToSurfaceEnabled=true}
 if(after)s.objectOriginToSurface=receipt(p)
 return s
}
const scope=p=>({account:'a',workspace:'w',entry:'archive',revision:7,object:p.object,generation:{},focusGeneration:{},
 scene:p.scene,frame:p.frame,subframe:p.subframe,selection:{active:p.object,selected:[p.object]}})
const token='f'.repeat(64)

test('separate singleton op, explicit gate, exact request schemas and no old-direction fallback',()=>{
 const p=plan(),r=request(p)
 assert.equal(c.originToSurfaceFeatureEnabled({}),false)
 assert.equal(c.originToSurfaceFeatureEnabled({MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN:'1',MODELER_ENABLE_DRAFT_ORIGIN_TO_GEOMETRY:'1'}),false)
 assert.equal(c.originToSurfaceFeatureEnabled({MODELER_ENABLE_DRAFT_ORIGIN_TO_SURFACE:'1'}),true)
 assert.equal(c.originToSurfaceFeatureEnabled({MODELER_ENABLE_DRAFT_ORIGIN_TO_SURFACE:'1',MODELER_DISABLE_ORIGIN_TO_SURFACE:'1'}),false)
 assert.ok(c.parseOriginToSurfacePreflight(r))
 assert.ok(c.parseOriginToSurfaceConfirm(confirm(p,token)))
 assert.ok(c.parseOriginToSurfaceCancel(cancel(p,token)))
 for(const d of [{...command(p),target:'GEOMETRY_ORIGIN'},{...command(p),center:[3,1,.5]},{...command(p),object:'A\0'},{...command(p),objects:['A']}])
  assert.equal(c.parseOriginToSurfaceCommand(d),null)
 assert.equal(c.parseOriginToSurfaceConfirm({...confirm(p,token),op:'geometry_to_origin'}),null)
 assert.equal(c.parseOriginToSurfaceConfirm({...confirm(p,token),data:{...confirm(p,token).data,confirm:1}}),null)
 assert.equal(c.parseOriginToSurfacePreflight({...r,revision:Number.MAX_SAFE_INTEGER}),null)
})

test('native identity surface area certificates independent of stored pivot on both runtime labels',()=>{
 for(const version of [[4,3,2],[5,3,1]])for(const pivot of ['MEDIAN_POINT','BOUNDING_BOX_CENTER']){
  const p=plan({version,pivot})
  assert.deepEqual(c.validateOriginToSurfacePlan(p,command(p)),p)
  assert.ok(c.validateOriginToSurfacePreflight({...p,revision:7,sequence:3,proof:token},request(p)))
  assert.deepEqual(c.validateOriginToSurfaceNativeReceipt(receipt(p),p),receipt(p))
  assert.ok(c.matchOriginToSurfacePlanReadback(p,state(p)))
 }
})

test('independently reject transformed basis, raw signed-zero coordinates, changed inactive pose, wrong build, center and raw local/translation',()=>{
 const p=plan()
 for(const mutate of [
  x=>{x.transformBefore.rotationMode='QUATERNION'},
  x=>{x.transformBefore.matrix[1]=.5;x.transformBefore.matrixBits[1]=fbits(.5)},
  x=>{x.transformBefore.eulerBits[2]=fbits(-0)},
  x=>{x.transformAfterExpected.quaternionBits[2]=fbits(0)},
  x=>{x.buildHash='deadbeef'},
  x=>{x.center[0]=4;x.centerBits[0]=fbits(4)},
  x=>{x.positionsBeforeBits[0][1]=fbits(-0)},
  x=>{x.positionsAfterBits[0][0]=fbits(-2)},
  x=>{x.worldBits[0][0]=fbits(13)},
  x=>{x.transformAfterExpected=transform([14,-4,2.5])},
  x=>{x.transformAfterExpected=x.transformBefore},
  x=>{x.archivedSelection.selected=['D','D']},
  x=>{x.topology.faces[0]=[0,0,1]},
  x=>{x.ownershipDigest='x'},
  x=>{x.extra=true}
 ]){const q=clone(p);mutate(q);assert.equal(c.validateOriginToSurfacePlan(q,command(p)),null)}
})

test('exact surface mathematical weight, no loose-point weighting, no arbitrary transforms and precision loss',()=>{
 const tri={edges:[[0,1],[1,2],[2,0]],faces:[[0,1,2]],hidden:{v:[],e:[],f:[]}}
 const point={edges:[],faces:[],hidden:{v:[],e:[],f:[]}}
 const trueSurface=plan()
 assert.ok(c.validateOriginToSurfacePlan(trueSurface,command(trueSurface)))
 // All correlated local/loc/world fields agree with a wrong mathematical center.
 for(const centre of [[8,4,0],[10,5,0],[15,6,0],[12,5.5,0]]){
  const p=plan({centre})
  assert.equal(c.validateOriginToSurfacePlan(p,command(p)),null)
 }
 for(const p of [
  plan({p:[[2**-100,0,0]],centre:[2**-100,0,0],t:[1000,0,0],top:point}),
  plan({p:[[0,0,0]],centre:[0,0,0],t:[10,0,0],top:point}),
  plan({p:[[2,0,0],[3,0,0],[4,0,0]],centre:[3,0,0],top:tri}),
  plan({p:[[0,0,0],[6,0,6],[0,6,0]],centre:[2,2,2],top:tri}),
  plan({p:[[-2,-2,0],[4,-2,0],[-2,4,0]],centre:[0,0,0],top:tri}),
  plan({p:[[0,0,0],[1,0,0],[0,1,0]],centre:[f(1/3),f(1/3),0],top:tri}),
  plan({p:[[2,0,0],[8,0,0],[2,6,0],[2**-100,0,0]],centre:[4,2,0],top:tri}),
  plan({p:[[2**-100,0,0],[2**-100,6,0],[2**-100,0,6]],centre:[2**-100,2,2],t:[1000,0,0],top:tri}),
  plan({top:{edges,faces:[[0,1,2,3]],hidden:{v:[],e:[],f:[]}}}),
  plan({top:{edges,faces:Array.from({length:4097},()=>[0,1,2]),hidden:{v:[],e:[],f:[]}},centre:[4,2,0]})
 ])assert.equal(c.validateOriginToSurfacePlan(p,command(p)),null)
 const exact=plan({p:[[1/256,0,0],[1/256,6,0],[1/256,0,6]],centre:[1/256,2,2],t:[2,0,0],top:tri})
 assert.ok(c.validateOriginToSurfacePlan(exact,command(exact)))
 const display=state(exact)
 assert.ok(c.captureOriginToSurfacePublicBefore(display,exact))
 display.mesh.vertices[0][0]=.0039063 // Python round ties to even, not JS toFixed.
 assert.equal(c.captureOriginToSurfacePublicBefore(display,exact),null)
})

test('native leaf receipt exact v2 schema; no correlated plan echo, stale context, raw payload, or digest',()=>{
 const p=plan()
 for(const mutate of [
  x=>{x.native.positionsBeforeBits[0][0]=fbits(3)},x=>{x.native.positionsAfterBits[0][0]=fbits(-2)},
  x=>{x.native.originAfterBits[0]=fbits(14)},x=>{x.native.worldBits[0][0]=fbits(13)},
  x=>{x.native.centerSource='BOUNDS'},x=>{x.native.center=[4,1,.5]},x=>{x.actualTransform=transform([14,-4,2.5])},
  x=>{x.actualProtectedDigest='e'.repeat(64)},x=>{x.actualOwnershipDigest='e'.repeat(64)},
  x=>{x.archivedSelectionAfter={active:'A',selected:['A']}},x=>{x.native={...p}}
 ]){const q=receipt(p);mutate(q);assert.equal(c.validateOriginToSurfaceNativeReceipt(q,p),null)}
})

test('public immutable before and actual post-readback bind native positions, pose, original mesh, all displayed peers',()=>{
 const p=plan(),pre=state(p),post=state(p,true),b=c.captureOriginToSurfacePublicBefore(pre,p)
 assert.ok(b);assert.ok(Object.isFrozen(b.display.peers[0].vertices[0]))
 assert.equal(c.validateOriginToSurfaceCommit(post,p,7,b),true)
 assert.equal(c.validateOriginToSurfaceCommit(post,p,7,clone(b)),false)
 assert.equal(c.validateOriginToSurfaceCommit(post,p,7),false)
 pre.context[0].vertices[0][0]=99 // no alias to captured authority
 assert.equal(c.validateOriginToSurfaceCommit(post,p,7,b),true)
 for(const mutate of [
  s=>{s.revision=9},s=>{s.originToSurfaceEnabled=false},s=>{s.scene='Other'},s=>{s.timeline.subframe=0},
  s=>{s.mesh.vertices[0][0]=-2},s=>{s.mesh.position[0]=14;s.mesh.matrix[3]=14},
  s=>{s.mesh.matrix[1]=.5},s=>{s.mesh.originToSurface.ownershipDigest='e'.repeat(64)},s=>{s.mesh.originToSurface.worldBits[0][0]=fbits(13)},
  s=>{s.mesh.edges[0]=[1,0]},s=>{s.mesh.faces[0]=[0,2,1]},s=>{s.mesh.hidden.v=[]},
  s=>{s.mesh.tri.reverse()},s=>{s.mesh.triNormals=[[[0,0,1]]]},s=>{s.mesh.dimensions.raw[0]=5},
  s=>{s.mesh.uvInfo.maps[0].pins[0]=0},s=>{s.mesh.vertexGroupInfo.groups[0].weight=.75},
  s=>{s.mesh.materialSlotInfo.slots[0].material='Other'},s=>{s.mesh.materialColors.color[0]=1},
  s=>{s.mesh.sharpEdges=[]},s=>{s.mesh.seamEdges=[]},s=>{s.mesh.evaluated={vertices:clone(s.mesh.vertices),faces:clone(s.mesh.faces)}},
  s=>{s.objects[1].renderHidden=true},s=>{s.objects.reverse()},s=>{s.context[0].vertices[0][0]=99},
  s=>{s.context[0].matrix[3]=1},s=>{s.context[0].materialColors.color[0]=0},s=>{s.context=[]},
  s=>{s.objectSelection={active:'A',selected:['A']}},s=>{s.objectGeometryOrigin={}},s=>{s.objectOriginToGeometry={}},s=>{s.mesh.originToSurface.actionBlock=null},s=>{s.mesh.originToSurface.actionBlock='   '},
 ]){const q=state(p,true);mutate(q);assert.equal(c.validateOriginToSurfaceCommit(q,p,7,b),false)}
})

test('before cannot bind unrelated or forged native readback; correlated display+raw tamper after still fails',()=>{
 const p=plan()
 for(const mutate of [
  s=>{s.mesh.originToSurface.actionBlock='No change'},s=>{s.mesh.originToSurface.protectedDigest='f'.repeat(64)},
  s=>{s.mesh.originToSurface.positionsBits[0][0]=fbits(3);s.mesh.vertices[0][0]=3},
  s=>{s.mesh.originToSurface.transform=transform([11,-5,2]);s.mesh.matrix=matrix([11,-5,2]);s.mesh.position=[11,-5,2]},
  s=>{s.objects[0].selectableInView=false},s=>{s.mesh.meshUsers=2},s=>{s.mesh.sharedObjectTransform=true},s=>{s.mesh.evaluated={}},
  s=>{s.context[0].matrix=Array(16).fill(0)},s=>{s.context[0].surfaceSource='EVALUATED'},
  s=>{s.context[0].vertices=[]},s=>{s.context[0].tri[0]=[0,1,3,0]},s=>{s.mesh.triNormals=[]},s=>{s.originToSurfaceContext.buildHash='deadbeef'}
 ]){const q=state(p);mutate(q);assert.equal(c.captureOriginToSurfacePublicBefore(q,p),null)}
 const before=c.captureOriginToSurfacePublicBefore(state(p),p)
 const q=state(p,true)
 // Both public local and location change together to keep world plausible,
 // and all correlated native-looking post fields echo the forged values.
 q.mesh.vertices=q.mesh.vertices.map(x=>[x[0]-1,...x.slice(1)])
 q.mesh.position[0]++;q.mesh.matrix[3]++
 const fake=transform(q.mesh.position)
 q.mesh.originToSurface.transform=fake;q.objectOriginToSurface.actualTransform=fake
 const fakeBits=q.mesh.vertices.map(bits)
 q.mesh.originToSurface.positionsBits=fakeBits;q.objectOriginToSurface.native.positionsAfterBits=fakeBits
 q.objectOriginToSurface.native.originAfterBits=fake.originBits
 assert.equal(c.validateOriginToSurfaceCommit(q,p,7,before),false)
})

test('raw worker commit also requires its own locally captured before; no public/raw authority conversion',()=>{
 const p=plan(),pre=state(p,false,{raw:true}),post=state(p,true,{raw:true})
 const b=c.captureOriginToSurfacePublicBefore(pre,p,{rawWorker:true})
 assert.ok(b);assert.equal(c.validateOriginToSurfaceCommit(post,p,undefined,b),true)
 assert.equal(c.validateOriginToSurfaceCommit(post,p,undefined),false)
 assert.equal(c.captureOriginToSurfacePublicBefore(pre,p),null)
 assert.equal(c.validateOriginToSurfaceCommit(state(p,true),p,7,b),false)
 assert.equal(c.captureOriginToSurfacePublicBefore(state(p),p,{rawWorker:true}),null)
})

test('proof default-off, local before only, exact one use, frozen plan and cancellation tokens',()=>{
 const p=plan(),b=c.captureOriginToSurfacePublicBefore(state(p),p),ctx=scope(p),r=request(p)
 assert.equal(createOriginToSurfaceProof().issue(ctx,r,p,b),null)
 const store=createOriginToSurfaceProof({enabled:true})
 assert.equal(store.issue(ctx,r,p,clone(b)),null)
 let reply=store.issue(ctx,r,p,b);assert.ok(reply)
 assert.ok(c.validateOriginToSurfacePreflight(reply,r))
 reply.positionsBeforeBits[0][0]='00000000'
 const consumed=store.consume(ctx,confirm(p,reply.proof));assert.deepEqual(consumed.expected,p);assert.equal(consumed.publicBefore,b)
 assert.equal(store.consume(ctx,confirm(p,reply.proof)),null)
 const old=store.issue(ctx,r,p,b),next=store.issue(ctx,request(p,4),p,b)
 assert.equal(store.cancel(ctx,cancel(p,old.proof)),false)
 assert.equal(store.consume(ctx,confirm(p,next.proof,4)).publicBefore,b)
 reply=store.issue(ctx,r,p,b)
 assert.equal(store.cancel(ctx,cancel(p,reply.proof)),true)
 assert.equal(store.consume(ctx,confirm(p,reply.proof)),null)
 reply=store.issue(ctx,r,p,b)
 assert.equal(store.consume(ctx,confirm(p,'0'.repeat(64))),null)
 assert.equal(store.consume(ctx,confirm(p,reply.proof)),null)
})

test('proof rejects every scope drift, passive same scope preserves and ABA/null observes retire',()=>{
 const p=plan(),b=c.captureOriginToSurfacePublicBefore(state(p),p),ctx=scope(p)
 for(const change of [
  {account:'b'},{workspace:'v'},{entry:'other'},{revision:8},{object:'D'},{generation:{}},{focusGeneration:{}},
  {scene:'Else'},{frame:8},{subframe:0},{selection:{active:'A',selected:['A','D']}},{selection:{active:'D',selected:['A']}}
 ]){
  const store=createOriginToSurfaceProof({enabled:true}),r=store.issue(ctx,request(p),p,b)
  assert.ok(r);assert.equal(store.consume({...ctx,...change},confirm(p,r.proof)),null)
  assert.equal(store.consume(ctx,confirm(p,r.proof)),null)
 }
 const store=createOriginToSurfaceProof({enabled:true});let r=store.issue(ctx,request(p),p,b)
 store.observeContext({...ctx,selection:{active:'A',selected:['A']}})
 assert.ok(store.consume(ctx,confirm(p,r.proof)))
 r=store.issue(ctx,request(p),p,b);store.observeObject('D');store.observeObject('A')
 assert.equal(store.consume(ctx,confirm(p,r.proof)),null)
 r=store.issue(ctx,request(p),p,b);store.observeContext(null)
 assert.equal(store.consume(ctx,confirm(p,r.proof)),null)
 assert.equal(store.issue({...ctx,frame:8},request(p),p,b),null)
})

test('native ordered triangle rows reject correlated reversal, cyclic rotation and face group reorder',()=>{
 const p=plan(),good=c.captureOriginToSurfacePublicBefore(state(p),p)
 assert.ok(good)
 for(const choose of [s=>s.mesh.tri,s=>s.context[0].tri]){
  for(const mutate of [
   rows=>{const [a,b,d,i]=rows[0];rows[0]=[a,d,b,i]}, // reverse winding
   rows=>{const [a,b,d,i]=rows[0];rows[0]=[b,d,a,i]}, // cyclic, same winding but not native corner order
   rows=>{[rows[0],rows[1]]=[rows[1],rows[0]]} // face-group offsets changed
  ]){
   const pre=state(p),post=state(p,true)
   mutate(choose(pre));mutate(choose(post))
   // Before and after agree with one another, but not the raw native face order.
   assert.deepEqual(choose(pre),choose(post))
   const bad=c.captureOriginToSurfacePublicBefore(pre,p)
   assert.equal(bad,null)
   assert.equal(c.validateOriginToSurfaceCommit(post,p,7,bad),false)
   assert.equal(c.validateOriginToSurfaceCommit(post,p,7,good),false)
  }
 }
 // Preserve actual unchanged original n-gon peer tessellation (not a
 // claim that JS can recreate native quad/polyfill choices). No scope shrink.
 const pre=state(p),post=state(p,true)
 for(const s of [pre,post]){
  s.objects[1].count=[4,4,1]
  Object.assign(s.context[0],{vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],
   edges:[[0,1],[1,2],[2,3],[3,0]],faces:[[0,1,2,3]],tri:[[0,1,2,0],[0,2,3,0]]})
 }
 const peerBefore=c.captureOriginToSurfacePublicBefore(pre,p)
 assert.ok(peerBefore);assert.equal(c.validateOriginToSurfaceCommit(post,p,7,peerBefore),true)
 post.context[0].tri=[[0,1,3,0],[1,2,3,0]]
 assert.equal(c.validateOriginToSurfaceCommit(post,p,7,peerBefore),false)
})

test('native worker always publishes layout array and sceneCamera; correlated omissions and wrong shapes refuse',()=>{
 const p=plan(),good=c.captureOriginToSurfacePublicBefore(state(p),p)
 assert.ok(good)
 for(const mutate of [
  s=>{delete s.layout},s=>{delete s.sceneCamera},s=>{delete s.layout;delete s.sceneCamera},
  s=>{s.layout={workspace:'Layout'}},s=>{s.layout=null},s=>{s.sceneCamera=[]},s=>{s.sceneCamera='Camera'},
  s=>{delete s.scene},s=>{delete s.version},s=>{delete s.timeline.frame},s=>{delete s.objects},s=>{delete s.context},
  s=>{Object.setPrototypeOf(s,{scene:s.scene});delete s.scene},s=>{delete s.mesh.originToSurface}
 ]){
  const pre=state(p),post=state(p,true);mutate(pre);mutate(post)
  const bad=c.captureOriginToSurfacePublicBefore(pre,p)
  assert.equal(bad,null)
  assert.equal(c.validateOriginToSurfaceCommit(post,p,7,bad),false)
  assert.equal(c.validateOriginToSurfaceCommit(post,p,7,good),false)
  const rawPre=state(p,false,{raw:true}),rawPost=state(p,true,{raw:true});mutate(rawPre);mutate(rawPost)
  const rawBad=c.captureOriginToSurfacePublicBefore(rawPre,p,{rawWorker:true})
  assert.equal(rawBad,null)
  assert.equal(c.validateOriginToSurfaceCommit(rawPost,p,undefined,rawBad),false)
 }
 const before=state(p),after=state(p,true)
 const camera={name:'Camera',type:'PERSP',lens:50,shift:[0,0],clip:[.1,100],orthoScale:null}
 before.sceneCamera=clone(camera);after.sceneCamera=clone(camera)
 const b=c.captureOriginToSurfacePublicBefore(before,p)
 assert.ok(b);assert.equal(c.validateOriginToSurfaceCommit(after,p,7,b),true)
})


test('Surface route cannot be redirected by old pivot centerMode or volume aliases',()=>{
 const p=plan()
 for(const d of [{target:'ORIGIN_GEOMETRY',object:'A'},{target:'ORIGIN_CENTER_OF_MASS_VOLUME',object:'A'},
  {...command(p),centerSource:'SURFACE_AREA'},{...command(p),centerMode:'MEDIAN'}])assert.equal(c.parseOriginToSurfaceCommand(d),null)
 for(const v of [{...p,centerMode:'MEDIAN'},{...p,centerSource:'MEDIAN'},{...p,pivot:'UNKNOWN'},{...p,flags:{...p.flags,use_keyframe_insert_auto:true}}])
  assert.equal(c.validateOriginToSurfacePlan(v,command(p)),null)
 const wrong=state(p);wrong.originToSurfaceContext.centerSource='MEDIAN'
 assert.equal(c.captureOriginToSurfacePublicBefore(wrong,p),null)
})

test('workflow requires separately captured raw and shaped public before plus both actual post-save results',()=>{
 const p=plan(),ctx=scope(p),wf=createOriginToSurfaceWorkflow({enabled:true}),raw=state(p,false,{raw:true}),pub=state(p)
 assert.equal(createOriginToSurfaceWorkflow().issue(ctx,request(p),p,raw,pub),null)
 assert.equal(wf.issue(ctx,request(p),p,pub,pub),null)
 assert.equal(wf.issue(ctx,request(p),p,raw,raw),null)
 let bad=clone(raw);delete bad.layout
 assert.equal(wf.issue(ctx,request(p),p,bad,pub),null)
 let issued=wf.issue(ctx,request(p),p,raw,pub);assert.ok(issued)
 let got=wf.consume(ctx,confirm(p,issued.proof));assert.ok(got)
 assert.equal(wf.consume(ctx,confirm(p,issued.proof)),null)
 const actualRaw=state(p,true,{raw:true}),actualPub=state(p,true)
 assert.equal(wf.verify(actualRaw,actualPub,got,7),true)
 assert.equal(wf.verify(actualPub,actualPub,got,7),false)
 assert.equal(wf.verify(actualRaw,actualRaw,got,7),false)
 assert.equal(wf.verify(actualRaw,actualPub,clone(got),7),false)
 assert.equal(wf.verify(actualRaw,actualPub,{...got},7),false)
 assert.ok(Object.isFrozen(got.worker.expected.positionsBeforeBits[0]))
 assert.throws(()=>{got.worker.command.target='ORIGIN_GEOMETRY'},TypeError)
 bad=clone(actualRaw);bad.mesh.originToSurface.positionsBits[0][0]=fbits(999)
 assert.equal(wf.verify(bad,actualPub,got,7),false)
 bad=clone(actualPub);bad.objectOriginToSurface.actualOwnershipDigest='f'.repeat(64)
 assert.equal(wf.verify(actualRaw,bad,got,7),false)
 const old=wf.issue(ctx,request(p),p,raw,pub)
 const next=wf.issue(ctx,request(p,4),p,raw,pub)
 assert.equal(wf.cancel(ctx,cancel(p,old.proof)),false);assert.ok(wf.consume(ctx,confirm(p,next.proof,4)))
})


test('workflow rejects all correlated public-only drift relative to genuine raw before and after',()=>{
 const p=plan(),ctx=scope(p),raw=state(p,false,{raw:true}),actualRaw=state(p,true,{raw:true})
 for(const mutate of [
  s=>{s.context[0].vertices[0][0]=99},
  s=>{s.mesh.materialSlotInfo.slots[0].material='NotInRaw'},
  s=>{s.sceneCamera={name:'FakeCamera',type:'PERSP',lens:50}},
  s=>{s.layout=[{name:'FakeLayout',screen:'Fake',areas:[],view:null}]},
  s=>{s.mesh.triNormals[0][0]=[0,1,0]}
 ]){
  const pub=state(p),post=state(p,true);mutate(pub);mutate(post)
  // Both individually agree with the plan and each other. They are still
  // forbidden as a public-only authority distinct from raw server state.
  const local=c.captureOriginToSurfacePublicBefore(pub,p)
  assert.ok(local);assert.equal(c.validateOriginToSurfaceCommit(post,p,7,local),true)
  const wf=createOriginToSurfaceWorkflow({enabled:true})
  assert.equal(wf.issue(ctx,request(p),p,raw,pub),null)
  const valid=wf.issue(ctx,request(p),p,raw,state(p))
  assert.ok(valid)
  const got=wf.consume(ctx,confirm(p,valid.proof));assert.ok(got)
  assert.equal(wf.verify(actualRaw,post,got,7),false)
 }
})

test('real shape journal/capability overlay accepted, local stable signed-zero drift rejected',()=>{
 const p=plan(),ctx=scope(p),raw=state(p,false,{raw:true}),actualRaw=state(p,true,{raw:true})
 raw.mesh.extraNativeReadOnly={a:[1,-0],b:'native'};actualRaw.mesh.extraNativeReadOnly={a:[2,-0],b:'native'}
 const decorate=(s,rev)=>({...s,collapseWireEnabled:true,deleteEdgeLoopEnabled:false,subdivideWireEnabled:true,
  extrudeVertexEnabled:true,objectDeleteEnabled:true,materialPreserveEnabled:true,objectShadeEnabled:true,objectKeepOffsetEnabled:true,
  objectIndividualSnapEnabled:true,objectActiveSnapEnabled:true,geometryOriginEnabled:true,objectAutoSmoothEnabled:true,
  objectAutoSmoothAngleEnabled:true,originToGeometryEnabled:true,originToSurfaceEnabled:true,revision:rev,undo:true,redo:false,
  cursor:2,history:['native'],lastAdd:null})
 const pub=decorate(raw,7),post=decorate(actualRaw,8)
 const wf=createOriginToSurfaceWorkflow({enabled:true})
 const issued=wf.issue(ctx,request(p),p,raw,pub);assert.ok(issued)
 const got=wf.consume(ctx,confirm(p,issued.proof));assert.ok(got)
 assert.equal(wf.verify(actualRaw,post,got,7),true)
 for(const mut of [
  s=>{s.mesh.uvInfo.maps[0].pins[0]=0}
 ]){
  const bad=clone(pub);mut(bad)
  assert.equal(wf.issue(ctx,request(p),p,raw,bad),null)
  const badPost=clone(post);mut(badPost)
  assert.equal(wf.verify(actualRaw,badPost,got,7),false)
 }
})
