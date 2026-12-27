import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createSubdivideWirePreviewProof} from '../../../server/modules/mesh-45/preview-proof.mjs'
const object='Wires',context={revision:4,entry:'r4.blend'},sequence=7
const data={mode:'e',ids:[0],cuts:1,smoothness:0}
const native={object,kind:'SUBDIVIDE_WIRE',sourceIds:[0],cuts:1,smoothness:0,
 before:[4,2,0],after:[5,3,0],vertices:[[.1,0,0],[2.1,0,0],[6,0,0],[7,0,0],[1.1,0,0]],
 edges:[[0,4],[1,4],[2,3]],outerMap:[[0,0],[1,1],[2,2],[3,3]],
 splits:[{source:0,vertex:4,co:[1.1,0,0],edges:[[0,4],[1,4]]}],
 selected:[0,1],selectedDomains:{v:[0,1,4],e:[0,1],f:[]}}
const {object:_object,...expected}=native
const packet=proof=>({...data,confirm:true,sequence,proof})
test('bounded native result proof uses server-issued nonce; exact archive context, object, IDs, result and explicit confirmation',()=>{
 const q=createSubdivideWirePreviewProof()
 assert.equal(q.consume(context,object,packet('a'.repeat(64))),null)
 let proof=q.issue(context,object,sequence,data,native);assert.match(proof,/^[0-9a-f]{64}$/)
 assert.deepEqual(q.consume(context,object,packet(proof)),{...data,confirm:true,expected})
 assert.equal(q.consume(context,object,packet(proof)),null)
 for(const mutate of [d=>d.confirm=false,d=>d.sequence++,d=>d.proof='0'.repeat(64),d=>d.ids=[1],d=>d.mode='v',d=>d.cuts=2,d=>d.smoothness=.1,d=>d.expected=expected]){
  proof=q.issue(context,object,sequence,data,native);const d=packet(proof);mutate(d)
  assert.equal(q.consume(context,object,d),null);assert.equal(q.consume(context,object,packet(proof)),null)
 }
 proof=q.issue(context,object,sequence,data,native)
 assert.equal(q.consume({...context,revision:5},object,packet(proof)),null)
 proof=q.issue(context,object,sequence,data,native)
 assert.equal(q.consume({...context,entry:'undo-r4.blend'},object,packet(proof)),null)
 proof=q.issue(context,object,sequence,data,native)
 assert.equal(q.consume(context,'Other',packet(proof)),null)
})
test('cancel/current scope/new preview retire proof; stale cancel cannot affect newer valid proof',()=>{
 const q=createSubdivideWirePreviewProof()
 const first=q.issue(context,object,sequence,data,native)
 const second=q.issue(context,object,sequence,data,native);assert.notEqual(first,second)
 assert.equal(q.cancel(context,object,sequence,first),false)
 assert.equal(q.cancel(context,object,sequence,second),true)
 assert.equal(q.consume(context,object,packet(second)),null)
 const third=q.issue(context,object,sequence,data,native);q.observeObject('Other')
 assert.equal(q.consume(context,object,packet(third)),null)
 const fourth=q.issue(context,object,sequence,data,native);q.invalidate()
 assert.equal(q.consume(context,object,packet(fourth)),null)
})
test('malformed native product is never signed; bounded unique indices/counts, result/source mapping and native select witness',()=>{
 const q=createSubdivideWirePreviewProof()
 for(const mutate of [r=>r.kind='COLLAPSE',r=>r.object='Other',r=>r.sourceIds=[1],r=>r.cuts=2,r=>r.before=[65,1,0],
   r=>r.after=[4,2,0],r=>r.vertices[4]=[Infinity,0,0],r=>r.vertices[4]=r.vertices[0],r=>r.edges[1]=[0,4],
   r=>r.outerMap[0]=[0,1],r=>r.splits[0].vertex=0,r=>r.splits[0].co=[1,1,1],r=>r.splits[0].edges=[[0,4],[4,4]],
   r=>r.splits[0].edges=[[0,4],[0,4]],r=>r.selected=[2],r=>r.selectedDomains.v=[0,1],r=>r.selectedDomains.f=[0]]){
  const r=structuredClone(native);mutate(r);assert.equal(q.issue(context,object,sequence,data,r),null)
 }
 assert.equal(q.issue(context,object,sequence,{...data,ids:[0,0]},native),null)
 assert.equal(q.issue(context,object,sequence,{...data,ids:Array.from({length:17},(_,i)=>i)},native),null)
 assert.equal(q.issue(context,object,sequence,{...data,cuts:2},native),null)
})
test('default-on native operator with explicit kill-switch and proof invalidations; gated App and Edge menu route',async()=>{
 const files=await Promise.all(['server/index.mjs','server/worker.py','server/modules/mesh-45/native_subdivide_wire.py','src/App.vue','src/modules/ui-edge-menu/edge-menu.mjs']
 .map(f=>readFile(new URL('../../../'+f,import.meta.url),'utf8')))
 const [server,worker,module,app,menu]=files
 assert.match(server,/MODELER_DISABLE_SUBDIVIDE_WIRE!=='1'/)
 assert.match(server,/if\(raw\?\.op!=='subdivide_wire'\)subdivideWireProof.invalidate\(\)/)
 assert.match(server,/collapseProof.observeObject\(name\);deleteLoopProof.observeObject\(name\);subdivideWireProof.observeObject\(name\);bridgeEdgeLoopsProof.observeObject\(name\);subdivideMeshProof.observeObject\(name\);extrudeVertexProof.observeObject\(name\)/)
 assert.match(server,/collapseProof.invalidate\(\);deleteLoopProof.invalidate\(\);subdivideWireProof.invalidate\(\);subdivideMeshProof.invalidate\(\);extrudeVertexProof.invalidate\(\)/)
 assert.match(server,/deleteLoopProof.invalidate\(\);collapseProof.invalidate\(\);subdivideWireProof.invalidate\(\);subdivideMeshProof.invalidate\(\);extrudeVertexProof.invalidate\(\)/)
 assert.match(worker,/os\.environ\.get\("MODELER_DISABLE_SUBDIVIDE_WIRE"\)!="1"/)
 assert.equal((worker.match(/os\.environ\.get\('MODELER_DISABLE_SUBDIVIDE_WIRE'\)!='1'/g)??[]).length,2)
 assert.doesNotMatch(server+worker,/MODELER_ENABLE_DRAFT_SUBDIVIDE_WIRE/)
 assert.match(worker,/if op=='subdivide_wire':/)
 assert.match(module,/bpy.ops.mesh.subdivide\('EXEC_DEFAULT',\*\*PARAMS\)/)
 assert.doesNotMatch(module,/bmesh\.ops\.subdivide_edges|from_pydata/)
 assert.match(app,/if\(kind==='SUBDIVIDE'\)return subdivideMeshMenuAvailable.value\?openSubdivideMesh\(\):openSubdivideWire\(\)/)
 assert.match(app,/subdivideWireEnabled/)
 assert.match(menu,/\['SUBDIVIDE','细分','Subdivide',true,true\]/)
})
