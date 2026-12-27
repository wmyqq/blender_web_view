import assert from 'node:assert/strict'
import test from 'node:test'
import {captureGltfExportScope,sameGltfExportScope,gltfExportDefaults,gltfExportDraftAllowed,gltfExportCommand,
 gltfExportFilename,readGltfExportResponse,GltfExportResponseError} from '../../../src/modules/io-01/gltf-export-ui.mjs'
import {createGltfExportController} from '../../../src/modules/io-01/gltf-export-controller.mjs'
import {sampleLive,exportBytes,exportResponse,deferred} from './gltf-export-fixtures.mjs'

test('scope pins checkout epoch, revision, workspace and order-independent exact names',()=>{
 const scope=captureGltfExportScope(sampleLive())
 assert.deepEqual(scope,{revision:7,epoch:0,workspace:'Layout',objects:['Cube','雕塑']})
 assert.ok(Object.isFrozen(scope)&&Object.isFrozen(scope.objects))
 assert.ok(sameGltfExportScope(scope,captureGltfExportScope(sampleLive({objects:['Cube','雕塑']}))))
 for(const change of [{revision:8},{epoch:1},{workspace:'UV Editing'},{objects:['cube','雕塑']},{objects:[]},{enabled:false}]){
  assert.equal(sameGltfExportScope(scope,captureGltfExportScope(sampleLive(change))),false)
 }
 for(const invalid of [{objects:['Cube','Cube']},{objects:['']},{objects:['a\0b']},{objects:null},{revision:NaN},
  {revision:-1},{epoch:.5},{workspace:''},{enabled:1}]){
  assert.equal(captureGltfExportScope(sampleLive(invalid)),null)
 }
})
test('GLB whole-scene default never sends selected names; explicit GLTF scope captures Unicode and modifiers',()=>{
 const live=sampleLive(),scope=captureGltfExportScope(live)
 assert.deepEqual(gltfExportCommand(scope,live,gltfExportDefaults()),
  {revision:7,format:'GLB',scope:'SCENE',objects:[],applyModifiers:false})
 assert.deepEqual(gltfExportCommand(scope,live,{format:'GLTF',scope:'SELECTED',applyModifiers:true}),
  {revision:7,format:'GLTF',scope:'SELECTED',objects:['Cube','雕塑'],applyModifiers:true})
 assert.equal(gltfExportCommand(scope,sampleLive({objects:['Another']}),gltfExportDefaults()),null)
 assert.equal(gltfExportCommand(scope,live,{...gltfExportDefaults(),path:'/tmp/scene'}),null)
 assert.equal(gltfExportCommand(scope,live,{...gltfExportDefaults(),applyModifiers:'true'}),null)
 assert.equal(gltfExportFilename('GLTF',7),'scene-R7.gltf.zip')
 assert.equal(gltfExportFilename('GLB',Number.MAX_SAFE_INTEGER),'scene-R9007199254740991.glb')
 assert.equal(gltfExportFilename('BLEND',7),null)
})
test('empty and oversized selections do not block whole-scene export',()=>{
 const selected={...gltfExportDefaults(),scope:'SELECTED'}
 for(const objects of [[],['中'.repeat(86)],['\ud800'],Array.from({length:2049},(_,i)=>'Object '+i)]){
  const live=sampleLive({objects}),scope=captureGltfExportScope(live)
  assert.ok(scope)
  assert.equal(gltfExportDraftAllowed(scope,selected),false)
  assert.equal(gltfExportDraftAllowed(scope,gltfExportDefaults()),true)
  assert.deepEqual(gltfExportCommand(scope,live,gltfExportDefaults()).objects,[])
 }
 assert.ok(gltfExportDraftAllowed(captureGltfExportScope(sampleLive({objects:['中'.repeat(85),'宝🪨']})),selected))
 const many=sampleLive({objects:Array.from({length:2048},(_,i)=>'a'.repeat(240)+i)})
 assert.equal(gltfExportCommand(captureGltfExportScope(many),many,selected).objects.length,2048)
})
test('read exact fixed-name binary response, including when Content-Length is absent',async()=>{
 for(const format of ['GLB','GLTF']){
  const payload={format,revision:7},res=exportResponse(payload)
  res.headers.delete('Content-Length')
  const result=await readGltfExportResponse(res,payload)
  assert.equal(result.filename,gltfExportFilename(format,7))
  assert.deepEqual(new Uint8Array(await result.bytes.arrayBuffer()),exportBytes(format))
 }
})
test('reject corrupted media type, MIME body, filename, revision, length and GLB header',async()=>{
 const req={format:'GLB',revision:7},good=exportBytes('GLB')
 const invalids=[
  {headers:{'Content-Type':'text/html'}},{headers:{'Content-Disposition':'inline; filename="scene-R7.glb"'}},
  {headers:{'Content-Disposition':'attachment; filename="../scene-R7.glb"'}},
  {headers:{'Content-Disposition':'attachment; filename="scene-R8.glb"'}},
  {headers:{'Content-Disposition':'attachment; filename="scene-R7.glb"; filename*=UTF-8\'\'evil.glb'}},
  {headers:{'Content-Length':String(good.byteLength+1)}},{headers:{'Content-Length':'134217729'}},
  {headers:{'Content-Length':'NaN'}},{bytes:good.slice(0,10)},{bytes:exportBytes('GLTF')},
  {bytes:Uint8Array.from(good,(v,i)=>i===4?1:v)},{bytes:Uint8Array.from(good,(v,i)=>i===8?0:v)}]
 for(const variant of invalids)await assert.rejects(readGltfExportResponse(exportResponse(req,variant),req),GltfExportResponseError)
 await assert.rejects(readGltfExportResponse(exportResponse({format:'GLTF',revision:7},{bytes:good}),
  {format:'GLTF',revision:7}),GltfExportResponseError)
})

function harness(request){
 let live=sampleLive()
 const calls=[],downloads=[],states=[]
 const ctrl=createGltfExportController({getLive:()=>live,
  request:(payload,{signal})=>{calls.push({payload,signal});return request?.(payload,signal)??exportResponse(payload)},
  download:file=>downloads.push(file),onState:s=>states.push(s)})
 return {ctrl,calls,downloads,states,setLive:change=>{live={...live,...change};ctrl.observe()}}
}

test('cancel before confirm causes no export and re-opening restores defaults',async()=>{
 const {ctrl,calls}=harness()
 assert.equal(ctrl.open(),true)
 assert.equal(ctrl.updateDraft({format:'GLTF',scope:'SELECTED',applyModifiers:true}),true)
 assert.equal(ctrl.close(),true)
 assert.equal(await ctrl.confirm(),false)
 assert.equal(calls.length,0)
 assert.equal(ctrl.open(),true)
 assert.deepEqual(ctrl.getState().draft,gltfExportDefaults())
})

test('single export at a time, disable option changes during progress, exact download',async()=>{
 const wait=deferred(), {ctrl,calls,downloads,states}=harness(()=>wait.promise)
 ctrl.open()
 const draft={format:'GLTF',scope:'SELECTED',applyModifiers:true}
 ctrl.updateDraft(draft)
 const run=ctrl.confirm()
 assert.equal(ctrl.getState().phase,'exporting')
 assert.equal(ctrl.open(),false);assert.equal(ctrl.updateDraft(gltfExportDefaults()),false)
 assert.equal(await ctrl.confirm(),false)
 assert.equal(calls.length,1)
 assert.deepEqual(calls[0].payload,{...draft,revision:7,objects:['Cube','雕塑']})
 wait.resolve(exportResponse(calls[0].payload));assert.equal(await run,true)
 assert.equal(downloads[0].filename,'scene-R7.gltf.zip')
 assert.deepEqual(states.map(x=>x.phase),['editing','editing','exporting','closed'])
})
test('close aborts, prevents second transport until first settles and discards late valid bytes',async()=>{
 const wait=deferred(), {ctrl,calls,downloads}=harness(()=>wait.promise)
 ctrl.open();const run=ctrl.confirm()
 assert.equal(ctrl.close(),true);assert.equal(calls[0].signal.aborted,true)
 assert.equal(ctrl.open(),false);assert.equal(await ctrl.confirm(),false)
 wait.resolve(exportResponse(calls[0].payload));assert.equal(await run,false)
 assert.equal(downloads.length,0)
 assert.equal(ctrl.open(),true)
})
test('selection, revision, epoch and workspace changes invalidate idle and pending scope',async()=>{
 for(const change of [{revision:8},{objects:['Other']},{epoch:1},{workspace:'Other'},{enabled:false}]){
  const wait=deferred(), {ctrl,calls,downloads,setLive}=harness(()=>wait.promise)
  ctrl.open();setLive(change)
  assert.equal(ctrl.getState().phase,'stale');assert.equal(await ctrl.confirm(),false);assert.equal(calls.length,0)
  ctrl.close();setLive(sampleLive())
  ctrl.open();const run=ctrl.confirm();setLive(change)
  assert.equal(ctrl.getState().phase,'stale');assert.equal(calls[0].signal.aborted,true)
  wait.resolve(exportResponse(calls[0].payload));assert.equal(await run,false)
  assert.equal(downloads.length,0)
 }
})
test('late stale change while reading bytes does not trigger browser download',async()=>{
 const wait=deferred()
 const {ctrl,calls,downloads,setLive}=harness(payload=>{
  const res=exportResponse(payload)
  res.blob=()=>wait.promise
  return res
 })
 ctrl.open();const run=ctrl.confirm()
 await Promise.resolve()
 setLive({revision:8});wait.resolve(new Blob([exportBytes('GLB')]))
 assert.equal(await run,false);assert.equal(downloads.length,0)
 assert.equal(calls[0].signal.aborted,true)
})
test('409 requires reopening, other failures permit explicit retry; no automatic writes or downloads',async()=>{
 let status=409
 const {ctrl,calls,downloads}=harness(payload=>exportResponse(payload,{status}))
 ctrl.open();assert.equal(await ctrl.confirm(),false);assert.equal(ctrl.getState().phase,'stale')
 assert.equal(await ctrl.confirm(),false);assert.equal(calls.length,1)
 ctrl.close();ctrl.open();status=422
 assert.equal(await ctrl.confirm(),false);assert.equal(ctrl.getState().phase,'error')
 assert.match(ctrl.getState().error,/fixture rejected/)
 assert.equal(downloads.length,0)
 status=200
 assert.equal(await ctrl.confirm(),true)
 assert.equal(calls.length,3);assert.equal(downloads.length,1)
})
