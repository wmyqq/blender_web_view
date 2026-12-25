import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createOriginToGeometryWorkflow} from '../../../server/modules/core-23-origin-to-geometry/origin-to-geometry-workflow.mjs'
import {float32Bits as bits} from '../../../src/modules/geometry-origin/geometry-origin-contract.mjs'
const B=p=>p.map(bits),matrix=p=>[1,0,0,p[0],0,1,0,p[1],0,0,1,p[2],0,0,0,1]
const transform=p=>({matrix:matrix(p),matrixBits:B(matrix(p)),origin:p,originBits:B(p),rotationMode:'XYZ',eulerBits:B([0,0,0]),quaternionBits:B([1,0,-0,0]),axisAngleBits:B([0,0,1,0]),scaleBits:B([1,1,1])})
const scene='Scene',frame=7,subframe=.25,object='A',revision=4
const p={kind:'ORIGIN_GEOMETRY_MOVE',target:'ORIGIN_GEOMETRY',object,mesh:'AMesh',nativeVersion:[5,3,1],buildHash:'6dba84d904e6',
 pivot:'MEDIAN_POINT',flags:{use_transform_data_origin:false,use_transform_skip_children:false,use_keyframe_insert_auto:false},
 centerMode:'MEDIAN',center:[2,0,0],centerBits:B([2,0,0]),count:[1,0,0],witnessCells:1,
 positionsBeforeBits:[B([2,0,0])],positionsAfterBits:[B([0,0,0])],worldBits:[B([12,0,0])],
 topology:{edges:[],faces:[],hidden:{v:[],e:[],f:[]}},transformBefore:transform([10,0,0]),transformAfterExpected:transform([12,0,0]),
 cursor:{mode:'XYZ',location:[0,0,0],locationBits:B([0,0,0]),matrixBits:B(matrix([0,0,0])),eulerBits:B([0,0,0]),quaternionBits:B([1,0,0,0]),axisAngleBits:B([0,0,1,0])},
 scene,frame,subframe,archivedSelection:{active:object,selected:[object]},protectedDigest:'a'.repeat(64),ownershipDigest:'b'.repeat(64)}
const clone=structuredClone,selection={target:p.target,object}
const scope={account:'a',workspace:'w',entry:'e',revision,object,generation:{},focusGeneration:{},scene,frame,subframe,selection:{active:object,selected:[object]}}
const request=sequence=>({object,revision,sequence,selection})
function result(after=false,pub=false){
 const t=after?p.transformAfterExpected:p.transformBefore,positionsBits=after?p.positionsAfterBits:p.positionsBeforeBits
 const row={name:object,kind:'MESH',collections:['Collection'],parent:null,hidden:false,viewportHidden:false,viewportGloballyHidden:false,renderHidden:false,renderVisibilityEditable:true,selectableInView:true,inspection:null,count:p.count,editable:true}
 const native={target:p.target,object,centerMode:p.centerMode,center:p.center,originBeforeBits:p.transformBefore.originBits,originAfterBits:p.transformAfterExpected.originBits,positionsBeforeBits:p.positionsBeforeBits,positionsAfterBits:p.positionsAfterBits,worldBits:p.worldBits}
 return clone({scene,frame,timeline:{frame,subframe},version:'5.3.1',buildHash:p.buildHash,objectSelection:p.archivedSelection,
 transformPivot:{mode:p.pivot,cursorWorld:p.cursor.location},sceneCamera:null,layout:[],objects:[row],context:[],
 originToGeometryContext:{block:null,nativeVersion:p.nativeVersion,buildHash:p.buildHash,pivot:p.pivot,flags:p.flags,centerMode:p.centerMode,cursor:p.cursor},
 mesh:{name:object,count:p.count,editable:true,vertices:[after?[0,0,0]:[2,0,0]],position:t.origin,matrix:t.matrix,edges:[],faces:[],hidden:p.topology.hidden,tri:[],
 rotation:[0,0,0],scale:[1,1,1],dimensions:{raw:[0,0,0]},transformLocks:{position:[false,false,false],rotation:[false,false,false],scale:[false,false,false]},
 objectHidden:false,meshUsers:1,sharedObjectTransform:false,mirror:false,vertexGroupInfo:{groups:[]},uvInfo:{maps:[]},uvRoleInfo:{},materialSlotInfo:{slots:[]},materialColors:null,
 sharpEdges:[],seamEdges:[],faceMaterialKeys:[],modifiers:[],modifierInfo:[],edgeFaceCounts:[],nonManifoldEdges:[],looseGeometry:{v:[0],e:[],f:[]},evaluated:null,
 originToGeometry:{block:null,actionBlock:after?'No change':null,mesh:p.mesh,count:p.count,witnessCells:p.witnessCells,positionsBits,transform:t,protectedDigest:p.protectedDigest,ownershipDigest:p.ownershipDigest,worldBits:p.worldBits}},
 ...(after?{objectOriginToGeometry:{native,actualTransform:t,actualProtectedDigest:p.protectedDigest,actualOwnershipDigest:p.ownershipDigest,archivedSelectionBefore:p.archivedSelection,archivedSelectionAfter:p.archivedSelection}}:{}),
 ...(pub?{revision:revision+Number(after),originToGeometryEnabled:true}:{})})
}
const confirm=(r,proof)=>({op:'origin_to_geometry',object,revision,data:{...selection,sequence:r.sequence,proof,confirm:true}})
test('CORE23 workflow captures raw AND public before independently; stale or forged receipt never authorizes journal',()=>{
 const w=createOriginToGeometryWorkflow({enabled:true}),r=request(1),raw=result(),pub=result(false,true)
 assert.equal(createOriginToGeometryWorkflow().issue(scope,r,p,raw,pub),null)
 const ticket=w.issue(scope,r,p,raw,pub);assert.ok(ticket)
 raw.mesh.materialSlotInfo.slots.push('local mutation');pub.layout.push('local mutation')
 const consumed=w.consume(scope,confirm(r,ticket.proof));assert.ok(consumed)
 assert.deepEqual(consumed.worker,{command:selection,expected:p})
 assert.equal(w.verify(result(true),result(true,true),consumed,revision),true)
 const badRaw=result(true),badPub=result(true,true);badRaw.mesh.vertexGroupInfo={groups:[1]};badPub.mesh.materialSlotInfo={slots:['bad']}
 assert.equal(w.verify(badRaw,result(true,true),consumed,revision),false)
 assert.equal(w.verify(result(true),badPub,consumed,revision),false)
 assert.equal(w.consume(scope,confirm(r,ticket.proof)),null)
 assert.equal(w.issue(scope,r,p,result(false,true),result(false,true)),null)
 assert.equal(w.issue(scope,r,p,result(),result()),null)
})
test('CORE23 workflow exact cancelled/ABA owner never restores old raw authority',()=>{
 const w=createOriginToGeometryWorkflow({enabled:true}),a=request(1),b=request(2)
 const x=w.issue(scope,a,p,result(),result(false,true)),y=w.issue(scope,b,p,result(),result(false,true));assert.ok(x&&y)
 assert.equal(w.cancel(scope,{object,revision,sequence:a.sequence,proof:x.proof}),false)
 assert.ok(w.consume(scope,confirm(b,y.proof)))
 const z=w.issue(scope,b,p,result(),result(false,true));w.observeObject('B');w.observeObject('A')
 assert.equal(w.consume(scope,confirm(b,z.proof)),null)
 const k=w.issue(scope,b,p,result(),result(false,true));w.observeContext({...scope,frame:8})
 assert.equal(w.consume(scope,confirm(b,k.proof)),null)
})
test('CORE23 isolated wiring keeps all twelve family retirement sites; only independent native adapter owns operation and save',()=>{
 const index=readFileSync(new URL('../../../server/index.mjs',import.meta.url),'utf8'),worker=readFileSync(new URL('../../../server/worker.py',import.meta.url),'utf8')
 const complete=index.split('\n').filter(line=>line.includes('collapseProof.invalidate();')&&line.includes('autoSmoothAngleProof.invalidate();'))
 assert.ok(complete.length>=46);assert.ok(complete.every(line=>line.includes('originToGeometryProof.invalidate();')))
 assert.match(index,/if\(raw\?\.op!==originToGeometryOp\)originToGeometryProof\.invalidate\(\)/)
 assert.match(index,/observeOriginFocus\(name\);/);assert.match(index,/observeOriginState\(name,snapshot\)/)
 assert.match(index,/originToGeometryProof\.verify\(r,\{\.\.\.shape\(r\),revision:info\.revision\+1\},originConsumed,info\.revision\)/)
 assert.match(index,/await restoreWorker\(w,old\);\s*await discardOutput\(w,output\)/)
 assert.match(worker,/if op == 'preflight_origin_to_geometry':\s*require\('output' not in p/)
 assert.match(worker,/if op=='origin_to_geometry':[\s\S]*?return origin_to_geometry_commit\(bpy\.context,bpy\.data,p\.get\('object'\),data,bpy\.app\.version,os\.environ,snapshot,save,p\['output'\]\)/)
})
