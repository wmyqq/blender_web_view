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
test('CORE19 server draft has independent gate, unique generation-bound command and exact precommit rollback',()=>{
 assert.match(s,/const objectActiveSnapEnabled=process\.env\.MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP==='1'&&process\.env\.MODELER_DISABLE_OBJECT_ACTIVE_SNAP!=='1'/)
 assert.match(s,/'objects_to_cursor',keepOffsetOp,individualSnapOp,activeSnapOp,geometryOriginOp,autoSmoothOp,'delete'/)
 assert.match(s,/\.\.\.\(objectActiveSnapEnabled\?\{objectActiveSnapEnabled:true\}:\{\}\)/)
 assert.match(s,/const activeSnapContext=\(worker=client\)=>client===worker&&healthy\(worker\)\?\s*\{revision:info\.revision,entry:info\.entries\[info\.cursor\],generation:worker\}:null/)
 const op=s.slice(s.indexOf('async function op(raw)'),s.indexOf('function enqueue(job)'))
 assert.match(op,/if\(raw\?\.op!==keepOffsetOp\)keepOffsetProof\.invalidate\(\)/)
 assert.match(op,/if\(raw\?\.op!==individualSnapOp\)individualSnapProof\.invalidate\(\)/)
 assert.match(op,/if\(raw\?\.op!==activeSnapOp\)activeSnapProof\.invalidate\(\)/)
 assert.match(op,/activeSnapWorker=client;\s*workerData=activeSnapProof\.consume\(activeSnapContext\(activeSnapWorker\),raw\)/)
 assert.match(op,/if\(raw\.op===activeSnapOp&&\(w!==activeSnapWorker\|\|client!==w\|\|!healthy\(w\)\)\)/)
 assert.match(op,/const r=await rpc\(w,\{op:raw\.op,object:raw\.object,data:workerData,output\}\);[\s\S]*if\(raw\.op===activeSnapOp&&\(client!==w\|\|!healthy\(w\)\|\|!validateActiveSnapCommit\(r,workerData\.expected\)\)\)throw fail\(422/)
 assert.ok(op.indexOf('validateActiveSnapCommit(r,workerData.expected)')<op.indexOf('return await commit(vid,r'))
 assert.match(op,/await restoreWorker\(w,old\);\s*await discardOutput\(w,output\);\s*throw e;/)
 assert.doesNotMatch(s,/TEST_CORE19_/)
})
test('CORE19 all eight-store retirement groups, process ABA, focus, exact authorized preflight/cancel and old routes independent',()=>{
 const all=s.split('\n').filter(line=>line.includes('collapseProof.invalidate();')&&line.includes('materialPreserveProof.invalidate();')&&line.includes('keepOffsetProof.invalidate();'))
 const stores=['collapse','deleteLoop','subdivideWire','extrudeVertex','materialPreserve','keepOffset','individualSnap','activeSnap','geometryOrigin']
 assert.ok(all.length>=42,all.length)
 for(const line of all)for(const store of stores){
  assert.equal(line.split(store+'Proof.invalidate();').length,2,'Exact one retirement of '+store)
 }
 assert.match(s,/info = next;[^\n]*activeSnapProof\.invalidate\(\);/)
 assert.match(s,/if\(client===worker\)\{client=null;keepOffsetProof\.invalidate\(\);individualSnapProof\.invalidate\(\);activeSnapProof\.invalidate\(\);geometryOriginProof\.invalidate\(\);autoSmoothProof\.invalidate\(\);\}/)
 assert.match(s,/keepOffsetProof\.invalidate\(\);individualSnapProof\.invalidate\(\);activeSnapProof\.invalidate\(\);geometryOriginProof\.invalidate\(\);autoSmoothProof\.invalidate\(\);client=worker;/)
 assert.match(s,/keepOffsetProof\.observeObject\(name\);individualSnapProof\.observeObject\(name\);activeSnapProof\.observeObject\(name\);/)
 const pre=route('/api/preflight-objects-to-active')
 assert.match(pre,/req\.headers\.origin[^\n]*x-modeler-token/)
 assert.match(pre,/if\(!objectActiveSnapEnabled\)throw fail\(422/)
 assert.match(pre,/const data=parseActiveSnapPreflight\(raw\)/)
 assert.match(pre,/data\.revision!==info\.revision\)throw fail\(409/)
 assert.match(pre,/rpc\(w,\{op:'preflight_objects_to_active',object:data\.object,data:data\.selection\}\)/)
 assert.match(pre,/if\(client!==w\|\|!healthy\(w\)\)throw fail\(422/)
 assert.match(pre,/activeSnapProof\.issue\(activeSnapContext\(w\),data,native\)/)
 assert.match(pre,/await restoreWorker\(w,old\)/)
 assert.doesNotMatch(pre,/commit\(|output:|save\(/)
 const cancel=route('/api/cancel-objects-to-active')
 assert.match(cancel,/activeSnapProof\.cancel\(activeSnapContext\(\),data\)/)
 assert.doesNotMatch(cancel,/\.invalidate\(|rpc\(|commit\(/)
 for(const [previous,proof] of [
  ['objects-to-cursor-keep-offset','keepOffset'],
  ['objects-to-cursor-individual','individualSnap']
 ]){
  const old=route('/api/cancel-'+previous)
  assert.ok(old.includes(proof+'Proof.cancel('+proof+'Context(),data)'))
  assert.doesNotMatch(old,/activeSnapProof\.invalidate|\.invalidate\(|rpc\(|commit\(/)
 }
})

test('CORE19 private worker generation identity and stale old native response do not rebound',()=>{
 const declaration=s.match(/const activeSnapContext=\(worker=client\)=>[\s\S]*?;\n/)[0]
 const scope=new Function('info','healthy',`let client=null;${declaration}return {setWorker:w=>{client=w},context:activeSnapContext}`)({revision:4,entries:['same-entry'],cursor:0},w=>!!w&&!w.dead)
 const a={dead:false},b={dead:false}
 scope.setWorker(a);const c=scope.context(a)
 assert.equal(c.generation,a);a.dead=true;assert.equal(scope.context(a),null)
 scope.setWorker(b);assert.equal(scope.context(a),null)
 const fresh=scope.context(b);assert.equal(fresh.entry,c.entry);assert.equal(fresh.revision,c.revision);assert.equal(fresh.generation,b);assert.notEqual(fresh.generation,c.generation)
})
