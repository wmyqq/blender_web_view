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
test('CORE21 server draft has independent gate, unique generation-bound command and exact precommit rollback',()=>{
 assert.match(s,/const objectAutoSmoothEnabled=process\.env\.MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH==='1'&&process\.env\.MODELER_DISABLE_OBJECT_AUTO_SMOOTH!=='1'/)
 assert.match(s,/'objects_to_cursor',keepOffsetOp,individualSnapOp,activeSnapOp,geometryOriginOp,autoSmoothOp,'delete'/)
 assert.match(s,/\.\.\.\(objectAutoSmoothEnabled\?\{objectAutoSmoothEnabled:true\}:\{\}\)/)
 assert.match(s,/const autoSmoothContext=\(worker=client\)=>client===worker&&healthy\(worker\)\?\s*\{revision:info\.revision,entry:info\.entries\[info\.cursor\],generation:worker\}:null/)
 const op=s.slice(s.indexOf('async function op(raw)'),s.indexOf('function enqueue(job)'))
 assert.match(op,/if\(raw\?\.op!==keepOffsetOp\)keepOffsetProof\.invalidate\(\)/)
 assert.match(op,/if\(raw\?\.op!==individualSnapOp\)individualSnapProof\.invalidate\(\)/)
 assert.match(op,/if\(raw\?\.op!==activeSnapOp\)activeSnapProof\.invalidate\(\)/)
 assert.match(op,/if\(raw\?\.op!==geometryOriginOp\)geometryOriginProof\.invalidate\(\)/)
 assert.match(op,/if\(raw\?\.op!==autoSmoothOp\)autoSmoothProof\.invalidate\(\)/)
 assert.match(op,/autoSmoothWorker=client;\s*workerData=autoSmoothProof\.consume\(autoSmoothContext\(autoSmoothWorker\),raw\)/)
 assert.match(op,/if\(raw\.op===autoSmoothOp&&\(w!==autoSmoothWorker\|\|client!==w\|\|!healthy\(w\)\)\)/)
 assert.match(op,/const r=await rpc\(w,\{op:raw\.op,object:raw\.object,data:workerData,output\}\);[\s\S]*if\(raw\.op===autoSmoothOp&&\(client!==w\|\|!healthy\(w\)\|\|!validateAutoSmoothCommit\(r,workerData\.expected\)\)\)throw fail\(422/)
 assert.ok(op.indexOf('validateAutoSmoothCommit(r,workerData.expected)')<op.indexOf('return await commit(vid,r'))
 assert.match(op,/await restoreWorker\(w,old\);\s*await discardOutput\(w,output\);\s*throw e;/)
 assert.doesNotMatch(s,/TEST_CORE21_/)
})
test('CORE21 all ten-store retirement groups, process ABA, focus, exact authorized preflight/cancel and old routes independent',()=>{
 const all=s.split('\n').filter(line=>line.includes('collapseProof.invalidate();')&&line.includes('materialPreserveProof.invalidate();')&&line.includes('keepOffsetProof.invalidate();'))
 const stores=['collapse','deleteLoop','subdivideWire','extrudeVertex','materialPreserve','keepOffset','individualSnap','activeSnap','geometryOrigin','autoSmooth']
 assert.ok(all.length>=44,all.length)
 for(const line of all)for(const store of stores){
  assert.equal(line.split(store+'Proof.invalidate();').length,2,'Exact one retirement of '+store)
 }
 assert.match(s,/info = next;[^\n]*autoSmoothProof\.invalidate\(\);/)
 assert.match(s,/if\(client===worker\)\{client=null;keepOffsetProof\.invalidate\(\);individualSnapProof\.invalidate\(\);activeSnapProof\.invalidate\(\);geometryOriginProof\.invalidate\(\);autoSmoothProof\.invalidate\(\);\}/)
 assert.match(s,/keepOffsetProof\.invalidate\(\);individualSnapProof\.invalidate\(\);activeSnapProof\.invalidate\(\);geometryOriginProof\.invalidate\(\);autoSmoothProof\.invalidate\(\);client=worker;/)
 assert.match(s,/keepOffsetProof\.observeObject\(name\);individualSnapProof\.observeObject\(name\);activeSnapProof\.observeObject\(name\);geometryOriginProof\.observeObject\(name\);autoSmoothProof\.observeObject\(name\);/)
 const pre=route('/api/preflight-object-auto-smooth')
 assert.match(pre,/req\.headers\.origin[^\n]*x-modeler-token/)
 assert.match(pre,/if\(!objectAutoSmoothEnabled\)throw fail\(422/)
 assert.match(pre,/const data=parseAutoSmoothPreflight\(raw\)/)
 assert.match(pre,/data\.revision!==info\.revision\)throw fail\(409/)
 assert.match(pre,/rpc\(w,\{op:'preflight_object_auto_smooth',object:data\.object,data:data\.selection\}\)/)
 assert.match(pre,/if\(client!==w\|\|!healthy\(w\)\)throw fail\(422/)
 assert.match(pre,/autoSmoothProof\.issue\(autoSmoothContext\(w\),data,native\)/)
 assert.match(pre,/await restoreWorker\(w,old\)/)
 assert.doesNotMatch(pre,/commit\(|output:|save\(/)
 const cancel=route('/api/cancel-object-auto-smooth')
 assert.match(cancel,/autoSmoothProof\.cancel\(autoSmoothContext\(\),data\)/)
 assert.doesNotMatch(cancel,/\.invalidate\(|rpc\(|commit\(/)
 for(const [previous,proof] of [
  ['objects-to-cursor-keep-offset','keepOffset'],
  ['objects-to-cursor-individual','individualSnap'],['objects-to-active','activeSnap'],['geometry-to-origin','geometryOrigin']
 ]){
  const old=route('/api/cancel-'+previous)
  assert.ok(old.includes(proof+'Proof.cancel('+proof+'Context(),data)'))
  assert.doesNotMatch(old,/autoSmoothProof\.invalidate|\.invalidate\(|rpc\(|commit\(/)
 }
})

test('CORE21 private worker generation identity and stale old native response do not rebound',()=>{
 const declaration=s.match(/const autoSmoothContext=\(worker=client\)=>[\s\S]*?;\n/)[0]
 const scope=new Function('info','healthy',`let client=null;${declaration}return {setWorker:w=>{client=w},context:autoSmoothContext}`)({revision:4,entries:['same-entry'],cursor:0},w=>!!w&&!w.dead)
 const a={dead:false},b={dead:false}
 scope.setWorker(a);const c=scope.context(a)
 assert.equal(c.generation,a);a.dead=true;assert.equal(scope.context(a),null)
 scope.setWorker(b);assert.equal(scope.context(a),null)
 const fresh=scope.context(b);assert.equal(fresh.entry,c.entry);assert.equal(fresh.revision,c.revision);assert.equal(fresh.generation,b);assert.notEqual(fresh.generation,c.generation)
})

test('stock-only native worker actual branch separate from generic NODES; copied MAT18 test server has new dependency',async()=>{
 const worker=await readFile(new URL('../../../server/worker.py',import.meta.url),'utf8')
 const adapter=await readFile(new URL('../../../server/modules/core-21-auto-smooth/auto_smooth_worker_adapter.py',import.meta.url),'utf8')
 const mat=await readFile(new URL('../mat-18/material-slot-create-bind-http.test.mjs',import.meta.url),'utf8')
 assert.match(worker,/if op == 'preflight_object_auto_smooth':\s+require\('output' not in p/)
 assert.match(worker,/if op=='object_auto_smooth':[\s\S]*?result=auto_smooth_commit\(bpy,ob,p.get\('object'\),data,os.environ,snapshot,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT\)\s+save\(p\['output'\]\)\s+return result/)
 const generic=worker.slice(worker.indexOf('# Evaluate small modeling modifiers only'),worker.indexOf('# Certified official stock-only branch'))
 assert.doesNotMatch(generic,/'NODES'|"NODES"/)
 assert.match(worker,/if auto_smooth_stock is not None and auto_smooth_eval is not None and not preview and not mesh_too_large:/)
 assert.match(worker,/data\["nativeNormalDigest"\]=hashlib.sha256\(b""\.join\(struct.pack\("<3f",\*n.vector\)for n in solved_mesh.corner_normals\)\)\.hexdigest\(\)/)
 assert.match(adapter,/link=leaf.stock_library\(bpy,g,path\);graph=leaf.graph_witness\(g\)/)
 assert.ok(adapter.indexOf('leaf.stock_library(bpy,g,path)')<adapter.indexOf('meta=leaf.modifier_witness(bpy,ob,path,angle)'))
 assert.match(adapter,/actual=leaf.apply\(bpy,ob,d,editable=editable,selectable=selectable,limit=limit,enabled=True\)/)
 assert.match(adapter,/leaf.exact_source_after\(c,ob,initial\['capture'\]\)/)
 assert.match(adapter,/result\['objectAutoSmooth'\]=receipt/)
 assert.doesNotMatch(worker+adapter,/TEST_CORE21_/)
 assert.match(mat,/src\/modules\/core-21-auto-smooth\/auto-smooth-contract.mjs/)
})
