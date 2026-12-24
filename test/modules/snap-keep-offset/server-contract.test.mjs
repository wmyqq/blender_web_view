import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const s=await readFile(new URL('../../../server/index.mjs',import.meta.url),'utf8')
// Exact source allowlist and direct lifecycle scopes: other independent proof
// stores may be added without changing the original operation or cancel scope.
function route(path){
 const start=s.indexOf(`  if(p==='${path}'&&req.method==='POST'){`)
 assert.ok(start>=0,path+' route absent')
 const end=s.indexOf('\n  if(p===',start+1)
 assert.ok(end>start,path+' next top-level route absent')
 return s.slice(start,end)
}
function requireStores(block,stores){
 const calls=[...block.matchAll(/([A-Za-z]+Proof)\.invalidate\(\);/g)].map(x=>x[1])
 for(const store of stores)assert.equal(calls.filter(n=>n===store).length,1,store+' exactly once in lifecycle block')
}
test('CORE17 server draft is independently gated, uses exact unique command and strips authority before native RPC',()=>{
 assert.match(s,/const objectKeepOffsetEnabled=process\.env\.MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET==='1'&&process\.env\.MODELER_DISABLE_OBJECT_KEEP_OFFSET!=='1'/)
 const allowed=s.match(/^const allowed = new Set\(\[(.*)\]\);$/m)
 assert.ok(allowed,'exact allowed Set literal missing')
 const operations=allowed[1].split(',').map(v=>v.trim())
 assert.ok(operations.every(v=>/^'(?:[a-z_]+)'$/.test(v)||/^[A-Za-z][A-Za-z0-9]*Op$/.test(v)))
 for(const op of ["'objects_to_cursor'",'keepOffsetOp','individualSnapOp','activeSnapOp','geometryOriginOp','autoSmoothOp',"'delete'"])
  assert.equal(operations.filter(n=>n===op).length,1,op+' exact allowed entry')
 assert.match(s,/\.\.\.\(objectKeepOffsetEnabled\?\{objectKeepOffsetEnabled:true\}:\{\}\)/)
 const op=s.slice(s.indexOf('async function op(raw)'),s.indexOf('function enqueue(job)'))
 assert.match(op,/if\(raw\?\.op!==keepOffsetOp\)keepOffsetProof\.invalidate\(\)/)
 assert.match(op,/workerData=keepOffsetProof\.consume\(keepOffsetContext\(keepOffsetWorker\),raw\)/)
 assert.match(op,/if\(!workerData\)throw fail\(422,'缺少当前一次性原生保留偏移吸附预检/)
 assert.match(op,/const r=await rpc\(w,\{op:raw\.op,object:raw\.object,data:workerData,output\}\);\s*if\(raw\.op===keepOffsetOp&&\(client!==w\|\|!healthy\(w\)\|\|!validateKeepOffsetCommit\(r,workerData\.expected\)\)\)throw fail\(422/)
 assert.match(op,/await restoreWorker\(w,old\);\s*await discardOutput\(w,output\);\s*throw e;/)
 assert.ok(op.indexOf('validateKeepOffsetCommit(r,workerData.expected)')<op.indexOf('return await commit(vid,r'))
})
test('CORE17 same-revision proof invalidation includes all existing previews, preflights, journal/import/focus, not stale peer cancels',()=>{
 const all=s.split('\n').filter(line=>line.includes('collapseProof.invalidate();')&&line.includes('materialPreserveProof.invalidate();')&&line.includes('extrudeVertexProof.invalidate();'))
 assert.ok(all.length>=30,all.length)
 assert.ok(all.every(line=>line.includes('keepOffsetProof.invalidate();')))
 assert.ok(all.every(line=>line.includes('individualSnapProof.invalidate();')))
 assert.ok(all.every(line=>line.includes('activeSnapProof.invalidate();')))
 assert.ok(all.every(line=>line.includes('geometryOriginProof.invalidate();')))
 assert.ok(all.every(line=>line.includes('autoSmoothProof.invalidate();')))
 assert.match(s,/info = next;[^\n]*keepOffsetProof\.invalidate\(\);/)
 const retired=s.match(/if\(client===worker\)\{client=null;([^}]+)\}/)
 assert.ok(retired,'live worker retirement must null client')
 requireStores(retired[1],['keepOffsetProof','individualSnapProof','activeSnapProof','geometryOriginProof','autoSmoothProof'])
 assert.match(s,/keepOffsetProof\.observeObject\(name\)/)
 const pre=s.slice(s.indexOf("if(p==='/api/preflight-objects-to-cursor-keep-offset'"),s.indexOf("if(p==='/api/cancel-objects-to-cursor-keep-offset'"))
 assert.match(pre,/req\.headers\.origin[^\n]*x-modeler-token/)
 assert.match(pre,/if\(!objectKeepOffsetEnabled\)throw fail\(422/)
 assert.match(pre,/const data=parseKeepOffsetPreflight\(raw\)/)
 assert.match(pre,/data\.revision!==info\.revision\)throw fail\(409/)
 assert.match(pre,/rpc\(w,\{op:'preflight_objects_to_cursor_keep_offset',object:data\.object,data:data\.selection\}\)/)
 assert.match(pre,/keepOffsetProof\.issue\(keepOffsetContext\(w\),data,native\)/)
 assert.match(pre,/await restoreWorker\(w,old\)/)
 assert.doesNotMatch(pre,/commit\(|output:|save\(/)
 const cancel=route('/api/cancel-objects-to-cursor-keep-offset')
 assert.match(cancel,/keepOffsetProof\.cancel\(keepOffsetContext\(\),data\)/)
 assert.doesNotMatch(cancel,/\.invalidate\(|rpc\(|commit\(/)
})
test('CORE17 exact live worker generation at issue, consume and RPC: isolated retirement/reboot after preflight response fails closed',()=>{
 const declaration=s.match(/const keepOffsetContext=\(worker=client\)=>[\s\S]*?;\n/)[0]
 const getScope=new Function('info','healthy',`let client=null;${declaration}return {setWorker:w=>{client=w},context:keepOffsetContext}`)({revision:7,entries:['same-entry'],cursor:0},w=>!!w&&!w.dead)
 const workerA={dead:false},workerB={dead:false}
 getScope.setWorker(workerA);const before=getScope.context(workerA);assert.equal(before.generation,workerA)
 // Native read-only RPC returned, the old worker dies and live() opens a
 // new one against the same archive entry and revision before minting.
 workerA.dead=true;assert.equal(getScope.context(workerA),null)
 getScope.setWorker(workerB);assert.equal(getScope.context(workerA),null)
 assert.equal(getScope.context(workerB).entry,before.entry);assert.equal(getScope.context(workerB).revision,before.revision)
 assert.notEqual(getScope.context(workerB).generation,before.generation)
 const boot=s.slice(s.indexOf('async function boot(){'),s.indexOf('function wait(worker,'))
 const publish=boot.match(/const ready=wait\(worker,'ready',25000\);\s*((?:[A-Za-z]+Proof\.invalidate\(\);\s*)+)client=worker;/)
 assert.ok(publish,'retire proof stores directly before new generation publication')
 requireStores(publish[1],['keepOffsetProof','individualSnapProof','activeSnapProof','geometryOriginProof','autoSmoothProof'])
 const pre=s.slice(s.indexOf("rpc(w,{op:'preflight_objects_to_cursor_keep_offset'"),s.indexOf('return receipt;',s.indexOf("rpc(w,{op:'preflight_objects_to_cursor_keep_offset'")))
 assert.match(pre,/if\(client!==w\|\|!healthy\(w\)\)throw fail\(422/)
 assert.match(pre,/keepOffsetProof\.issue\(keepOffsetContext\(w\),data,native\)/)
 const op=s.slice(s.indexOf('async function op(raw)'),s.indexOf('function enqueue(job)'))
 assert.match(op,/keepOffsetWorker=client;\s*workerData=keepOffsetProof\.consume\(keepOffsetContext\(keepOffsetWorker\),raw\)/)
 assert.match(op,/const w=await live\(\);\s*const old=versionFile\(info.entries\[info.cursor\]\);\s*if\(raw.op===keepOffsetOp&&\(w!==keepOffsetWorker\|\|client!==w\|\|!healthy\(w\)\)\)\s*throw fail\(422/)
 assert.ok(op.indexOf('w!==keepOffsetWorker')<op.indexOf('const r=await rpc(w,{op:raw.op'))
 assert.match(op,/if\(raw.op===keepOffsetOp&&\(client!==w\|\|!healthy\(w\)\|\|!validateKeepOffsetCommit/)
})
