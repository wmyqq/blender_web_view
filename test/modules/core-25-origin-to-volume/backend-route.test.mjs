// Source wiring and exact extracted journal boundary only; no server/Blender.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../../../'+p,import.meta.url),'utf8')
const server=read('server/index.mjs'),worker=read('server/worker.py'),adapter=read('server/modules/core-25-origin-to-volume/origin_to_volume_worker_adapter.py'),leaf=read('server/modules/core-25-origin-to-volume/origin_to_volume_native.py')
const block=(start,end)=>{const a=server.indexOf(start),b=server.indexOf(end,a+start.length);assert.ok(a>=0&&b>a);return server.slice(a,b)}
const peers=['collapse','deleteLoop','subdivideWire','extrudeVertex','materialPreserve','keepOffset','individualSnap','activeSnap','geometryOrigin','autoSmooth','autoSmoothAngle','originToGeometry','originToSurface']
test('CORE25 separate default-off certified Volume routes exact request, authentic raw/public and current final scope',()=>{
 assert.match(server,/const originToVolumeEnabled=originToVolumeFeatureEnabled\(process.env\)/)
 assert.match(server,/createOriginToVolumeWorkflow\(\{enabled:originToVolumeEnabled,certifiedRuntimes:\[\s+\{version:\[4,3,2\],buildHash:null\},\{version:\[5,3,1\],buildHash:'6dba84d904e6'\}\]/)
 assert.match(server,/originToVolumeOp,originToGeometryOp,originToSurfaceOp\]\)/)
 assert.match(server,/\[originToVolumeOp\]:'原点到体积质心'/)
 assert.match(server,/\.\.\.\(originToVolumeEnabled\?\{originToVolumeEnabled:true\}:\{\}\)/)
 const pre=block("if(p==='/api/preflight-origin-to-volume'","if(p==='/api/cancel-origin-to-volume'")
 for(const check of ['x-modeler-token','content-type','originToVolumeEnabled','parseOriginToVolumePreflight(raw)','data.revision!==info.revision','observeOriginFocus(data.object)',"op:'preflight_origin_to_volume'","op:'read'",'observeOriginState(data.object,snapshot)','originToVolumeProof.issue(originToVolumeContext(w),data,native,snapshot,shape(snapshot))','await restoreWorker(w,old)'])assert.ok(pre.includes(check),check)
 assert.doesNotMatch(pre,/op:'preflight_origin_to_(geometry|surface)'/)
 for(const peer of peers)assert.ok(pre.includes(peer+'Proof.invalidate();'))
 const cancel=block("if(p==='/api/cancel-origin-to-volume'","if(p==='/api/preflight-object-delete'");assert.match(cancel,/originToVolumeProof.cancel\(originToVolumeContext\(\),data\)/)
 const confirm=block('if(raw.op===originToVolumeOp){',"if(raw.op==='cursor_place'");assert.match(confirm,/volumeConsumed=originToVolumeProof.consume\(originToVolumeContext\(originToVolumeWorker\),raw\)/);assert.match(confirm,/workerData=volumeConsumed.worker/)
 assert.match(server,/if\(raw.op===originToVolumeOp&&\(w!==originToVolumeWorker\|\|client!==w\|\|!healthy\(w\)\)\)\{/)
 const post=block('const r=await rpc(w,{op:raw.op,object:raw.object,data:workerData,output});','function enqueue(job)')
 assert.match(post,/observeOriginState\(raw.object,r\);\s+return await commit\(vid,r,raw.op,null,\(\)=>\{\s+if\(client!==w\|\|!healthy\(w\)\|\|!originToVolumeProof.verify\(r,\{...shape\(r\),revision:info.revision\+1\},volumeConsumed,info.revision,originToVolumeContext\(w\)\)/)
 assert.match(post,/if\(raw.op===originToVolumeOp\)invalidateVolumeScope\(\);\s+await restoreWorker\(w,old\);\s+await discardOutput\(w,output\)/)
 assert.match(server,/cursor:entries.length-1,revision:info.revision\+1,lastAdd,renames\},beforePublish\)/)
})
test('CORE25 exact old 47 common chains, incompatible own scopes, live observed focus/worker/epoch and MAT18 closure',()=>{
 const chains=server.split('\n').filter(l=>l.includes('collapseProof.invalidate();')&&l.includes('originToGeometryProof.invalidate();'))
 assert.equal(chains.length,47);assert.ok(chains.every(x=>x.includes('originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();')))
 assert.match(server,/if\(raw\?\.op!==originToVolumeOp\)invalidateVolumeScope\(\);/)
 assert.match(server,/if\(client===worker\)invalidateVolumeScope\(\);/)
 for(const focus of ['scene:null,frame:null,subframe:null','scene,frame,subframe'])assert.ok(server.includes('invalidateVolumeScope();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();originFocus={object,generation:{},'+focus+'}'))
 assert.match(server,/const volumeAccount=randomUUID\(\),volumeWorkspace=randomUUID\(\),volumeSession=randomUUID\(\)/)
 assert.match(server,/function invalidateVolumeScope\(\)\{\s+originToVolumeProof.invalidate\(\);\s+if\(volumeEpoch<Number.MAX_SAFE_INTEGER\)volumeEpoch\+\+/)
 assert.match(server,/return current&&volumeEpoch<Number.MAX_SAFE_INTEGER\?\{\.\.\.current,account:volumeAccount,workspace:volumeWorkspace,session:volumeSession,epoch:volumeEpoch\}:null/)
 assert.match(read('test/modules/mat-18/material-slot-create-bind-http.test.mjs'),/src\/modules\/core-25-origin-to-volume\/origin-to-volume-contract.mjs/)
})
test('CORE25 final pre-journal guard executes after synced temp and before publish, failure removes temp only; extracted actual source',async()=>{
 const body=block('async function journal(next,beforePublish=null){','// A worker is a generation.')
 for(const reject of [false,true]){
  const events=[],sentinel=new Error('actual scope retired'),old={revision:0},next={revision:1}
  const fs={open:async()=>({writeFile:async()=>events.push('write'),sync:async()=>events.push('sync'),close:async()=>events.push('close')}),rename:async()=>events.push('PUBLISH'),rm:async()=>events.push('cleanup')}
  const hooks=[...peers.map(p=>({invalidate:()=>events.push(p)})),()=>events.push('volume')]
  const makeJournal=new Function('fs','record','randomUUID','info',...peers.map(p=>p+'Proof'),'invalidateVolumeScope',body+';return {journal,get:()=>info}')
  const actual=makeJournal(fs,'history.json',()=> 'unique',old,...hooks)
  const run=actual.journal(next,()=>{events.push('verify-current-scope');if(reject)throw sentinel})
  if(reject){await assert.rejects(run,x=>x===sentinel);assert.equal(actual.get(),old);assert.deepEqual(events,['write','sync','close','verify-current-scope','cleanup'])}
  else{await run;assert.equal(actual.get(),next);assert.deepEqual(events,['write','sync','close','verify-current-scope','PUBLISH',...peers,'volume','cleanup'])}
 }
})
test('CORE25 real native adapter isolated exact stock enum, version and actual family/raw center, post-save witness and private capsule',()=>{
 assert.match(worker,/origin_to_volume_metadata\(bpy.context,bpy.data,ob,bpy.app.version,preview=preview\)/)
 assert.match(worker,/if op not in \('read','read_uv','read_material_library','read_material_library_bind','read_material_slot_faces',\s+'preflight_origin_to_volume','origin_to_volume'\):\s+invalidate_origin_to_volume\(\)/)
 assert.match(worker,/if op == 'preflight_origin_to_volume':[\s\S]*?require\('output' not in p,[\s\S]*?return origin_to_volume_preflight\(bpy.context,bpy.data,p.get\('object'\),p.get\('data'\),bpy.app.version,os.environ,snapshot\)/)
 assert.match(worker,/if op=='origin_to_volume':[\s\S]*?return origin_to_volume_commit\(bpy.context,bpy.data,p.get\('object'\),data,bpy.app.version,os.environ,snapshot,save,p\['output'\]\)/)
 assert.doesNotMatch(adapter,/bpy\.ops\.|\.co\s*=/);assert.match(leaf,/op\(type='ORIGIN_CENTER_OF_VOLUME',center='MEDIAN'\)/)
 assert.match(adapter,/actual=leaf.strict_context\(context,data_api,\{'target':TARGET,'object':ob.name\},version\)/)
 assert.match(adapter,/math_guard.prove_shell\(positions,edges,faces\)/)
 assert.match(adapter,/measured=leaf.actual_center\(before\['native'\],actual,tuple\(native_center\)\)/)
 assert.match(adapter,/pending is not None and identity.raw_equal\(pending,\(plan,before,expected\)\)/)
 assert.match(adapter,/verify_snapshot\(result,plan,read\)\s+verify_stock_topology\(result,ob,plan,before\['stockTopologyPrivate'\],version,env\)\s+save\(output\)\s+result=snapshot\(name\)\s+actual,after=verify_change/)
 assert.match(adapter,/typed.same_wire\(meta,mesh_meta\(read,blocked\)\)/)
 assert.match(adapter,/verify_snapshot\(result,plan,after\)\s+verify_stock_topology\(result,ob,plan,before\['stockTopologyPrivate'\],version,env\)/)
})
