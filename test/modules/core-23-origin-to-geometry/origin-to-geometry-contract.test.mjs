import test from 'node:test'
import assert from 'node:assert/strict'
import * as c from '../../../src/modules/core-23-origin-to-geometry/origin-to-geometry-contract.mjs'
import {float32Bits as fbits,float32FromBits as fvalue} from '../../../src/modules/geometry-origin/geometry-origin-contract.mjs'
import {createOriginToGeometryProof} from '../../../server/modules/core-23-origin-to-geometry/origin-to-geometry-proof.mjs'
const clone=structuredClone,bits=x=>x.map(fbits),decode=x=>x.map(fvalue),f=Math.fround
const flags={use_transform_data_origin:false,use_transform_skip_children:false,use_keyframe_insert_auto:false}
const positions=[[2,0,0],[6,0,0],[2,4,0],[2,0,2]],edges=[[0,1],[1,2],[2,0],[0,3],[1,3],[2,3]],faces=[[0,2,1],[0,1,3],[1,2,3],[2,0,3]]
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
function plan({p=positions,centre=[3,1,.5],t=[10,-5,2],top=topology,pivot='MEDIAN_POINT',version=[5,3,1]}={}){
 const u=t.map((x,i)=>f(x+centre[i])),q=p.map(row=>row.map((x,i)=>f(x-centre[i]))),w=p.map(row=>row.map((x,i)=>f(x+t[i])))
 const count=[p.length,top.edges.length,top.faces.length]
 return {kind:c.originToGeometryKind,target:c.originToGeometryTarget,object:'A',mesh:'AMesh',nativeVersion:version,
  buildHash:version[0]===5?'6dba84d904e6':null,pivot,flags:clone(flags),centerMode:pivot==='BOUNDING_BOX_CENTER'?'BOUNDS':'MEDIAN',
  center:[...centre],centerBits:bits(centre),count,witnessCells:count.reduce((a,b)=>a+b,3*top.faces.length)+32,
  positionsBeforeBits:p.map(bits),positionsAfterBits:q.map(bits),worldBits:w.map(bits),topology:clone(top),
  transformBefore:transform(t),transformAfterExpected:transform(u),cursor:cursor(),scene:'Scene',frame:7,subframe:.25,
  archivedSelection:{active:'D',selected:['D']},protectedDigest:'a'.repeat(64),ownershipDigest:'b'.repeat(64)}
}
const command=p=>({target:p.target,object:p.object})
const request=(p,sequence=3,revision=7)=>({object:p.object,revision,sequence,selection:command(p)})
const confirm=(p,proof,sequence=3,revision=7)=>({op:c.originToGeometryOp,object:p.object,revision,data:{...command(p),sequence,proof,confirm:true}})
const cancel=(p,proof,sequence=3,revision=7)=>({object:p.object,revision,sequence,proof})
const context=p=>({block:null,nativeVersion:clone(p.nativeVersion),buildHash:p.buildHash,pivot:p.pivot,flags:clone(p.flags),centerMode:p.centerMode,cursor:clone(p.cursor)})
function meta(p,after){
 return {block:null,actionBlock:after?'Geometry already centered; no change':null,mesh:p.mesh,count:clone(p.count),witnessCells:p.witnessCells,
  positionsBits:clone(after?p.positionsAfterBits:p.positionsBeforeBits),transform:clone(after?p.transformAfterExpected:p.transformBefore),
  protectedDigest:p.protectedDigest,ownershipDigest:p.ownershipDigest,worldBits:clone(p.worldBits)}
}
function receipt(p){
 return {native:{target:p.target,object:p.object,centerMode:p.centerMode,center:[...p.center],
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
  transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor.location]},objectSelection:clone(p.archivedSelection),originToGeometryContext:context(p),
  objects:[row('A',clone(p.count)),row('D',[4,6,4])],sceneCamera:null,layout:[{name:'Layout',screen:'Layout',areas:[],view:null}],
  mesh:{name:p.object,count:clone(p.count),editable:true,vertices:m.positionsBits.map(x=>decode(x).map(r7)),matrix:clone(t.matrix),position:clone(t.origin),
   edges:clone(p.topology.edges),faces:clone(p.topology.faces),hidden:clone(p.topology.hidden),tri:p.topology.faces.map((x,i)=>[...x,i]),triNormals:p.topology.faces.map(()=>[[0,0,1],[0,0,1],[0,0,1]]),
   rotation:[0,0,0],scale:[1,1,1],dimensions:{raw:[4,4,2]},transformLocks:{position:[false,false,false],rotation:[false,false,false],scale:[false,false,false]},
   objectHidden:false,meshUsers:1,sharedObjectTransform:false,mirror:false,vertexGroupInfo:{groups:[{name:'Group',weight:.5}]},
   uvInfo:{maps:[{name:'UV',pins:[-0,0]}]},uvRoleInfo:{render:'UV',clone:null},materialSlotInfo:{slots:[{material:'Mat'}]},
   materialColors:{color:[.5,.5,.5]},sharpEdges:[1],seamEdges:[2],faceMaterialKeys:[0,0,0,0],
   modifiers:[],modifierInfo:[],edgeFaceCounts:[],nonManifoldEdges:[],looseGeometry:{v:[],e:[],f:[]},evaluated:null,originToGeometry:m},
  context:[{name:'D',kind:'MESH',matrix:matrix([-10,3,.5]),vertices:clone(positions),edges:clone(edges),faces:clone(faces),surfaceSource:'ORIGINAL',
   materialColors:{color:[1,0,0]},hidden:{v:[],e:[],f:[]},tri:faces.map((x,i)=>[...x,i])}]}
 if(!raw){s.revision=7+Number(after);s.originToGeometryEnabled=true}
 if(after)s.objectOriginToGeometry=receipt(p)
 return s
}
const scope=p=>({account:'a',workspace:'w',entry:'archive',revision:7,object:p.object,generation:{},focusGeneration:{},
 scene:p.scene,frame:p.frame,subframe:p.subframe,selection:{active:p.object,selected:[p.object]}})
const token='f'.repeat(64)

test('separate singleton op, explicit gate, exact request schemas and no old-direction fallback',()=>{
 const p=plan(),r=request(p)
 assert.equal(c.originToGeometryFeatureEnabled({}),false)
 assert.equal(c.originToGeometryFeatureEnabled({MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN:'1'}),false)
 assert.equal(c.originToGeometryFeatureEnabled({MODELER_ENABLE_DRAFT_ORIGIN_TO_GEOMETRY:'1'}),true)
 assert.equal(c.originToGeometryFeatureEnabled({MODELER_ENABLE_DRAFT_ORIGIN_TO_GEOMETRY:'1',MODELER_DISABLE_ORIGIN_TO_GEOMETRY:'1'}),false)
 assert.ok(c.parseOriginToGeometryPreflight(r))
 assert.ok(c.parseOriginToGeometryConfirm(confirm(p,token)))
 assert.ok(c.parseOriginToGeometryCancel(cancel(p,token)))
 for(const d of [{...command(p),target:'GEOMETRY_ORIGIN'},{...command(p),center:[3,1,.5]},{...command(p),object:'A\0'},{...command(p),objects:['A']}])
  assert.equal(c.parseOriginToGeometryCommand(d),null)
 assert.equal(c.parseOriginToGeometryConfirm({...confirm(p,token),op:'geometry_to_origin'}),null)
 assert.equal(c.parseOriginToGeometryConfirm({...confirm(p,token),data:{...confirm(p,token).data,confirm:1}}),null)
 assert.equal(c.parseOriginToGeometryPreflight({...r,revision:Number.MAX_SAFE_INTEGER}),null)
})

test('native identity median/bounds certificates on both scoped runtime build labels',()=>{
 for(const version of [[4,3,2],[5,3,1]])for(const pivot of ['MEDIAN_POINT','BOUNDING_BOX_CENTER']){
  const p=plan({version,pivot,centre:pivot==='MEDIAN_POINT'?[3,1,.5]:[4,2,1]})
  assert.deepEqual(c.validateOriginToGeometryPlan(p,command(p)),p)
  assert.ok(c.validateOriginToGeometryPreflight({...p,revision:7,sequence:3,proof:token},request(p)))
  assert.deepEqual(c.validateOriginToGeometryNativeReceipt(receipt(p),p),receipt(p))
  assert.ok(c.matchOriginToGeometryPlanReadback(p,state(p)))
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
 ]){const q=clone(p);mutate(q);assert.equal(c.validateOriginToGeometryPlan(q,command(p)),null)}
})

test('true exact dyadic math refuses loss hidden in doubles and nonexact local compensation, no-op, degenerate or ngon',()=>{
 const point={edges:[],faces:[],hidden:{v:[],e:[],f:[]}}
 // 2^-100 cannot affect JS double 1000, yet native origin no-op and
 // independently exact rationals differ. No tolerance-based admission.
 for(const p of [
  plan({p:[[2**-100,0,0]],centre:[2**-100,0,0],t:[1000,0,0],top:point}),
  plan({p:[[f(.1),0,0],[f(1.9),0,0]],centre:[1,0,0],t:[10,0,0],top:point}),
  plan({p:[[0,0,0]],centre:[0,0,0],t:[10,0,0],top:point}),
  plan({p:[[2,0,0],[3,0,0],[4,0,0]],centre:[3,0,0],top:{edges:[],faces:[[0,1,2]],hidden:point.hidden}}),
  plan({top:{edges,faces:[[0,1,2,3]],hidden:{v:[],e:[],f:[]}}})
 ])assert.equal(c.validateOriginToGeometryPlan(p,command(p)),null)
 const exact=plan({p:[[1/256,0,0]],centre:[1/256,0,0],t:[2,0,0],top:point})
 assert.ok(c.validateOriginToGeometryPlan(exact,command(exact)))
 const display=state(exact)
 assert.ok(c.captureOriginToGeometryPublicBefore(display,exact))
 display.mesh.vertices[0][0]=.0039063 // Python round ties to even, not JS toFixed.
 assert.equal(c.captureOriginToGeometryPublicBefore(display,exact),null)
})

test('native leaf receipt exact v2 schema; no correlated plan echo, stale context, raw payload, or digest',()=>{
 const p=plan()
 for(const mutate of [
  x=>{x.native.positionsBeforeBits[0][0]=fbits(3)},x=>{x.native.positionsAfterBits[0][0]=fbits(-2)},
  x=>{x.native.originAfterBits[0]=fbits(14)},x=>{x.native.worldBits[0][0]=fbits(13)},
  x=>{x.native.centerMode='BOUNDS'},x=>{x.native.center=[4,1,.5]},x=>{x.actualTransform=transform([14,-4,2.5])},
  x=>{x.actualProtectedDigest='e'.repeat(64)},x=>{x.actualOwnershipDigest='e'.repeat(64)},
  x=>{x.archivedSelectionAfter={active:'A',selected:['A']}},x=>{x.native={...p}}
 ]){const q=receipt(p);mutate(q);assert.equal(c.validateOriginToGeometryNativeReceipt(q,p),null)}
})

test('public immutable before and actual post-readback bind native positions, pose, original mesh, all displayed peers',()=>{
 const p=plan(),pre=state(p),post=state(p,true),b=c.captureOriginToGeometryPublicBefore(pre,p)
 assert.ok(b);assert.ok(Object.isFrozen(b.display.peers[0].vertices[0]))
 assert.equal(c.validateOriginToGeometryCommit(post,p,7,b),true)
 assert.equal(c.validateOriginToGeometryCommit(post,p,7,clone(b)),false)
 assert.equal(c.validateOriginToGeometryCommit(post,p,7),false)
 pre.context[0].vertices[0][0]=99 // no alias to captured authority
 assert.equal(c.validateOriginToGeometryCommit(post,p,7,b),true)
 for(const mutate of [
  s=>{s.revision=9},s=>{s.originToGeometryEnabled=false},s=>{s.scene='Other'},s=>{s.timeline.subframe=0},
  s=>{s.mesh.vertices[0][0]=-2},s=>{s.mesh.position[0]=14;s.mesh.matrix[3]=14},
  s=>{s.mesh.matrix[1]=.5},s=>{s.mesh.originToGeometry.ownershipDigest='e'.repeat(64)},s=>{s.mesh.originToGeometry.worldBits[0][0]=fbits(13)},
  s=>{s.mesh.edges[0]=[1,0]},s=>{s.mesh.faces[0]=[0,1,2]},s=>{s.mesh.hidden.v=[]},
  s=>{s.mesh.tri.reverse()},s=>{s.mesh.triNormals=[[[0,0,1]]]},s=>{s.mesh.dimensions.raw[0]=5},
  s=>{s.mesh.uvInfo.maps[0].pins[0]=0},s=>{s.mesh.vertexGroupInfo.groups[0].weight=.75},
  s=>{s.mesh.materialSlotInfo.slots[0].material='Other'},s=>{s.mesh.materialColors.color[0]=1},
  s=>{s.mesh.sharpEdges=[]},s=>{s.mesh.seamEdges=[]},s=>{s.mesh.evaluated={vertices:clone(s.mesh.vertices),faces:clone(s.mesh.faces)}},
  s=>{s.objects[1].renderHidden=true},s=>{s.objects.reverse()},s=>{s.context[0].vertices[0][0]=99},
  s=>{s.context[0].matrix[3]=1},s=>{s.context[0].materialColors.color[0]=0},s=>{s.context=[]},
  s=>{s.objectSelection={active:'A',selected:['A']}},s=>{s.objectGeometryOrigin={}},
 ]){const q=state(p,true);mutate(q);assert.equal(c.validateOriginToGeometryCommit(q,p,7,b),false)}
})

test('before cannot bind unrelated or forged native readback; correlated display+raw tamper after still fails',()=>{
 const p=plan()
 for(const mutate of [
  s=>{s.mesh.originToGeometry.actionBlock='No change'},s=>{s.mesh.originToGeometry.protectedDigest='f'.repeat(64)},
  s=>{s.mesh.originToGeometry.positionsBits[0][0]=fbits(3);s.mesh.vertices[0][0]=3},
  s=>{s.mesh.originToGeometry.transform=transform([11,-5,2]);s.mesh.matrix=matrix([11,-5,2]);s.mesh.position=[11,-5,2]},
  s=>{s.objects[0].selectableInView=false},s=>{s.mesh.meshUsers=2},s=>{s.mesh.evaluated={}},
  s=>{s.context[0].matrix=Array(16).fill(0)},s=>{s.context[0].surfaceSource='EVALUATED'},
  s=>{s.context[0].vertices=[]},s=>{s.context[0].tri[0]=[0,1,3,0]},s=>{s.mesh.triNormals=[]},s=>{s.originToGeometryContext.buildHash='deadbeef'}
 ]){const q=state(p);mutate(q);assert.equal(c.captureOriginToGeometryPublicBefore(q,p),null)}
 const before=c.captureOriginToGeometryPublicBefore(state(p),p)
 const q=state(p,true)
 // Both public local and location change together to keep world plausible,
 // and all correlated native-looking post fields echo the forged values.
 q.mesh.vertices=q.mesh.vertices.map(x=>[x[0]-1,...x.slice(1)])
 q.mesh.position[0]++;q.mesh.matrix[3]++
 const fake=transform(q.mesh.position)
 q.mesh.originToGeometry.transform=fake;q.objectOriginToGeometry.actualTransform=fake
 const fakeBits=q.mesh.vertices.map(bits)
 q.mesh.originToGeometry.positionsBits=fakeBits;q.objectOriginToGeometry.native.positionsAfterBits=fakeBits
 q.objectOriginToGeometry.native.originAfterBits=fake.originBits
 assert.equal(c.validateOriginToGeometryCommit(q,p,7,before),false)
})

test('raw worker commit also requires its own locally captured before; no public/raw authority conversion',()=>{
 const p=plan(),pre=state(p,false,{raw:true}),post=state(p,true,{raw:true})
 const b=c.captureOriginToGeometryPublicBefore(pre,p,{rawWorker:true})
 assert.ok(b);assert.equal(c.validateOriginToGeometryCommit(post,p,undefined,b),true)
 assert.equal(c.validateOriginToGeometryCommit(post,p,undefined),false)
 assert.equal(c.captureOriginToGeometryPublicBefore(pre,p),null)
 assert.equal(c.validateOriginToGeometryCommit(state(p,true),p,7,b),false)
 assert.equal(c.captureOriginToGeometryPublicBefore(state(p),p,{rawWorker:true}),null)
})

test('proof default-off, local before only, exact one use, frozen plan and cancellation tokens',()=>{
 const p=plan(),b=c.captureOriginToGeometryPublicBefore(state(p),p),ctx=scope(p),r=request(p)
 assert.equal(createOriginToGeometryProof().issue(ctx,r,p,b),null)
 const store=createOriginToGeometryProof({enabled:true})
 assert.equal(store.issue(ctx,r,p,clone(b)),null)
 let reply=store.issue(ctx,r,p,b);assert.ok(reply)
 assert.ok(c.validateOriginToGeometryPreflight(reply,r))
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
 const p=plan(),b=c.captureOriginToGeometryPublicBefore(state(p),p),ctx=scope(p)
 for(const change of [
  {account:'b'},{workspace:'v'},{entry:'other'},{revision:8},{object:'D'},{generation:{}},{focusGeneration:{}},
  {scene:'Else'},{frame:8},{subframe:0},{selection:{active:'A',selected:['A','D']}},{selection:{active:'D',selected:['A']}}
 ]){
  const store=createOriginToGeometryProof({enabled:true}),r=store.issue(ctx,request(p),p,b)
  assert.ok(r);assert.equal(store.consume({...ctx,...change},confirm(p,r.proof)),null)
  assert.equal(store.consume(ctx,confirm(p,r.proof)),null)
 }
 const store=createOriginToGeometryProof({enabled:true});let r=store.issue(ctx,request(p),p,b)
 store.observeContext({...ctx,selection:{active:'A',selected:['A']}})
 assert.ok(store.consume(ctx,confirm(p,r.proof)))
 r=store.issue(ctx,request(p),p,b);store.observeObject('D');store.observeObject('A')
 assert.equal(store.consume(ctx,confirm(p,r.proof)),null)
 r=store.issue(ctx,request(p),p,b);store.observeContext(null)
 assert.equal(store.consume(ctx,confirm(p,r.proof)),null)
 assert.equal(store.issue({...ctx,frame:8},request(p),p,b),null)
})

test('native ordered triangle rows reject correlated reversal, cyclic rotation and face group reorder',()=>{
 const p=plan(),good=c.captureOriginToGeometryPublicBefore(state(p),p)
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
   const bad=c.captureOriginToGeometryPublicBefore(pre,p)
   assert.equal(bad,null)
   assert.equal(c.validateOriginToGeometryCommit(post,p,7,bad),false)
   assert.equal(c.validateOriginToGeometryCommit(post,p,7,good),false)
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
 const peerBefore=c.captureOriginToGeometryPublicBefore(pre,p)
 assert.ok(peerBefore);assert.equal(c.validateOriginToGeometryCommit(post,p,7,peerBefore),true)
 post.context[0].tri=[[0,1,3,0],[1,2,3,0]]
 assert.equal(c.validateOriginToGeometryCommit(post,p,7,peerBefore),false)
})

test('native worker always publishes layout array and sceneCamera; correlated omissions and wrong shapes refuse',()=>{
 const p=plan(),good=c.captureOriginToGeometryPublicBefore(state(p),p)
 assert.ok(good)
 for(const mutate of [
  s=>{delete s.layout},s=>{delete s.sceneCamera},s=>{delete s.layout;delete s.sceneCamera},
  s=>{s.layout={workspace:'Layout'}},s=>{s.layout=null},s=>{s.sceneCamera=[]},s=>{s.sceneCamera='Camera'}
 ]){
  const pre=state(p),post=state(p,true);mutate(pre);mutate(post)
  const bad=c.captureOriginToGeometryPublicBefore(pre,p)
  assert.equal(bad,null)
  assert.equal(c.validateOriginToGeometryCommit(post,p,7,bad),false)
  assert.equal(c.validateOriginToGeometryCommit(post,p,7,good),false)
  const rawPre=state(p,false,{raw:true}),rawPost=state(p,true,{raw:true});mutate(rawPre);mutate(rawPost)
  const rawBad=c.captureOriginToGeometryPublicBefore(rawPre,p,{rawWorker:true})
  assert.equal(rawBad,null)
  assert.equal(c.validateOriginToGeometryCommit(rawPost,p,undefined,rawBad),false)
 }
 const before=state(p),after=state(p,true)
 const camera={name:'Camera',type:'PERSP',lens:50,shift:[0,0],clip:[.1,100],orthoScale:null}
 before.sceneCamera=clone(camera);after.sceneCamera=clone(camera)
 const b=c.captureOriginToGeometryPublicBefore(before,p)
 assert.ok(b);assert.equal(c.validateOriginToGeometryCommit(after,p,7,b),true)
})
