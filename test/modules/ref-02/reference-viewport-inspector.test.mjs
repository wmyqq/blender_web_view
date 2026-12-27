import test from 'node:test'
import assert from 'node:assert/strict'
import {
 referenceViewportState,captureReferenceViewportScope,sameReferenceViewportScope,referenceViewportDraft,
 referenceViewportValues,referenceViewportIntent,validReferenceViewportReceipt,
} from '../../../src/modules/ref-02/reference-viewport-ui.mjs'
import {createReferenceViewportController} from '../../../src/modules/ref-02/reference-viewport-controller.mjs'
import {sampleEntry,sampleLive,appliedReceipt,fixtureName} from './reference-viewport-inspector-fixture.mjs'

test('read native metadata without mutating input; capture one visible editable Image Empty',()=>{
 const target=sampleEntry(),view=referenceViewportState(target)
 assert.equal(view.name,fixtureName)
 assert.ok(Object.isFrozen(view.matrixWorld[0]))
 assert.notEqual(view.matrixWorld,target.inspection.referenceViewport.matrixWorld)
 for(const live of [
  sampleLive({target:{...target,kind:'MESH'}}),
  sampleLive({target:{...target,inspection:{...target.inspection,type:'PLAIN_AXES'}}}),
  sampleLive({target:{...target,hidden:true}}),sampleLive({target:{...target,selectableInView:false}}),
  sampleLive({target:sampleEntry({visible:false})}),sampleLive({target:sampleEntry({editable:false})}),
  sampleLive({active:null}),sampleLive({selected:[fixtureName,'相机']}),sampleLive({revision:Number.NaN}),
  sampleLive({display:'edit'}),sampleLive({enabled:false}),sampleLive({blocked:true}),
 ])assert.equal(captureReferenceViewportScope(live),null)
 assert.equal(referenceViewportState(sampleEntry({matrixWorld:[[1,2]]})),null)
 assert.equal(referenceViewportState(sampleEntry({orientation:'SIDE'})),null)
})

test('exact flags only, disabled depth override, keep current orientation by default',()=>{
 const live=sampleLive(),scope=captureReferenceViewportScope(live),draft=referenceViewportDraft(scope.view)
 assert.equal(draft.orientation,null)
 assert.equal(referenceViewportIntent(scope,live,draft,true),null)
 assert.equal(referenceViewportIntent(scope,live,{...draft,orientation:'TOP'},true),null)
 assert.equal(referenceViewportIntent(scope,live,{...draft,side:'FRONT'},false),null)
 for(const invalid of [
  {...draft,depth:'ON_TOP'}, {...draft,orientation:'SIDE'}, {...draft,showPerspective:'true'}, {...draft,offset:[1,1]},
 ])assert.equal(referenceViewportValues(invalid,scope.view),null)
 const data={depth:'BACK',side:'FRONT',showOrthographic:true,showPerspective:false,onlyAxisAligned:true,orientation:'FRONT'}
 assert.deepEqual(referenceViewportIntent(scope,live,data,true),{op:'reference_viewport_update',object:fixtureName,
  revision:20,data})
 const over=referenceViewportState(sampleEntry({inFront:true,canOrient:false}))
 assert.equal(referenceViewportValues({...draft,depth:'FRONT'},over),null)
 assert.equal(referenceViewportValues({...draft,orientation:'RIGHT'},over),null)
 assert.ok(referenceViewportValues({...draft,side:'BACK'},over))
})

test('scope fences revisions, selections, original flags and matrix',()=>{
 const scope=captureReferenceViewportScope(sampleLive())
 for(const live of [
  sampleLive({revision:21}),sampleLive({epoch:4}),sampleLive({workspace:'model'}),
  sampleLive({target:sampleEntry({name:'侧面'})}),sampleLive({target:sampleEntry({showOrthographic:false})}),
  sampleLive({target:sampleEntry({matrixWorld:[[1,0,0,9],[0,1,0,3],[0,0,1,4],[0,0,0,1]]})}),
 ])assert.ok(!sameReferenceViewportScope(scope,captureReferenceViewportScope(live)))
 assert.ok(sameReferenceViewportScope(scope,captureReferenceViewportScope(sampleLive({blocked:true}),
  {allowUnavailable:true})))
})

test('validate the complete native receipt and preserves original image data and transform',()=>{
 const live=sampleLive(),scope=captureReferenceViewportScope(live),draft=referenceViewportDraft(scope.view)
 const request=referenceViewportIntent(scope,live,{...draft,depth:'BACK',side:'FRONT',orientation:'FRONT'},true)
 const valid=appliedReceipt(request,live.target)
 assert.equal(validReferenceViewportReceipt(valid,scope,request),true)
 for(const change of [
  r=>{r.revision++},r=>{r.objects.push(r.objects[0])},r=>{r.referenceViewport.depth='FRONT'},
  r=>{r.referenceViewport.opacity=.1},r=>{r.referenceViewport.imageName='替换.png'},
  r=>{r.referenceViewport.packed=false},r=>{r.referenceViewport.orientation='BACK'},
  r=>{r.referenceViewport.displayAspect[0]=2},r=>{r.referenceViewport.alphaMode='PREMUL'},
  r=>{r.referenceViewport.kind='REFERENCE'},
  r=>{r.referenceViewport.matrixWorld[1]=[0,1,0,3];r.referenceViewport.matrixWorld[2]=[0,0,1,4]},
  r=>{r.referenceViewport.matrixWorld[0][3]+=1},r=>{r.referenceViewport.matrixWorld[0][0]*=2},
 ]){const reply=structuredClone(valid);change(reply);assert.equal(validReferenceViewportReceipt(reply,scope,request),false)}
 const flagsOnly=referenceViewportIntent(scope,live,{...draft,showPerspective:false},true)
 const good=appliedReceipt(flagsOnly,live.target)
 assert.equal(validReferenceViewportReceipt(good,scope,flagsOnly),true)
 good.referenceViewport.matrixWorld=valid.referenceViewport.matrixWorld
 good.objects[0].inspection.referenceViewport.matrixWorld=good.referenceViewport.matrixWorld
 assert.equal(validReferenceViewportReceipt(good,scope,flagsOnly),false)
})

test('controller submits once, cancels drafts and tolerates host busy flag',async()=>{
 let live=sampleLive(),calls=[],receipts=[]
 let settle
 const controller=createReferenceViewportController({getLive:()=>live,onState:()=>{},commit:request=>{
  calls.push(request);live={...live,enabled:false,blocked:true};controller.observe()
  return new Promise(r=>{settle=r})
 },onReceipt:(reply,request)=>receipts.push([reply,request])})
 assert.equal(controller.set('depth','BACK'),true)
 assert.equal(controller.cancel(),true)
 assert.equal(controller.getState().phase,'idle')
 assert.equal(calls.length,0)
 assert.equal(controller.set('side','BACK'),true)
 assert.equal(controller.apply(controller.getState(),false) instanceof Promise,true)
 assert.equal(calls.length,0)
 const rendered=controller.getState(),saving=controller.apply(rendered,true)
 assert.equal(await controller.apply(rendered,true),false)
 assert.equal(controller.cancel(),false)
 settle(appliedReceipt(calls[0],live.target))
 assert.equal(await saving,true)
 assert.equal(calls.length,1)
 assert.equal(receipts.length,1)
})

test('controller drops stale drafts and does not accept stale replies after ABA selection',async()=>{
 let live=sampleLive(),receipts=0,settle,request
 const controller=createReferenceViewportController({getLive:()=>live,onState:()=>{},commit:r=>{
  request=r;return new Promise(resolve=>{settle=resolve})
 },onReceipt:()=>receipts++})
 assert.ok(controller.set('depth','BACK'))
 const initial=live
 live=sampleLive({revision:21});controller.observe()
 assert.equal(controller.getState().phase,'idle')
 assert.match(controller.getState().message,/已变更/)
 assert.ok(controller.set('side','BACK'))
 const saving=controller.apply(controller.getState(),true)
 live=sampleLive({revision:21,target:sampleEntry({name:'不同参考图'})});controller.observe()
 live=sampleLive({revision:21});controller.observe()
 settle(appliedReceipt(request,initial.target))
 assert.equal(await saving,false)
 assert.equal(receipts,0)
 assert.equal(controller.getState().phase,'uncertain')
 assert.equal(controller.set('depth','FRONT'),false)
 live={...live,revision:22};controller.observe()
 assert.equal(controller.getState().phase,'idle')
})

test('definitive rejection retains drafts while unknown transport fails closed',async()=>{
 const live=sampleLive()
 let code=422
 const controller=createReferenceViewportController({getLive:()=>live,onState:()=>{},commit:()=>{
  throw Object.assign(Error('测试拒绝'),{code})
 },onReceipt:()=>assert.fail('must not accept')})
 controller.set('depth','FRONT')
 assert.equal(await controller.apply(controller.getState(),true),false)
 assert.equal(controller.getState().phase,'draft')
 assert.match(controller.getState().message,/测试拒绝/)
 code=503
 assert.equal(await controller.apply(controller.getState(),true),false)
 assert.equal(controller.getState().phase,'uncertain')
 assert.ok(!controller.canApply())
})
