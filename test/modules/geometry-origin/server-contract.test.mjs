import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const s=await readFile(new URL('../../../server/index.mjs',import.meta.url),'utf8')
const route=path=>{
 const start=s.indexOf("  if(p==='"+path+"'")
 assert.ok(start>=0,path)
 const end=s.indexOf("\n  if(p===",start+1)
 assert.ok(end>start,path);return s.slice(start,end)
}
test('CORE20 server draft has independent gate, unique generation-bound command and exact precommit rollback',()=>{
 assert.match(s,/const geometryOriginEnabled=process\.env\.MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN==='1'&&process\.env\.MODELER_DISABLE_GEOMETRY_ORIGIN!=='1'/)
 assert.match(s,/'objects_to_cursor',keepOffsetOp,individualSnapOp,activeSnapOp,geometryOriginOp,autoSmoothOp,'delete'/)
 assert.match(s,/\.\.\.\(geometryOriginEnabled\?\{geometryOriginEnabled:true\}:\{\}\)/)
 assert.match(s,/const geometryOriginContext=\(worker=client\)=>client===worker&&healthy\(worker\)\?\s*\{revision:info\.revision,entry:info\.entries\[info\.cursor\],generation:worker\}:null/)
 const op=s.slice(s.indexOf('async function op(raw)'),s.indexOf('function enqueue(job)'))
 assert.match(op,/if\(raw\?\.op!==keepOffsetOp\)keepOffsetProof\.invalidate\(\)/)
 assert.match(op,/if\(raw\?\.op!==individualSnapOp\)individualSnapProof\.invalidate\(\)/)
 assert.match(op,/if\(raw\?\.op!==activeSnapOp\)activeSnapProof\.invalidate\(\)/)
 assert.match(op,/if\(raw\?\.op!==geometryOriginOp\)geometryOriginProof\.invalidate\(\)/)
 assert.match(op,/geometryOriginWorker=client;\s*workerData=geometryOriginProof\.consume\(geometryOriginContext\(geometryOriginWorker\),raw\)/)
 assert.match(op,/if\(raw\.op===geometryOriginOp&&\(w!==geometryOriginWorker\|\|client!==w\|\|!healthy\(w\)\)\)/)
 assert.match(op,/const r=await rpc\(w,\{op:raw\.op,object:raw\.object,data:workerData,output\}\);[\s\S]*if\(raw\.op===geometryOriginOp&&\(client!==w\|\|!healthy\(w\)\|\|!validateGeometryOriginCommit\(r,workerData\.expected\)\)\)throw fail\(422/)
 assert.ok(op.indexOf('validateGeometryOriginCommit(r,workerData.expected)')<op.indexOf('return await commit(vid,r'))
 assert.match(op,/await restoreWorker\(w,old\);\s*await discardOutput\(w,output\);\s*throw e;/)
 assert.doesNotMatch(s,/TEST_CORE20_/)
})
test('CORE20 all nine-store retirement groups, process ABA, focus, exact authorized preflight/cancel and old routes independent',()=>{
 const all=s.split('\n').filter(line=>line.includes('collapseProof.invalidate();')&&line.includes('materialPreserveProof.invalidate();')&&line.includes('keepOffsetProof.invalidate();'))
 const stores=['collapse','deleteLoop','subdivideWire','extrudeVertex','materialPreserve','keepOffset','individualSnap','activeSnap','geometryOrigin','autoSmooth']
 assert.ok(all.length>=43,all.length)
 for(const line of all)for(const store of stores){
  assert.equal(line.split(store+'Proof.invalidate();').length,2,'Exact one retirement of '+store)
 }
 assert.match(s,/info = next;[^\n]*geometryOriginProof\.invalidate\(\);/)
 assert.match(s,/if\(client===worker\)\{client=null;keepOffsetProof\.invalidate\(\);individualSnapProof\.invalidate\(\);activeSnapProof\.invalidate\(\);geometryOriginProof\.invalidate\(\);autoSmoothProof\.invalidate\(\);\}/)
 assert.match(s,/keepOffsetProof\.invalidate\(\);individualSnapProof\.invalidate\(\);activeSnapProof\.invalidate\(\);geometryOriginProof\.invalidate\(\);autoSmoothProof\.invalidate\(\);client=worker;/)
 assert.match(s,/keepOffsetProof\.observeObject\(name\);individualSnapProof\.observeObject\(name\);activeSnapProof\.observeObject\(name\);geometryOriginProof\.observeObject\(name\);/)
 const pre=route('/api/preflight-geometry-to-origin')
 assert.match(pre,/req\.headers\.origin[^\n]*x-modeler-token/)
 assert.match(pre,/if\(!geometryOriginEnabled\)throw fail\(422/)
 assert.match(pre,/const data=parseGeometryOriginPreflight\(raw\)/)
 assert.match(pre,/data\.revision!==info\.revision\)throw fail\(409/)
 assert.match(pre,/rpc\(w,\{op:'preflight_geometry_to_origin',object:data\.object,data:data\.selection\}\)/)
 assert.match(pre,/if\(client!==w\|\|!healthy\(w\)\)throw fail\(422/)
 assert.match(pre,/geometryOriginProof\.issue\(geometryOriginContext\(w\),data,native\)/)
 assert.match(pre,/await restoreWorker\(w,old\)/)
 assert.doesNotMatch(pre,/commit\(|output:|save\(/)
 const cancel=route('/api/cancel-geometry-to-origin')
 assert.match(cancel,/geometryOriginProof\.cancel\(geometryOriginContext\(\),data\)/)
 assert.doesNotMatch(cancel,/\.invalidate\(|rpc\(|commit\(/)
 for(const [previous,proof] of [
  ['objects-to-cursor-keep-offset','keepOffset'],
  ['objects-to-cursor-individual','individualSnap'],['objects-to-active','activeSnap']
 ]){
  const old=route('/api/cancel-'+previous)
  assert.ok(old.includes(proof+'Proof.cancel('+proof+'Context(),data)'))
  assert.doesNotMatch(old,/geometryOriginProof\.invalidate|\.invalidate\(|rpc\(|commit\(/)
 }
})

test('CORE20 private worker generation identity and stale old native response do not rebound',()=>{
 const declaration=s.match(/const geometryOriginContext=\(worker=client\)=>[\s\S]*?;\n/)[0]
 const scope=new Function('info','healthy',`let client=null;${declaration}return {setWorker:w=>{client=w},context:geometryOriginContext}`)({revision:4,entries:['same-entry'],cursor:0},w=>!!w&&!w.dead)
 const a={dead:false},b={dead:false}
 scope.setWorker(a);const c=scope.context(a)
 assert.equal(c.generation,a);a.dead=true;assert.equal(scope.context(a),null)
 scope.setWorker(b);assert.equal(scope.context(a),null)
 const fresh=scope.context(b);assert.equal(fresh.entry,c.entry);assert.equal(fresh.revision,c.revision);assert.equal(fresh.generation,b);assert.notEqual(fresh.generation,c.generation)
})

test('CORE20 native worker isolated actual operator adapter, active-mesh only raw metadata and actual receipt before save',async()=>{
 const worker=await readFile(new URL('../../../server/worker.py',import.meta.url),'utf8')
 const adapter=await readFile(new URL('../../../server/modules/geometry-origin/geometry_origin_worker_adapter.py',import.meta.url),'utf8')
 assert.match(worker,/if op == 'preflight_geometry_to_origin':\s+require\('output' not in p/)
 assert.match(worker,/if op=='geometry_to_origin':[\s\S]*?result=geometry_origin_commit\(bpy.context,bpy.data,p.get\('object'\),data,bpy.app.version,os.environ,snapshot\)\s+save\(p\['output'\]\)\s+return result/)
 assert.match(worker,/geometry_origin_meta=None\s+if geometry_origin_enabled\(os.environ\):\s+geometry_origin_context,geometry_origin_meta=geometry_origin_metadata\(bpy.context,bpy.data,ob,bpy.app.version,preview=preview\)/)
 assert.match(worker,/if geometry_origin_meta is not None:\s+base\["geometryOrigin"\]=geometry_origin_meta/)
 assert.match(adapter,/plan,ob,before,targets=build_plan\(context,data_api,object_name,d,version\)\s+need\(same_wire\(plan,data\['expected'\]\)/)
 assert.match(adapter,/actual=leaf.apply\(context,data_api,d,enabled=True\)/)
 assert.match(adapter,/leaf.verify_after\(before\['full'\],after\['full'\],targets\)/)
 assert.match(adapter,/result\['objectGeometryOrigin'\]=receipt/)
 assert.doesNotMatch(worker+adapter,/TEST_CORE20_/)
})
