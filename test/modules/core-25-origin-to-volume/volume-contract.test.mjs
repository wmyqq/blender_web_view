// Synthetic prospective adapter fixtures ONLY: no bpy/native/HTTP/browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as c from '../../../src/modules/core-25-origin-to-volume/origin-to-volume-contract.mjs'
import {float32Bits as fbits,float32FromBits as fvalue} from '../../../src/modules/geometry-origin/geometry-origin-contract.mjs'
import {autoSmoothStockExpected} from '../../../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs'
import {createOriginToVolumeProof,originToVolumeProofTTLms} from '../../../server/modules/core-25-origin-to-volume/origin-to-volume-proof.mjs'
import {createOriginToVolumeWorkflow} from '../../../server/modules/core-25-origin-to-volume/origin-to-volume-workflow.mjs'
const stockPair={before:'1'.repeat(64),afterExpected:'6'.repeat(64)}
const clone=structuredClone,bit=a=>a.map(fbits),decode=a=>a.map(fvalue),f=Math.fround,flags={use_transform_data_origin:false,use_transform_skip_children:false,use_keyframe_insert_auto:false}
const tetra=[[2,0,0],[6,0,0],[2,4,0],[2,0,4]],tetraFaces=[[0,2,1],[0,1,3],[1,2,3],[2,0,3]]
const pyramid=[[8,8,4],[32,8,4],[32,32,4],[8,32,4],[20,20,13]],pyramidFaces=[[0,2,1],[0,3,2],[0,1,4],[1,2,4],[2,3,4],[3,0,4]]
const edges=faces=>[...new Set(faces.flatMap(row=>row.map((x,i)=>[x,row[(i+1)%3]].sort((a,b)=>a-b).join(':'))))].map(x=>x.split(':').map(Number))
const matrix=p=>[1,0,0,p[0],0,1,0,p[1],0,0,1,p[2],0,0,0,1]
const transform=p=>({matrix:matrix(p),matrixBits:bit(matrix(p)),origin:[...p],originBits:bit(p),rotationMode:'XYZ',eulerBits:bit([0,0,0]),quaternionBits:bit([1,0,-0,0]),axisAngleBits:bit([0,0,1,-0]),scaleBits:bit([1,1,1])})
const cursor=()=>({mode:'XYZ',location:[1,2,3],locationBits:bit([1,2,3]),matrixBits:bit(matrix([1,2,3])),eulerBits:bit([0,0,0]),quaternionBits:bit([1,0,-0,0]),axisAngleBits:bit([0,0,1,0])})
function plan({shape='pyramid',positions=null,faces=null,center=null,version=[5,3,1],reverse=false,pivot='MEDIAN_POINT',origin=[10,-5,2],stockTopology=null}={}){
 const t=shape==='tetra',p=positions??(t?tetra:pyramid),ff=(faces??(t?tetraFaces:pyramidFaces)).map(row=>reverse?[row[0],row[2],row[1]]:[...row]),e=edges(ff),z=center??(t?[3,1,1]:[20,20,6.25]),count=[p.length,e.length,ff.length],next=origin.map((x,i)=>f(x+z[i]))
 return {kind:c.originToVolumeKind,target:c.originToVolumeTarget,object:'A',mesh:'AMesh',nativeVersion:[...version],buildHash:version[0]===5?'6dba84d904e6':null,pivot,flags:clone(flags),centerSource:c.originToVolumeCenterSource,center:[...z],centerBits:bit(z),count,witnessCells:80,positionsBeforeBits:p.map(bit),positionsAfterBits:p.map(row=>bit(row.map((x,j)=>f(x-z[j])))),topology:{edges:e,faces:ff,hidden:{v:[],e:[],f:[]}},cursor:cursor(),scene:'Scene',frame:4,subframe:.5,archivedSelection:{active:'D',selected:['D']},protectedDigest:'a'.repeat(64),transformBefore:transform(origin),transformAfterExpected:transform(next),worldBits:p.map(row=>bit(row.map((x,j)=>f(x+origin[j])))),ownershipDigest:'b'.repeat(64),shellFamily:t?'TETRAHEDRON':'SQUARE_PYRAMID',stockTopology}
}
const selection=p=>({target:p.target,object:p.object}),request=(p,sequence=3,revision=7)=>({object:p.object,revision,sequence,selection:selection(p)}),confirm=(p,proof,sequence=3,revision=7)=>({op:c.originToVolumeOp,object:p.object,revision,data:{...selection(p),proof,sequence,confirm:true}}),cancel=(p,proof,sequence=3,revision=7)=>({object:p.object,revision,sequence,proof})
const cert=p=>[{version:p.nativeVersion,buildHash:p.buildHash}]
const scope=p=>({account:'account',workspace:'workspace',session:'session',entry:'archive',revision:7,object:'A',generation:{},focusGeneration:{},epoch:2,scene:p.scene,frame:p.frame,subframe:p.subframe,selection:{active:'A',selected:['A']}})
const row=(name,count)=>({name,kind:'MESH',collections:['Collection'],parent:null,hidden:false,viewportHidden:false,viewportGloballyHidden:false,renderHidden:false,renderVisibilityEditable:true,selectableInView:true,inspection:null,count,editable:true,unknownStable:{value:[1,-0]}})
const ppos=[[2,0,0],[6,0,0],[2,4,0],[2,0,2]],pf=[[0,2,1],[0,1,3],[1,2,3],[2,0,3]],pe=edges(pf)
function state(p,after=false,{raw=false}={}){
 const t=after?p.transformAfterExpected:p.transformBefore,pos=after?p.positionsAfterBits:p.positionsBeforeBits
 const m={block:null,actionBlock:after?'Native no-op':null,mesh:p.mesh,count:p.count,witnessCells:p.witnessCells,positionsBits:pos,transform:t,protectedDigest:p.protectedDigest,ownershipDigest:p.ownershipDigest,worldBits:p.worldBits,shellFamily:p.shellFamily}
 const s={version:p.nativeVersion.join('.'),buildHash:p.buildHash,scene:p.scene,frame:p.frame,timeline:{frame:p.frame,subframe:p.subframe},objectSelection:p.archivedSelection,transformPivot:{mode:p.pivot,cursorWorld:p.cursor.location},sceneCamera:null,layout:[{name:'Layout',areas:[]}],objects:[row('A',p.count),row('D',[4,6,4])],context:[{name:'D',kind:'MESH',matrix:matrix([-10,3,.5]),vertices:ppos,edges:pe,faces:pf,hidden:{v:[],e:[],f:[]},tri:pf.map((r,i)=>[...r,i]),surfaceSource:'ORIGINAL',materialColors:{color:[.25,.5,.75]}}],originToVolumeContext:{block:null,nativeVersion:p.nativeVersion,buildHash:p.buildHash,pivot:p.pivot,flags:p.flags,centerSource:p.centerSource,cursor:p.cursor},mesh:{name:'A',count:p.count,editable:true,vertices:pos.map(decode),position:t.origin,matrix:t.matrix,edges:p.topology.edges,faces:p.topology.faces,hidden:p.topology.hidden,tri:p.topology.faces.map((r,i)=>[...r,i]),triNormals:p.topology.faces.map(()=>[[0,0,1],[0,0,1],[0,0,1]]),rotation:[0,0,0],scale:[1,1,1],dimensions:{raw:[24,24,9]},transformLocks:{position:[false,false,false],rotation:[false,false,false],scale:[false,false,false]},objectHidden:false,meshUsers:1,sharedObjectTransform:false,mirror:false,vertexGroupInfo:{groups:[]},uvInfo:{maps:[{name:'UV',pins:[-0,0]}]},uvRoleInfo:{render:null,clone:null},materialSlotInfo:{slots:[{material:'Stable'}]},materialColors:{},sharpEdges:[],seamEdges:[],faceMaterialKeys:[],modifiers:[],modifierInfo:[],edgeFaceCounts:p.topology.edges.map((e,i)=>p.topology.hidden.e.includes(i)||e.some(v=>p.topology.hidden.v.includes(v))?null:2),nonManifoldEdges:[],looseGeometry:{v:[],e:[],f:[]},evaluated:null,originToVolume:m}}
 if(after)s.objectOriginToVolume={native:{target:p.target,object:p.object,centerSource:p.centerSource,center:p.center,originBeforeBits:p.transformBefore.originBits,originAfterBits:p.transformAfterExpected.originBits,positionsBeforeBits:p.positionsBeforeBits,positionsAfterBits:p.positionsAfterBits,worldBits:p.worldBits},actualTransform:t,actualProtectedDigest:p.protectedDigest,actualOwnershipDigest:p.ownershipDigest,archivedSelectionBefore:p.archivedSelection,archivedSelectionAfter:p.archivedSelection}
 if(!raw)Object.assign(s,{revision:7+Number(after),originToVolumeEnabled:true,undo:after,redo:false,cursor:Number(after),history:after?['initial','volume']:['initial'],lastAdd:null,collapseWireEnabled:true,deleteEdgeLoopEnabled:true})
 return clone(s)
}
const peerFields=[['keepOffset','objectKeepOffsetEnabled','objectKeepOffsetContext'],['individualSnap','objectIndividualSnapEnabled','objectIndividualSnapContext'],['activeSnap','objectActiveSnapEnabled','objectActiveSnapContext']]
const hint=(t,cells=64)=>({block:null,origin:clone(t.origin),originBits:clone(t.originBits),matrix:clone(t.matrix),matrixBits:clone(t.matrixBits),witnessCells:cells})
const blocked=(why='Unsupported native member')=>({block:why,origin:null,originBits:null,matrix:null,matrixBits:null,witnessCells:null})
function peers(s,p,after=false,{raw=false,targetBlocked=false,peerBlocked=false}={}){for(const [field,gate,ctx]of peerFields){if(!raw)s[gate]=true;s[ctx]={block:null,pivot:p.pivot,flags:clone(p.flags),cursor:clone(p.cursor.location),cursorBits:clone(p.cursor.locationBits)};s.objects[0][field]=targetBlocked?blocked():hint(after?p.transformAfterExpected:p.transformBefore);s.objects[1][field]=peerBlocked?blocked():hint(transform([4,-2,.5]),33)}return s}
const parse=p=>c.validateOriginToVolumePlan(p,selection(p))
const issue=(wf,p,ctx=scope(p),raw=state(p,false,{raw:true}),pub=state(p))=>wf.issue(ctx,request(p),p,raw,pub)
const wfFor=p=>createOriginToVolumeWorkflow({enabled:true,certifiedRuntimes:cert(p)})
test('CORE25 distinct singleton target/op/default-off kill, no Surface/Geometry generic alias or client center',()=>{
 const p=plan();assert.equal(c.originToVolumeFeatureEnabled({}),false);assert.equal(c.originToVolumeFeatureEnabled({MODELER_ENABLE_DRAFT_ORIGIN_TO_SURFACE:'1'}),false);assert.equal(c.originToVolumeFeatureEnabled({MODELER_ENABLE_DRAFT_ORIGIN_TO_VOLUME:'1'}),true);assert.equal(c.originToVolumeFeatureEnabled({MODELER_ENABLE_DRAFT_ORIGIN_TO_VOLUME:'1',MODELER_DISABLE_ORIGIN_TO_VOLUME:'1'}),false)
 assert.ok(c.parseOriginToVolumePreflight(request(p)));assert.ok(c.parseOriginToVolumeConfirm(confirm(p,'f'.repeat(64))));assert.ok(c.parseOriginToVolumeCancel(cancel(p,'f'.repeat(64))))
 for(const target of ['GEOMETRY_ORIGIN','ORIGIN_GEOMETRY','ORIGIN_CENTER_OF_MASS','ORIGIN_CENTER_OF_MASS_VOLUME','ORIGIN_CURSOR'])assert.equal(c.parseOriginToVolumePreflight({...request(p),selection:{target,object:'A'}}),null)
 assert.equal(c.parseOriginToVolumePreflight({...request(p),selection:{...selection(p),center:p.center}}),null);assert.equal(c.parseOriginToVolumeConfirm({...confirm(p,'f'.repeat(64)),op:'origin_to_surface'}),null)
})
test('exact independent tetrahedron and square-pyramid determinant/analytic centroids, reverse whole shell, both labels and protected pivots',()=>{
 for(const shape of ['tetra','pyramid'])for(const reverse of [false,true])for(const version of [[4,3,2],[5,3,1]])for(const pivot of ['MEDIAN_POINT','BOUNDING_BOX_CENTER']){const p=plan({shape,reverse,version,pivot});assert.deepEqual(parse(p),p);assert.ok(Object.isFrozen(parse(p).topology.faces[0]));assert.ok(c.validateOriginToVolumePreflight({...p,revision:7,sequence:3,proof:'d'.repeat(64)},request(p)));const before=c.captureOriginToVolumePublicBefore(state(p),p);assert.ok(before);assert.ok(c.validateOriginToVolumeCommit(state(p,true),p,7,before))}
})
test('P2 volume independent rejects correlated vertex median/surface/bounds center even if exact compensation/world held',()=>{
 for(const center of [[20,20,5.8],[20,20,17/3],[20,20,8.5],[20,20,6.5]])assert.equal(parse(plan({center})),null)
 const good=plan();assert.deepEqual(good.center,[20,20,6.25]);assert.deepEqual(good.transformAfterExpected.origin,[30,15,8.25])
 for(const mutate of [p=>{p.shellFamily='TETRAHEDRON'},p=>{p.buildHash='ffffffffffff'},p=>{p.nativeVersion=[4,3,1]},p=>{p.transformBefore.eulerBits[0]=fbits(-0)},p=>{p.positionsBeforeBits[0][0]=fbits(-0)},p=>{p.worldBits[0][0]=fbits(999)},p=>{p.positionsAfterBits[0][0]=fbits(99)},p=>{p.transformAfterExpected.quaternionBits[0]=fbits(.5)},p=>{p.centerSource='SURFACE_AREA'},p=>{p.witnessCells=1}]){const p=clone(good);mutate(p);assert.equal(parse(p),null)}
})
test('non-square rectangle, non-planar/flat apex, nonmanifold, wrong winding, duplicate/loose edge, malformed native shell refuse even correlated counts',()=>{
 for(const positions of [pyramid.map((r,i)=>i===1||i===2?[24,r[1],r[2]]:r),pyramid.map((r,i)=>i===2?[r[0],r[1],5]:r),pyramid.map((r,i)=>i===4?[20,20,4]:r),pyramid.map((r,i)=>i===4?pyramid[0]:r)])assert.equal(parse(plan({positions})),null)
 for(const mutate of [p=>{p.topology.faces[0].reverse()},p=>{p.topology.faces[0]=clone(p.topology.faces[1])},p=>{p.topology.edges[0]=clone(p.topology.edges[1])},p=>{p.topology.edges[0]=[0,4]},p=>{p.topology.faces[0][0]=true},p=>{p.topology.faces.pop()},p=>{p.topology.faces[0][0]=99},p=>{p.topology.hidden.v=[1,1]}]){const p=plan();mutate(p);assert.equal(parse(p),null)}
})
test('only locally issued immutable raw/public full stable pairs; no correlated public-only drift at issue or actual receipt',()=>{
 const p=plan(),ctx=scope(p),raw=state(p,false,{raw:true}),postRaw=state(p,true,{raw:true})
 for(const mutate of [s=>{s.context[0].vertices[0][0]=99},s=>{s.mesh.materialSlotInfo.slots[0].material='Forged'},s=>{s.sceneCamera={name:'Fake'}},s=>{s.layout[0].name='Fake'},s=>{s.mesh.triNormals[0][0]=[0,1,0]},s=>{s.objects[1].unknownStable.value[0]=2},s=>{s.mesh.extraNativeHint={same:'in before and after'}},s=>{s.mesh.uvInfo.maps[0].pins[0]=0}]){
  const pub=state(p),post=state(p,true);mutate(pub);mutate(post);const wf=wfFor(p);assert.equal(issue(wf,p,ctx,raw,pub),null);const good=issue(wf,p,ctx);assert.ok(good);const got=wf.consume(ctx,confirm(p,good.proof));assert.ok(got);assert.equal(wf.verify(postRaw,post,got,7,ctx),false)
 }
 const pub=state(p),before=c.captureOriginToVolumePublicBefore(pub,p),rawBefore=c.captureOriginToVolumePublicBefore(raw,p,{rawWorker:true});assert.ok(c.matchOriginToVolumeBeforePair(rawBefore,before));assert.equal(c.matchOriginToVolumeBeforePair(clone(rawBefore),before),false);pub.mesh.materialSlotInfo.slots[0].material='mutated';assert.ok(c.validateOriginToVolumeCommit(state(p,true),p,7,before));assert.equal(c.isOriginToVolumePublicBefore(clone(before),p,7),false)
})
test('independent actual nine-field measured native receipt, exact displacement/world raw and stable post scene/selection/pose only',()=>{
 const p=plan(),before=c.captureOriginToVolumePublicBefore(state(p),p),result=state(p,true);assert.ok(c.validateOriginToVolumeNativeReceipt(result.objectOriginToVolume,p));assert.ok(c.validateOriginToVolumeCommit(result,p,7,before))
 for(const mutate of [s=>{s.objectOriginToVolume.native.center[2]+=.25},s=>{s.objectOriginToVolume.native.positionsBeforeBits[0][0]=fbits(99)},s=>{s.objectOriginToVolume.native.worldBits[0][0]=fbits(99)},s=>{s.objectOriginToVolume.native.shellFamily=p.shellFamily},s=>{s.objectOriginToVolume.actualOwnerDigest='x'},s=>{s.objectOriginToVolume.actualProtectedDigest='c'.repeat(64)},s=>{s.objectOriginToVolume.archivedSelectionAfter={active:'A',selected:['A']}},s=>{s.mesh.position=[1,2,3]},s=>{s.mesh.originToVolume.shellFamily='TETRAHEDRON'},s=>{s.mesh.tri[0]=[p.topology.faces[0][2],...p.topology.faces[0].slice(0,2),0]},s=>{s.mesh.edgeFaceCounts[0]=1},s=>{s.mesh.nonManifoldEdges=[0]},s=>{s.objects[1].unknownStable.value[1]=0},s=>{s.timeline.subframe=.75},s=>{s.revision++},s=>{s.newUnknownReceipt=null}]){const r=state(p,true);mutate(r);assert.equal(c.validateOriginToVolumeCommit(r,p,7,before),false)}
 for(const field of [...c.originToVolumePeerReceiptKeys,'objectShading','knifeResult','uvPack']){const r=state(p,true);r[field]=null;assert.equal(c.validateOriginToVolumeCommit(r,p,7,before),false)}
})
test('typed three native member fields transition on target only with verified actual readback; before immutable and peer rows whole',()=>{
 const p=plan(),ctx=scope(p),raw=peers(state(p,false,{raw:true}),p,false,{raw:true}),pub=peers(state(p),p),rawAfter=peers(state(p,true,{raw:true}),p,true,{raw:true}),after=peers(state(p,true),p,true)
 const before=c.captureOriginToVolumePublicBefore(pub,p);assert.ok(before);assert.ok(c.validateOriginToVolumeCommit(after,p,7,before));assert.ok(c.matchOriginToVolumeBeforePair(c.captureOriginToVolumePublicBefore(raw,p,{rawWorker:true}),before))
 for(const [field,gate,contextField]of peerFields){const pair={field,gate,contextField,context:pub[contextField],before:pub.objects[0][field],after:after.objects[0][field],object:'A'};assert.ok(c.originToVolumeUiAdapter.validatePeerReadback(pair,p,before));for(const change of [x=>x.before.witnessCells++,x=>x.after.witnessCells++,x=>x.after.originBits[0]=fbits(4),x=>x.after=blocked(),x=>x.context.cursorBits[0]=fbits(99),x=>x.object='D']){const bad=clone(pair);change(bad);assert.equal(c.originToVolumeUiAdapter.validatePeerReadback(bad,p,before),false)}}
 for(const change of [s=>s.objects[1].keepOffset.originBits[0]=fbits(8),s=>s.objects[0].individualSnap.witnessCells++,s=>s.objects[0].activeSnap=blocked(),s=>delete s.objects[0].keepOffset,s=>s.objects[0].unknownStable.value[0]++,s=>s.objectActiveSnapContext.cursorBits[0]=fbits(4)]){const r=clone(after);change(r);assert.equal(c.validateOriginToVolumeCommit(r,p,7,before),false)}
 const w=wfFor(p),token=issue(w,p,ctx,raw,pub);assert.ok(token);const got=w.consume(ctx,confirm(p,token.proof));assert.ok(got);assert.equal(w.verify(rawAfter,after,got,7,ctx),true);assert.equal(w.verify(rawAfter,after,got,7,ctx),false)
})
test('missing/malformed peer gates or row hints and blocked transitions fail closed, false gate with no hint ordinary',()=>{
 const p=plan();for(const [field,gate,ctx]of peerFields){for(const value of [null,undefined,0,'true',{}]){const s=state(p);s[gate]=value;assert.equal(c.captureOriginToVolumePublicBefore(s,p),null)}const s=peers(state(p),p);delete s[gate];assert.equal(c.captureOriginToVolumePublicBefore(s,p),null);const x=peers(state(p),p);x.objects[0][field].witnessCells=1;assert.equal(c.captureOriginToVolumePublicBefore(x,p),null);const y=peers(state(p),p);y[ctx].block='blocked';assert.equal(c.captureOriginToVolumePublicBefore(y,p),null);const off=state(p);off[gate]=false;assert.ok(c.captureOriginToVolumePublicBefore(off,p))}
 const before=peers(state(p),p,false,{targetBlocked:true}),after=peers(state(p,true),p,true,{targetBlocked:true}),w=c.captureOriginToVolumePublicBefore(before,p);assert.ok(w);assert.ok(c.validateOriginToVolumeCommit(after,p,7,w));after.objects[0].keepOffset=blocked('changed reason');assert.equal(c.validateOriginToVolumeCommit(after,p,7,w),false)
})
test('proof gate defaults off even enabled without certified runtime, expiry exact boundary, one-use, late cancel and scoped ABA',()=>{
 const p=plan(),ctx=scope(p),before=c.captureOriginToVolumePublicBefore(state(p),p),r=request(p);let tick=10
 for(const options of [{},{enabled:true},{enabled:true,certifiedRuntimes:[{version:[4,3,2],buildHash:null}]},{enabled:true,certifiedRuntimes:[{version:[5,3,1],buildHash:'Unknown'}]}])assert.equal(createOriginToVolumeProof(options).issue(ctx,r,p,before),null)
 const w=createOriginToVolumeProof({enabled:true,certifiedRuntimes:cert(p),now:()=>tick});const a=w.issue(ctx,r,p,before),b=w.issue(ctx,request(p,4),p,before);assert.ok(a&&b);assert.equal(w.cancel(ctx,cancel(p,a.proof)),false);assert.ok(w.consume(ctx,confirm(p,b.proof,4)));assert.equal(w.consume(ctx,confirm(p,b.proof,4)),null)
 const expiry=w.issue(ctx,r,p,before);tick+=originToVolumeProofTTLms;assert.equal(w.consume(ctx,confirm(p,expiry.proof)),null)
 const within=w.issue(ctx,r,p,before);tick+=originToVolumeProofTTLms-1;assert.ok(w.consume(ctx,confirm(p,within.proof)))
 const regress=w.issue(ctx,r,p,before);tick--;assert.equal(w.consume(ctx,confirm(p,regress.proof)),null);tick+=2
 for(const [k,v]of [['account','other'],['workspace','other'],['session','other'],['entry','other'],['revision',8],['generation',{}],['focusGeneration',{}],['epoch',3],['scene','Other'],['frame',5],['subframe',.25],['selection',{active:'D',selected:['D']} ]]){const z=w.issue(ctx,r,p,before);assert.ok(z);w.observeContext({...ctx,[k]:v});w.observeContext(ctx);assert.equal(w.consume(ctx,confirm(p,z.proof)),null,k)}
 const passive=w.issue(ctx,r,p,before);w.observeContext(ctx);w.observeObject('A');assert.ok(w.cancel(ctx,cancel(p,passive.proof)));const stale=w.issue(ctx,r,p,before);w.invalidate();assert.equal(w.consume(ctx,confirm(p,stale.proof)),null)
})
test('workflow raw and actual public full correspondence, single verify even on rejected post and unknown native extra drift',()=>{
 const p=plan(),ctx=scope(p),w=wfFor(p),token=issue(w,p,ctx),got=w.consume(ctx,confirm(p,token.proof));assert.ok(got);const postRaw=state(p,true,{raw:true}),post=state(p,true);post.mesh.someExtraHint={fake:true};assert.equal(w.verify(postRaw,post,got,7,ctx),false);assert.equal(w.verify(postRaw,state(p,true),got,7,ctx),false)
 const x=issue(w,p,ctx),y=w.consume(ctx,confirm(p,x.proof));assert.ok(y);assert.equal(w.verify(postRaw,state(p,true),clone(y),7,ctx),false);assert.equal(w.verify(postRaw,state(p,true),y,7,ctx),false);const t=issue(w,p,ctx),z=w.consume(ctx,confirm(p,t.proof));assert.ok(w.verify(postRaw,state(p,true),z,7,ctx));assert.equal(w.verify(postRaw,state(p,true),z,7,ctx),false)
})

test('public capability visibility remains exact and post-save genuine current server scope/peer retirement required',()=>{
 const p=plan(),ctx=scope(p),before=c.captureOriginToVolumePublicBefore(state(p),p),post=state(p,true)
 post.objectAutoSmoothEnabled=true;assert.equal(c.validateOriginToVolumeCommit(post,p,7,before),false)
 for(const attack of [w=>w.invalidate(),w=>{w.observeContext({...ctx,generation:{}});w.observeContext(ctx)},w=>{w.observeObject('D');w.observeObject('A')}]){const w=wfFor(p),token=issue(w,p,ctx),got=w.consume(ctx,confirm(p,token.proof));assert.ok(got);attack(w);assert.equal(w.verify(state(p,true,{raw:true}),state(p,true),got,7,ctx),false)}
 for(const current of [undefined,{...ctx,session:'different'},{...ctx,epoch:3},{...ctx,generation:{}}]){const w=wfFor(p),token=issue(w,p,ctx),got=w.consume(ctx,confirm(p,token.proof));assert.equal(w.verify(state(p,true,{raw:true}),state(p,true),got,7,current),false)}
})

test('old target-specific origin and stock metadata typed actual pose/positions with no broad extra-field omission',()=>{
 const p=plan({stockTopology:stockPair}),add=(s,after=false)=>knownPeers(s,p,after)
 const before=add(state(p)),post=add(state(p,true),true),w=c.captureOriginToVolumePublicBefore(before,p);assert.ok(w);assert.ok(c.validateOriginToVolumeCommit(post,p,7,w));for(const mutate of [r=>{r.mesh.geometryOrigin.positionsBits[0][0]=fbits(8)},r=>{r.mesh.originToGeometry.transform=p.transformBefore},r=>{r.mesh.originToSurface.worldBits[0][0]=fbits(8)},r=>{r.mesh.originToGeometry.protectedDigest='0'.repeat(64)},r=>{r.mesh.objectAutoSmooth.topologyDigest='9'.repeat(64)},r=>{r.mesh.objectAutoSmoothStock={}},r=>{r.mesh.objectAutoSmoothAngleStock.block='forged'},r=>{r.mesh.extraUnknown.preserved[1]=0},r=>{r.mesh.newUnknownField=true},r=>delete r.mesh.originToSurface,r=>delete r.geometryOriginEnabled,r=>delete r.originToSurfaceContext]){const b=add(state(p,true),true);mutate(b);assert.equal(c.validateOriginToVolumeCommit(b,p,7,w),false)}
})

function knownPeers(s,p,after=false,{raw=false,blockedOrigins=false,blockedStock=p.nativeVersion[0]===4,blockedStockContext=false}={}){
 const t=after?p.transformAfterExpected:p.transformBefore,bits=after?p.positionsAfterBits:p.positionsBeforeBits
 const old={block:null,actionBlock:after?'Changed action eligibility':null,mesh:p.mesh,count:p.count,witnessCells:80,positionsBits:bits,transform:t,protectedDigest:(after?'d':'c').repeat(64)}
 const common={block:null,nativeVersion:p.nativeVersion,pivot:p.pivot,flags:p.flags,cursor:p.cursor},centerMode=p.pivot==='BOUNDING_BOX_CENTER'?'BOUNDS':'MEDIAN'
 s.mesh.geometryOrigin=clone(old);s.mesh.originToGeometry={...clone(old),protectedDigest:'e'.repeat(64),ownershipDigest:'f'.repeat(64),worldBits:clone(p.worldBits)}
 s.mesh.originToSurface={...clone(s.mesh.originToGeometry),actionBlock:'Native Surface unsupported axis-aligned'}
 s.geometryOriginContext={...common,centerMode}
 s.originToGeometryContext={...common,buildHash:p.buildHash,centerMode}
 s.originToSurfaceContext={...common,buildHash:p.buildHash,centerSource:'SURFACE_AREA'}
 if(blockedOrigins)for(const [key,ctx]of [['geometryOrigin','geometryOriginContext'],['originToGeometry','originToGeometryContext'],['originToSurface','originToSurfaceContext']]){
  const block='Read-only or unsupported native origin context'
  s[ctx]=Object.fromEntries(Object.keys(s[ctx]).map(k=>[k,k==='block'?block:null]))
  s.mesh[key]=Object.fromEntries(Object.keys(s.mesh[key]).map(k=>[k,k==='block'?block:null]))
 }
 if(blockedStock)s.objectAutoSmoothCapability={block:'Unsupported native stock runtime'}
 else {const {encoding,...stock}=autoSmoothStockExpected;s.objectAutoSmoothCapability={block:null,nativeVersion:p.nativeVersion,buildHash:p.buildHash,...stock}}
 s.objectAutoSmoothContext=blockedStock?{block:'Unsupported native stock context'}:blockedStockContext?{block:'Read-only stock Auto Smooth preview frame'}:{block:null,scene:p.scene,frame:p.frame,subframe:p.subframe,pivot:p.pivot,flags:p.flags,cursor:p.cursor,archivedSelection:p.archivedSelection}
 s.mesh.objectAutoSmooth=blockedStock||blockedStockContext?{block:'Unsupported native stock source',canAdd:false}:{block:null,canAdd:true,mesh:p.mesh,count:p.count,loopCount:p.count[2]*3,faceCount:p.count[2],smoothBefore:1,modifierStack:[],sharpEdgesBefore:[],topologyDigest:after?stockPair.afterExpected:stockPair.before,sourceDigest:(after?'3':'2').repeat(64),protectedDigest:(after?'5':'4').repeat(64)}
 s.mesh.objectAutoSmoothAngleStock={block:'Existing exact native stock modifier required'}
 if(!raw)for(const g of ['geometryOriginEnabled','originToGeometryEnabled','originToSurfaceEnabled','objectAutoSmoothEnabled','objectAutoSmoothAngleEnabled'])s[g]=true
 s.mesh.extraUnknown={preserved:[1,-0]};return clone(s)
}
function knownChain(p,change=()=>{},opts={}){
 p={...p,stockTopology:(opts.blockedStock??(p.nativeVersion[0]===4))||opts.blockedStockContext?null:clone(stockPair)}
 const beforeRaw=knownPeers(state(p,false,{raw:true}),p,false,{...opts,raw:true}),before=knownPeers(state(p),p,false,opts)
 const afterRaw=knownPeers(state(p,true,{raw:true}),p,true,{...opts,raw:true}),after=knownPeers(state(p,true),p,true,opts)
 for(const [s,raw]of [[beforeRaw,true],[before,false],[afterRaw,true],[after,false]])change(s,raw)
 const wf=wfFor(p),ctx=scope(p),out=issue(wf,p,ctx,beforeRaw,before)
 if(!out)return false
 const consumed=wf.consume(ctx,confirm(p,out.proof));assert.ok(consumed)
 return wf.verify(afterRaw,after,consumed,7,ctx)
}
test('exact existing genuine healthy and blocked origin/stock contexts with parent Angle gate complete issue/consume/verify on both runtimes',()=>{
 for(const version of [[4,3,2],[5,3,1]])for(const pivot of ['MEDIAN_POINT','BOUNDING_BOX_CENTER']){
  const p=plan({version,pivot})
  for(const options of [{},{blockedOrigins:true},{blockedStock:true},{blockedStockContext:true}])assert.equal(knownChain(p,()=>{},options),true)
 }
})
test('CORE25 rejects formerly accepted orphan Angle or forged no-stock metadata at full issue/consume/verify',()=>{
 const p=plan()
 const removeParent=(s,raw)=>{delete s.mesh.objectAutoSmooth;delete s.objectAutoSmoothCapability;delete s.objectAutoSmoothContext;if(!raw)delete s.objectAutoSmoothEnabled}
 for(const change of [(s,raw)=>{removeParent(s,raw);s.mesh.objectAutoSmoothAngleStock={block:null,forged:true}},removeParent,s=>{s.mesh.objectAutoSmoothAngleStock={block:null,forged:true}},s=>{s.mesh.objectAutoSmoothAngleStock={block:'Different native reason'}},s=>{s.mesh.objectAutoSmoothAngleStock.forged=true}]){
  assert.equal(knownChain(p,change),false)
 }
})
test('CORE25 rejects formerly accepted correlated forged or contradictory known origin/stock contexts before consuming proof',()=>{
 const p=plan()
 for(const change of [
  s=>{s.originToGeometryContext={block:null,forged:true}},
  s=>{s.geometryOriginContext.cursor.locationBits[0]=fbits(99)},
  s=>{s.originToGeometryContext.buildHash='deadbeef'},
  s=>{s.originToSurfaceContext.centerSource='VOLUME'},
  s=>{s.originToSurfaceContext.nativeVersion=[4,3,2];s.originToSurfaceContext.buildHash=null},
  s=>{s.originToGeometryContext.pivot='BOUNDING_BOX_CENTER';s.originToGeometryContext.centerMode='BOUNDS'},
  s=>{s.geometryOriginContext.flags.use_transform_skip_children=true},
  s=>{s.originToGeometryContext={block:'blocked',...Object.fromEntries(Object.keys(s.originToGeometryContext).filter(k=>k!=='block').map(k=>[k,null]))}},
  s=>{s.objectAutoSmoothCapability={block:null,forged:true}},
  s=>{s.objectAutoSmoothCapability={block:'blocked'}},
  s=>{s.objectAutoSmoothContext={block:'blocked'}},
  s=>{s.objectAutoSmoothContext.archive='extra'},
  s=>{s.objectAutoSmoothContext.archivedSelection={active:'A',selected:['A']}},
  s=>{s.objectAutoSmoothContext.frame++}
 ])assert.equal(knownChain(p,change),false)
 assert.equal(knownChain(p,s=>{s.originToGeometryContext.cursor={mode:'XYZ'}},{blockedOrigins:true}),false)
 assert.equal(knownChain(plan({version:[4,3,2]}),s=>{s.objectAutoSmoothContext.forged=true}),false)
})
