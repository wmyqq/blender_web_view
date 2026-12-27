import assert from 'node:assert/strict'
import test from 'node:test'
import {captureMeshFormatExportScope,sameMeshFormatExportScope,meshFormatExportDefaults,meshFormatExportDraftAllowed,meshFormatExportCommand,
 meshFormatExportFilename,readMeshFormatExportResponse,MeshFormatExportResponseError} from '../../../src/modules/io-02/mesh-format-export-ui.mjs'
import {createMeshFormatExportController} from '../../../src/modules/io-02/mesh-format-export-controller.mjs'
import {sampleLive,exportBytes,exportResponse,deferred} from './mesh-format-export-fixtures.mjs'

test('scope pins checkout epoch, revision, workspace and order-independent exact names',()=>{
 const scope=captureMeshFormatExportScope(sampleLive())
 assert.deepEqual(scope,{revision:7,epoch:0,workspace:'Layout',objects:['Cube','雕塑']})
 assert.ok(Object.isFrozen(scope)&&Object.isFrozen(scope.objects))
 assert.ok(sameMeshFormatExportScope(scope,captureMeshFormatExportScope(sampleLive({objects:['Cube','雕塑']}))))
 for(const change of [{revision:8},{epoch:1},{workspace:'UV Editing'},{objects:['cube','雕塑']},{objects:[]},{enabled:false}]){
  assert.equal(sameMeshFormatExportScope(scope,captureMeshFormatExportScope(sampleLive(change))),false)
 }
 for(const invalid of [{objects:['Cube','Cube']},{objects:['']},{objects:['a\0b']},{objects:null},{revision:NaN},
  {revision:-1},{epoch:.5},{workspace:''},{enabled:1}]){
  assert.equal(captureMeshFormatExportScope(sampleLive(invalid)),null)
 }
})
test('OBJ whole-scene default never sends selected names; explicit FBX scope captures Unicode and modifiers',()=>{
 const live=sampleLive(),scope=captureMeshFormatExportScope(live)
 assert.deepEqual(meshFormatExportCommand(scope,live,meshFormatExportDefaults()),
  {...meshFormatExportDefaults(),revision:7,objects:[]})
 assert.deepEqual(meshFormatExportCommand(scope,live,{...meshFormatExportDefaults(),format:'FBX',scope:'SELECTED',applyModifiers:true,globalScale:2,axisForward:'X',axisUp:'Z',exportMaterials:false}),
  {...meshFormatExportDefaults(),revision:7,format:'FBX',scope:'SELECTED',objects:['Cube','雕塑'],applyModifiers:true,globalScale:2,axisForward:'X',axisUp:'Z',exportMaterials:false})
 assert.equal(meshFormatExportCommand(scope,sampleLive({objects:['Another']}),meshFormatExportDefaults()),null)
 assert.equal(meshFormatExportCommand(scope,live,{...meshFormatExportDefaults(),path:'/tmp/scene'}),null)
 assert.equal(meshFormatExportCommand(scope,live,{...meshFormatExportDefaults(),applyModifiers:'true'}),null)
 assert.equal(meshFormatExportFilename('FBX',7),'scene-R7.fbx')
 assert.equal(meshFormatExportFilename('OBJ',Number.MAX_SAFE_INTEGER),'scene-R9007199254740991.obj.zip')
 assert.equal(meshFormatExportFilename('BLEND',7),null)
})
test('empty and oversized selections do not block whole-scene export',()=>{
 const selected={...meshFormatExportDefaults(),scope:'SELECTED'}
 for(const objects of [[],['中'.repeat(86)],['\ud800'],Array.from({length:2049},(_,i)=>'Object '+i)]){
  const live=sampleLive({objects}),scope=captureMeshFormatExportScope(live)
  assert.ok(scope)
  assert.equal(meshFormatExportDraftAllowed(scope,selected),false)
  assert.equal(meshFormatExportDraftAllowed(scope,meshFormatExportDefaults()),true)
  assert.deepEqual(meshFormatExportCommand(scope,live,meshFormatExportDefaults()).objects,[])
 }
 assert.ok(meshFormatExportDraftAllowed(captureMeshFormatExportScope(sampleLive({objects:['中'.repeat(85),'宝🪨']})),selected))
 const many=sampleLive({objects:Array.from({length:2048},(_,i)=>'a'.repeat(240)+i)})
 assert.equal(meshFormatExportCommand(captureMeshFormatExportScope(many),many,selected).objects.length,2048)
})
test('read exact fixed-name binary response, including when Content-Length is absent',async()=>{
 for(const format of ['OBJ','FBX']){
  const payload={format,revision:7},res=exportResponse(payload)
  res.headers.delete('Content-Length')
  const result=await readMeshFormatExportResponse(res,payload)
  assert.equal(result.filename,meshFormatExportFilename(format,7))
  assert.deepEqual(new Uint8Array(await result.bytes.arrayBuffer()),exportBytes(format))
 }
})
test('reject corrupted media type, MIME body, filename, revision, length and FBX header',async()=>{
 const req={format:'FBX',revision:7},good=exportBytes('FBX')
 const invalids=[
  {headers:{'Content-Type':'text/html'}},{headers:{'Content-Disposition':'inline; filename="scene-R7.fbx"'}},
  {headers:{'Content-Disposition':'attachment; filename="../scene-R7.fbx"'}},
  {headers:{'Content-Disposition':'attachment; filename="scene-R8.fbx"'}},
  {headers:{'Content-Disposition':"attachment; filename=scene-R7.fbx; filename*=UTF-8''evil.fbx"}},
  {headers:{'Content-Length':String(good.byteLength+1)}},{headers:{'Content-Length':'134217729'}},
  {headers:{'Content-Length':'NaN'}},{bytes:good.slice(0,26)},{bytes:exportBytes('OBJ')},
  {bytes:Uint8Array.from(good,(v,i)=>i===21?0:v)},{bytes:Uint8Array.from(good,(v,i)=>i>=23&&i<27?0:v)}]
 for(const variant of invalids)await assert.rejects(readMeshFormatExportResponse(exportResponse(req,variant),req),MeshFormatExportResponseError)
 await assert.rejects(readMeshFormatExportResponse(exportResponse({format:'OBJ',revision:7},{bytes:good}),
  {format:'OBJ',revision:7}),MeshFormatExportResponseError)
})
test('scale range and axis pairs are exact; transient numeric editing cannot export',async()=>{
 const {ctrl,calls}=harness()
 assert.equal(ctrl.open('unknown'),false)
 assert.equal(ctrl.open('FBX'),true)
 const draft=ctrl.getState().draft
 assert.equal(draft.format,'FBX')
 for(const change of [{globalScale:''},{globalScale:'1e'},{globalScale:'0x10'},{globalScale:NaN},
  {globalScale:.0009},{globalScale:1001},{axisForward:'-Y',axisUp:'Y'}]){
  assert.equal(ctrl.updateDraft({...draft,...change}),true)
  assert.equal(await ctrl.confirm(),false)
  assert.equal(calls.length,0)
 }
 assert.equal(ctrl.updateDraft({...draft,globalScale:'0.001',axisForward:'X',axisUp:'-Z'}),true)
 assert.equal(await ctrl.confirm(),true)
 assert.equal(calls[0].payload.globalScale,.001)
 const live=sampleLive(),scope=captureMeshFormatExportScope(live)
 for(const globalScale of [.0001,10000])assert.ok(meshFormatExportCommand(scope,live,{...meshFormatExportDefaults(),globalScale}))
 for(const globalScale of [0,10001,.00009,Infinity])assert.equal(meshFormatExportCommand(scope,live,{...meshFormatExportDefaults(),globalScale}),null)
})
function harness(request){
 let live=sampleLive()
 const calls=[],downloads=[],states=[]
 const ctrl=createMeshFormatExportController({getLive:()=>live,
  request:(payload,{signal})=>{calls.push({payload,signal});return request?.(payload,signal)??exportResponse(payload)},
  download:file=>downloads.push(file),onState:s=>states.push(s)})
 return {ctrl,calls,downloads,states,setLive:change=>{live={...live,...change};ctrl.observe()}}
}

test('cancel before confirm causes no export and re-opening restores defaults',async()=>{
 const {ctrl,calls}=harness()
 assert.equal(ctrl.open(),true)
 assert.equal(ctrl.updateDraft({...meshFormatExportDefaults(),format:'FBX',scope:'SELECTED',applyModifiers:true,globalScale:2,axisForward:'X',axisUp:'Z',exportMaterials:false}),true)
 assert.equal(ctrl.close(),true)
 assert.equal(await ctrl.confirm(),false)
 assert.equal(calls.length,0)
 assert.equal(ctrl.open(),true)
 assert.deepEqual(ctrl.getState().draft,meshFormatExportDefaults())
})

test('single export at a time, disable option changes during progress, exact download',async()=>{
 const wait=deferred(), {ctrl,calls,downloads,states}=harness(()=>wait.promise)
 ctrl.open()
 const draft={...meshFormatExportDefaults(),format:'FBX',scope:'SELECTED',applyModifiers:true,globalScale:2,axisForward:'X',axisUp:'Z',exportMaterials:false}
 ctrl.updateDraft(draft)
 const run=ctrl.confirm()
 assert.equal(ctrl.getState().phase,'exporting')
 assert.equal(ctrl.open(),false);assert.equal(ctrl.updateDraft(meshFormatExportDefaults()),false)
 assert.equal(await ctrl.confirm(),false)
 assert.equal(calls.length,1)
 assert.deepEqual(calls[0].payload,{...draft,revision:7,objects:['Cube','雕塑']})
 wait.resolve(exportResponse(calls[0].payload));assert.equal(await run,true)
 assert.equal(downloads[0].filename,'scene-R7.fbx')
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
 setLive({revision:8});wait.resolve(new Blob([exportBytes('OBJ')]))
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
