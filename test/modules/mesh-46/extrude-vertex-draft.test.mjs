import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createExtrudeVertexPreviewProof} from '../../../server/modules/mesh-46/preview-proof.mjs'
const object='Point',context={revision:4,entry:'r4.blend'},sequence=7
const data={mode:'v',ids:[0],axis:'X',distance:1.25}
const native={object,kind:'EXTRUDE_VERTEX',sourceIds:[0],axis:'X',distance:1.25,before:[1,0,0],after:[2,1,0],
 vertices:[[.1,.2,.3],[1.35,.2,.3]],edges:[[0,1]],outerMap:[[0,0]],newVertex:1,newCo:[1.35,.2,.3],newEdge:[0,1],
 selected:[1],selectedDomains:{v:[1],e:[],f:[]}}
const {object:_object,...expected}=native
const packet=proof=>({...data,confirm:true,sequence,proof})
test('native vertex extrude receipt binds explicit single selected point, local signed axis/distance, archive revision and one-shot server proof',()=>{
 const q=createExtrudeVertexPreviewProof();assert.equal(q.consume(context,object,packet('a'.repeat(64))),null)
 let p=q.issue(context,object,sequence,data,native);assert.match(p,/^[0-9a-f]{64}$/)
 assert.deepEqual(q.consume(context,object,packet(p)),{...data,confirm:true,expected})
 assert.equal(q.consume(context,object,packet(p)),null)
 for(const mutate of [d=>d.confirm=false,d=>d.sequence++,d=>d.proof='0'.repeat(64),d=>d.ids=[1],d=>d.mode='e',d=>d.axis='Y',d=>d.distance=-1.25,d=>d.expected=expected]){
  p=q.issue(context,object,sequence,data,native);const d=packet(p);mutate(d)
  assert.equal(q.consume(context,object,d),null);assert.equal(q.consume(context,object,packet(p)),null)
 }
 p=q.issue(context,object,sequence,data,native);assert.equal(q.consume({...context,revision:5},object,packet(p)),null)
 p=q.issue(context,object,sequence,data,native);assert.equal(q.consume({...context,entry:'undo-r4.blend'},object,packet(p)),null)
 p=q.issue(context,object,sequence,data,native);assert.equal(q.consume(context,'Other',packet(p)),null)
})
test('new native proof, matching cancel and changed object/entry invalidate; obsolete cancel cannot retire new',()=>{
 const q=createExtrudeVertexPreviewProof(),first=q.issue(context,object,sequence,data,native)
 const second=q.issue(context,object,sequence,data,native);assert.notEqual(first,second)
 assert.equal(q.cancel(context,object,sequence,first),false);assert.equal(q.cancel(context,object,sequence,second),true)
 assert.equal(q.consume(context,object,packet(second)),null)
 const third=q.issue(context,object,sequence,data,native);q.observeObject('Other');assert.equal(q.consume(context,object,packet(third)),null)
 const fourth=q.issue(context,object,sequence,data,native);q.invalidate();assert.equal(q.consume(context,object,packet(fourth)),null)
})
test('malformed native candidate never signed; same outer source topology, unique new point and edge, native selected point only',()=>{
 const q=createExtrudeVertexPreviewProof()
 for(const mutate of [r=>r.kind='COLLAPSE',r=>r.object='Other',r=>r.sourceIds=[1],r=>r.axis='Y',r=>r.distance=-1.25,
   r=>r.before=[0,0,0],r=>r.after=[3,1,0],r=>r.vertices[1]=[NaN,0,0],r=>r.vertices[1]=r.vertices[0],
   r=>r.edges[0]=[0,0],r=>r.outerMap[0]=[0,1],r=>r.newVertex=0,r=>r.newCo=[1,1,1],r=>r.newEdge=[1,1],
   r=>r.selected=[0,1],r=>r.selectedDomains.e=[0],r=>r.selectedDomains.f=[0]]){
  const r=structuredClone(native);mutate(r);assert.equal(q.issue(context,object,sequence,data,r),null)
 }
 for(const d of [{...data,ids:[0,0]},{...data,ids:[]},{...data,axis:'XY'},{...data,distance:0},{...data,distance:1001},{...data,distance:Infinity}])
  assert.equal(q.issue(context,object,sequence,d,native),null)
})
test('default-on isolated native vertex macro with explicit kill-switch, scoped E and vertex menu, proof context shared with active M43/M44',async()=>{
 const [server,worker,module,app]=await Promise.all(['server/index.mjs','server/worker.py','server/modules/mesh-46/native_extrude_vertex.py','src/App.vue']
  .map(f=>readFile(new URL('../../../'+f,import.meta.url),'utf8')))
 assert.match(server,/MODELER_DISABLE_EXTRUDE_VERTEX!=='1'/)
 assert.match(server,/if\(raw\?\.op!=='extrude_vertex_wire'\)extrudeVertexProof.invalidate\(\)/)
 assert.match(server,/collapseProof.observeObject\(name\);deleteLoopProof.observeObject\(name\);subdivideWireProof.observeObject\(name\);bridgeEdgeLoopsProof.observeObject\(name\);subdivideMeshProof.observeObject\(name\);extrudeVertexProof.observeObject\(name\)/)
 assert.match(server,/collapseProof.invalidate\(\);deleteLoopProof.invalidate\(\);subdivideWireProof.invalidate\(\);subdivideMeshProof.invalidate\(\);extrudeVertexProof.invalidate\(\)/)
 assert.match(server,/deleteLoopProof.invalidate\(\);collapseProof.invalidate\(\);subdivideWireProof.invalidate\(\);subdivideMeshProof.invalidate\(\);extrudeVertexProof.invalidate\(\)/)
 assert.match(worker,/os\.environ\.get\("MODELER_DISABLE_EXTRUDE_VERTEX"\)!="1"/)
 assert.equal((worker.match(/os\.environ\.get\('MODELER_DISABLE_EXTRUDE_VERTEX'\)!='1'/g)??[]).length,2)
 assert.doesNotMatch(server+worker,/MODELER_ENABLE_DRAFT_EXTRUDE_VERTEX/)
 assert.match(worker,/if op=='extrude_vertex_wire':/)
 assert.match(module,/bpy.ops.mesh.extrude_vertices_move\('EXEC_DEFAULT',/)
 assert.match(module,/TRANSFORM_OT_translate=\{'value':c\['world'\]/)
 assert.doesNotMatch(module,/bmesh\.ops\.|from_pydata|\.co\s*=/)
 assert.match(app,/if\(kind==='EXTRUDE'\)return openExtrudeVertex\(\)/)
 assert.match(app,/extrudeVertexEnabled/)
})
