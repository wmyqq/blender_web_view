import test from 'node:test'
import assert from 'node:assert/strict'
import {
 referenceManagementList,captureReferenceManagementScope,sameReferenceManagementScope,referenceManagementDraft,
 setReferenceManagementDraft,referenceManagementIntent,validReferenceManagementReceipt,degreesToNativeQuaternion,rotationDegrees,
 transformAxisLocked,
} from '../../../src/modules/ref-03/reference-management-ui.mjs'
import {createReferenceManagementController} from '../../../src/modules/ref-03/reference-management-controller.mjs'
import {managementEntry,managementLive,managementReceipt,visibleName,hiddenName} from './reference-management-fixture.mjs'

const change=(scope,action,draft,key,value,index)=>setReferenceManagementDraft(draft,scope.view,action,key,value,index)
function createRequest(live,target,action,adjust,confirm=true){
 const scope=captureReferenceManagementScope(live,target)
 return referenceManagementIntent(scope,live,adjust(referenceManagementDraft(scope.view,action)),action,confirm)
}

test('management inventory includes hidden/locked Image Empties independently of actual selection',()=>{
 const live=managementLive()
 assert.deepEqual(referenceManagementList(live.objects).map(v=>v.name),[visibleName,hiddenName])
 assert.deepEqual(referenceManagementList([...live.objects,managementEntry(hiddenName)]).map(v=>v.name),[visibleName])
 const scope=captureReferenceManagementScope(live,hiddenName)
 assert.equal(scope.active,'模型')
 assert.equal(scope.view.hidden,true)
 assert.equal(scope.view.hideSelect,true)
 assert.ok(Object.isFrozen(scope.view.matrixWorld[0]))
 assert.notEqual(scope.view.lockScale,live.objects[1].inspection.referenceManagement.lockScale)
 assert.equal(captureReferenceManagementScope({...live,active:null,selected:[]},hiddenName).active,null)
 for(const update of [{display:'edit'},{workspace:''},{revision:NaN},{epoch:-1},{selected:['模型','模型']},{enabled:false},{blocked:true}]){
  assert.equal(captureReferenceManagementScope({...live,...update},visibleName),null)
 }
 assert.ok(!captureReferenceManagementScope(live,'模型'))
 assert.ok(!referenceManagementList([managementEntry(visibleName,{rotation:[2,0,0,0]})]).length)
})

test('scope fences selection, target, document, revision, generation and full original management metadata',()=>{
 const live=managementLive()
 const scope=captureReferenceManagementScope(live,visibleName)
 for(const update of [
  {active:hiddenName},{selected:[]},{revision:9},{workspace:'other'},{epoch:3},
  {objects:[managementEntry(visibleName,{lockLocation:[true,false,false]})]},
  {objects:[managementEntry(visibleName,{eligibleParents:['other']})]},
  {objects:[managementEntry(visibleName,{rotationEuler:[1,0,0]})]},
 ])assert.equal(sameReferenceManagementScope(scope,captureReferenceManagementScope({...live,...update},visibleName)),false)
 assert.equal(sameReferenceManagementScope(scope,captureReferenceManagementScope(live,hiddenName)),false)
 assert.equal(sameReferenceManagementScope(scope,captureReferenceManagementScope({...live,enabled:false,blocked:true},
  visibleName,{allowUnavailable:true})),true)
})

test('transform uses exact sparse native payload; signed nonzero scale and native axis locks',()=>{
 const live=managementLive({objects:[managementEntry(visibleName,{lockLocation:[false,true,false],scale:[1,-2,1]})]})
 const scope=captureReferenceManagementScope(live,visibleName),action='transform',d=referenceManagementDraft(scope.view,action)
 const loc=change(scope,action,d,'location','3.5',0)
 assert.equal(change(scope,action,d,'location','1',1),null)
 assert.equal(referenceManagementIntent(scope,live,loc,action,false),null)
 assert.deepEqual(referenceManagementIntent(scope,live,loc,action,true),{
  op:'reference_manage',object:visibleName,revision:8,data:{action:'transform',location:[3.5,0,0]},
 })
 const scale=change(scope,action,d,'scale','-0.25',0)
 assert.deepEqual(referenceManagementIntent(scope,live,scale,action,true).data.scale,[-.25,-2,1])
 for(const bad of ['', ' ', '1e999','5e-7','0','10001','0x2']){
  const next=change(scope,action,d,'scale',bad,0)
  assert.equal(referenceManagementIntent(scope,live,next,action,true),null)
 }
 assert.equal(referenceManagementIntent(scope,live,{...d,location:['0','1','0']},action,true),null)
 assert.equal(referenceManagementIntent(scope,live,{...d,location:['0','0','10001']},action,true),null)
})

test('rotation converts extrinsic Blender order, uses authored Euler values and honors native lock categories',()=>{
 const raw=[.4,1.7,-2.9]
 assert.deepEqual(rotationDegrees({rotationEuler:raw}),raw.map(n=>n*(180/Math.PI)))
 // Blender 4.3.2 mathutils.Euler oracle for 12°, 23°, 34°.
 const xyz=[0.9380660057067871,0.03998409956693649,0.2195596992969513,0.2650037109851837]
 const xzy=[0.9258801937103271,0.15592454373836517,0.2195596992969513,0.2650037109851837]
 for(const [mode,oracle] of [['XYZ',xyz],['XZY',xzy]]){
  const q=degreesToNativeQuaternion([12,23,34],mode)
  assert.ok(q.every((n,i)=>Math.abs(n-oracle[i])<4e-8))
  assert.ok(Math.abs(Math.hypot(...q)-1)<1e-12)
 }
 const live=managementLive({objects:[managementEntry(visibleName,{rotationMode:'QUATERNION',rotationEuler:null,
  lockRotations4D:true,lockRotationW:true})]})
 const scope=captureReferenceManagementScope(live,visibleName)
 assert.equal(transformAxisLocked(scope.view,'rotation',2),true)
 assert.equal(change(scope,'transform',referenceManagementDraft(scope.view,'transform'),'rotation','45',2),null)
 const request=createRequest(live,visibleName,'flags',d=>({...d,lockRotationW:false,lockRotations4D:false}))
 assert.deepEqual(request.data,{action:'flags',lockRotationW:false,lockRotations4D:false})
})

test('recovery operations do not require target selection; parent and transform remain gated',()=>{
 const live=managementLive()
 assert.deepEqual(createRequest(live,hiddenName,'visibility',d=>({...d,hidden:false})).data,{action:'visibility',hidden:false})
 assert.deepEqual(createRequest(live,hiddenName,'flags',d=>({...d,hideSelect:false})).data,{action:'flags',hideSelect:false})
 assert.equal(createRequest(live,hiddenName,'parent',d=>({...d,parent:'模型'})),null)
 assert.equal(createRequest(live,hiddenName,'transform',d=>({...d,location:['1','0','0']})),null)
 assert.deepEqual(createRequest(live,visibleName,'parent',d=>({...d,parent:'模型'})).data,
  {action:'parent',parent:'模型',keepWorld:true})
 assert.equal(createRequest(live,visibleName,'parent',d=>({...d,parent:hiddenName})),null)
 const parented=managementLive({objects:[managementEntry(visibleName,{parent:'模型'})]})
 assert.deepEqual(createRequest(parented,visibleName,'parent',d=>({...d,parent:null,keepWorld:false})).data,
  {action:'parent',parent:null,keepWorld:false})
})

test('validate action-specific native receipt, paired scene row and exact resulting revision',()=>{
 const live=managementLive()
 for(const [target,action,edit] of [
  [visibleName,'transform',d=>({...d,location:['2','0','0']})],
  [visibleName,'parent',d=>({...d,parent:'层级控制'})],
  [hiddenName,'visibility',d=>({...d,hidden:false})],
  [hiddenName,'flags',d=>({...d,hideSelect:false,lockRotation:[true,false,false]})],
 ]){
  const scope=captureReferenceManagementScope(live,target),request=createRequest(live,target,action,edit)
  const reply=managementReceipt(live,request),matches=r=>validReferenceManagementReceipt(r,scope,request)
  assert.equal(matches(reply),true,action)
  for(const corrupt of [
   r=>{r.revision++},r=>{r.referenceManagement.name='错的对象'},r=>{r.objects.push(r.objects.find(o=>o.name===target))},
   r=>{r.referenceManagement.rotation[1]=.5},r=>{r.referenceManagement.hideSelect=!r.referenceManagement.hideSelect},
   r=>{for(const data of [r.referenceManagement,r.objects.find(o=>o.name===target).inspection.referenceManagement])data.location[0]=99},
  ]){const bad=structuredClone(reply);corrupt(bad);assert.equal(matches(bad),false,action)}
  if(action==='parent'){
   const bad=structuredClone(reply)
   bad.referenceManagement.matrixWorld[0][3]=3
   bad.objects[0].inspection.referenceManagement.matrixWorld[0][3]=3
   assert.equal(matches(bad),false)
  }
 }
})

test('controller cancellation is write-free, and pending submissions are deduplicated',async()=>{
 const start=managementLive()
 let live=start,calls=0,receipts=0,pending
 const c=createReferenceManagementController({
  getLive:()=>live,getTarget:()=>hiddenName,onState:()=>{},
  commit:r=>{calls++;live={...live,blocked:true};c.observe();return new Promise(resolve=>{pending=()=>resolve(managementReceipt(start,r))})},
  onReceipt:()=>receipts++,
 })
 c.setAction('visibility');c.set('hidden',false)
 assert.equal(c.cancel(),true);assert.equal(calls,0)
 c.set('hidden',false)
 const rendered=c.getState()
 assert.equal(await c.apply(rendered,false),false)
 const saving=c.apply(rendered,true)
 assert.equal(c.getState().phase,'pending')
 assert.equal(await c.apply(rendered,true),false)
 assert.equal(c.cancel(),false)
 pending()
 assert.equal(await saving,true)
 assert.equal(calls,1)
 assert.equal(receipts,1)
})

test('rapid stale ABA target/selection while pending leads to resync gate, not a saved draft or retarget',async()=>{
 let live=managementLive(),target=visibleName,pending,receipts=0,errors=0
 const c=createReferenceManagementController({
  getLive:()=>live,getTarget:()=>target,onState:()=>{},
  commit:r=>new Promise(resolve=>{pending=()=>resolve(managementReceipt(live,r))}),
  onReceipt:()=>receipts++,onError:()=>errors++,
 })
 assert.ok(c.set('location','1',0))
 live={...live,revision:9};c.observe()
 assert.equal(c.getState().phase,'idle')
 assert.match(c.getState().message,/已变更/)
 assert.ok(c.set('location','2',0))
 const saving=c.apply(c.getState(),true)
 target=hiddenName;c.observe();target=visibleName;c.observe()
 pending()
 assert.equal(await saving,false)
 assert.equal(c.getState().phase,'uncertain')
 assert.equal(receipts,0);assert.equal(errors,1)
 live={...live,selected:[hiddenName],active:hiddenName};c.observe()
 assert.equal(c.getState().phase,'uncertain')
 assert.equal(c.set('location','3',0),false)
 live={...live,epoch:3};c.observe()
 assert.equal(c.getState().phase,'idle')
})

test('Blender validation error preserves a draft; unverified or missing receipt fails closed',async()=>{
 const live=managementLive()
 let validationError=true
 const c=createReferenceManagementController({
  getLive:()=>live,getTarget:()=>visibleName,onState:()=>{},
  commit:async r=>{
   if(validationError)throw Object.assign(new Error('Blender refused'),{code:422})
   return {...managementReceipt(live,r),revision:r.revision}
  },
  onReceipt:()=>assert.fail('receipt must not be accepted'),
 })
 c.set('location','1',0)
 assert.equal(await c.apply(c.getState(),true),false)
 assert.equal(c.getState().phase,'draft')
 assert.match(c.getState().message,/Blender refused/)
 validationError=false
 assert.equal(await c.apply(c.getState(),true),false)
 assert.equal(c.getState().phase,'uncertain')
})
