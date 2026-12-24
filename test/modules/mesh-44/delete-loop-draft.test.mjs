import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createDeleteLoopPreviewProof} from '../../../server/modules/mesh-44/preview-proof.mjs'
import {deleteLoopEligibility,deleteLoopPreviewCommand,validDeleteLoopPreview,deleteLoopCommand,cancelDeleteLoopCommand,validDeleteLoopReceipt} from '../../../src/modules/mesh-44/delete-loop-ui.mjs'
// Synthetic fixture for pure validators, not native Blender evidence.
const xy=[[-1,-.75],[1,-.75],[1,.75],[-1,.75]]
const vertices=[-1,.25,2].flatMap(z=>xy.map(([x,y])=>[x,y,z]))
const edges=[0,4,8].flatMap(k=>xy.map((_,i)=>[k+i,k+(i+1)%4])).concat([0,4].flatMap(k=>xy.map((_,i)=>[k+i,k+4+i])))
const faces=[[0,3,2,1],[8,9,10,11],...[0,4].flatMap(k=>xy.map((_,i)=>[k+i,k+(i+1)%4,k+4+(i+1)%4,k+4+i]))]
const sourceIds=[4,5,6,7],mesh={name:'Ring',count:[12,20,10],vertices,edges,faces,hidden:{v:[],e:[],f:[]},deleteEdgeLoopCandidates:sourceIds,deleteEdgeLoopBlock:null}
const live={mesh,object:'Ring',enabled:true,mode:'e',ids:[7,5,4,6],revision:4,epoch:2,generation:1,workspace:'layout'}
const scope=deleteLoopEligibility(live)
const outer=[0,1,2,3,8,9,10,11],pts=outer.map(i=>vertices[i]),endEdges=[0,4].flatMap(k=>xy.map((_,i)=>[k+i,k+(i+1)%4])).concat(xy.map((_,i)=>[i,i+4])).map(a=>[...a].sort((x,y)=>x-y))
const endFaces=[[0,3,2,1],[4,5,6,7],...xy.map((_,i)=>[i,(i+1)%4,4+(i+1)%4,4+i])]
const raw={kind:'DELETE_EDGE_LOOP',sourceIds,removedVertices:sourceIds,faceSplit:true,before:[12,20,10],after:[8,12,6],
 vertices:pts,edges:endEdges,faces:endFaces,outerMap:outer.map((id,i)=>[id,i]),selected:[0,1,2,3],selectedDomains:{v:[0,1,2,3],e:[0,1,2,3],f:[0]},volume:9}
const proof='ab'.repeat(32),sequence=8,current={entry:'archive',revision:4}
const preview={...raw,object:'Ring',revision:4,sequence,proof}
const reply={revision:5,mesh:{name:'Ring',count:[8,12,6],vertices:pts,edges:endEdges,faces:endFaces,hidden:{v:[],e:[],f:[]}},selected:raw.selected,deleteEdgeLoop:raw}
test('draft scope requires exact source candidates, all four edges in edge mode, and retains geometry/epoch generation',()=>{
 assert.ok(scope);assert.deepEqual(scope.protectedIds,outer)
 assert.equal(scope.expectedFaces.length,6);assert.equal(scope.expectedEdges.length,12)
 assert.deepEqual(deleteLoopPreviewCommand(scope,live,sequence),{object:'Ring',revision:4,sequence,edgeLoop:{mode:'e',ids:sourceIds,faceSplit:true}})
 for(const changed of [{mode:'v'},{ids:[4,5,6]},{ids:[0,1,2,3]},{ids:[4,5,5,7]},{mesh:{...mesh,deleteEdgeLoopBlock:'blocked'}},
  {mesh:{...mesh,hidden:{e:[2]}}},{mesh:{...mesh,deleteEdgeLoopCandidates:[]}}]){
  assert.equal(deleteLoopEligibility({...live,...changed}),null)
 }
 for(const changed of [{generation:2},{epoch:3},{revision:5},{workspace:'model'}])assert.equal(deleteLoopPreviewCommand(scope,{...live,...changed},sequence),null)
})
test('draft browser preview/current confirmation and raw native receipt; malformed pointers/geometry never accepted',()=>{
 assert.ok(validDeleteLoopPreview(preview,scope,sequence));assert.ok(validDeleteLoopReceipt(reply,scope,preview,sequence))
 assert.equal(deleteLoopCommand(scope,live,preview,sequence,false),null)
 assert.deepEqual(deleteLoopCommand(scope,live,preview,sequence,true),{op:'delete_edge_loop',object:'Ring',data:{mode:'e',ids:sourceIds,faceSplit:true,confirm:true,sequence,proof}})
 assert.deepEqual(cancelDeleteLoopCommand(scope,preview,sequence),{object:'Ring',revision:4,sequence,proof})
 for(const f of [p=>p.proof='guess',p=>p.sequence++,p=>p.removedVertices=[0,1,2,3],p=>p.vertices[0]=[99,0,0],p=>p.outerMap[0][0]=4,p=>p.faces[0]=[0,1,2,4],p=>p.edges[0]=[0,7],p=>p.selected=[1,2]]){
  const r=structuredClone(preview);f(r);assert.equal(validDeleteLoopPreview(r,scope,sequence),false)
 }
 for(const f of [r=>r.revision++,r=>r.mesh.vertices[0][0]+=.1,r=>r.mesh.edges[0]=[0,7],r=>r.mesh.faces[0]=[1,2,3,7],r=>r.selected=[]]){
  const r=structuredClone(reply);f(r);assert.equal(validDeleteLoopReceipt(r,scope,preview,sequence),false)
 }
})
test('draft server proof is separate bounded exact native result, one use, canonical IDs, cancellation and context',()=>{
 const q=createDeleteLoopPreviewProof(),data={mode:'e',ids:[7,4,5,6],faceSplit:true},native={...raw,object:'Ring'}
 const packet=p=>({...data,confirm:true,sequence,proof:p})
 assert.equal(q.consume(current,'Ring',packet(proof)),null)
 const issued=q.issue(current,'Ring',sequence,data,native);assert.match(issued,/^[0-9a-f]{64}$/)
 assert.deepEqual(q.consume(current,'Ring',packet(issued)),{mode:'e',ids:sourceIds,faceSplit:true,confirm:true,expected:raw})
 assert.equal(q.consume(current,'Ring',packet(issued)),null)
 for(const f of [p=>p.sequence++,p=>p.ids=[0,1,2,3],p=>p.proof='0'.repeat(64),p=>p.faceSplit=false,p=>p.confirm=false]){
  const t=q.issue(current,'Ring',sequence,data,native),r=packet(t);f(r)
  assert.equal(q.consume(current,'Ring',r),null);assert.equal(q.consume(current,'Ring',packet(t)),null)
 }
 const t=q.issue(current,'Ring',sequence,data,native);assert.equal(q.cancel(current,'Ring',sequence,t),true)
 assert.equal(q.consume(current,'Ring',packet(t)),null)
 const u=q.issue(current,'Ring',sequence,data,native);q.observeObject('Other')
 assert.equal(q.consume(current,'Ring',packet(u)),null)
 assert.equal(q.issue(current,'Ring',sequence,data,{...native,kind:'COLLAPSE'}),null)
})
test('release routes gate native operation and explicitly enable only valid native X/F3 scope',async()=>{
 const server=await readFile(new URL('../../../server/index.mjs',import.meta.url),'utf8')
 const worker=await readFile(new URL('../../../server/worker.py',import.meta.url),'utf8')
 const app=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
 const native=await readFile(new URL('../../../server/modules/mesh-44/native_delete_loop.py',import.meta.url),'utf8')
 assert.match(server,/MODELER_DISABLE_DELETE_EDGE_LOOP!=='1'/)
 assert.match(server,/deleteEdgeLoopEnabled:deleteLoopEnabled/)
 assert.match(worker,/if op=='delete_edge_loop':/)
 assert.match(native,/bpy.ops.mesh.delete_edgeloop\('EXEC_DEFAULT',use_face_split=True\)/)
 assert.doesNotMatch(native,/bmesh.ops.dissolve_edges|from_pydata/)
 assert.match(app,/delete-loop-ui/)
 assert.match(app,/if\(kind==='edge-loops'\)return openDeleteLoop\(\)/)
 assert.match(app,/add\('delete-edge-loop','删除边循环…'/)
 assert.match(app,/validDeleteLoopReceipt\(r,source,knifeSource.preview,knifeSource.sequence\)/)
})

test('actual App native archive acceptance requires same source object/domain, exact native result and no ABA',async()=>{
 const app=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
 const start=app.indexOf("    if(op==='delete_edge_loop'){"),end=app.indexOf("    if(op==='subdivide_wire'){",start)
 assert.ok(start>=0&&end>start)
 const ref=value=>({value}),args={deleteLoopGeneration:ref(scope.generation),mesh:ref(scope.mesh),vertexGroupDocumentEpoch:ref(scope.epoch),
  name:ref(scope.object),state:ref({revision:scope.revision}),workspace:ref(scope.workspace),display:ref('edit'),mode:ref('e'),
  sel:ref([...scope.ids]),err:ref(''),status:ref(''),validDeleteLoopReceipt}
 const branch=new Function(...Object.keys(args),'op','knifeSource','r',app.slice(start,end)+'\nreturn true')
 const capture={scope,preview,sequence},call=(source=capture,r=reply)=>branch(...Object.values(args),'delete_edge_loop',source,r)
 assert.equal(call(),true)
 for(const [key,value] of [['deleteLoopGeneration',scope.generation+1],['mesh',{...mesh}],['vertexGroupDocumentEpoch',scope.epoch+1],
  ['name','Other'],['state',{revision:5}],['workspace','model'],['display','object'],['mode','v'],['sel',[4,5,6]]]){
  const before=args[key].value;args[key].value=value;assert.equal(call(),false,key);assert.match(args.err.value,/不要重复提交/);args[key].value=before
 }
 const forged=structuredClone(reply);forged.deleteEdgeLoop.vertices[0][0]+=1;assert.equal(call(capture,forged),false)
 assert.equal(call(null),false);assert.equal(call(),true)
 const dialog=app.slice(app.indexOf('<DialogRoot :open="deleteLoopOpen"'),app.indexOf('<DialogRoot v-model:open="weldDialog"'))
 assert.match(dialog,/@update:open="setDeleteLoopDialog"/)
 assert.match(dialog,/:disabled="!deleteLoopCanApply" @click="applyDeleteLoop\(deleteLoopState\)"/)
 assert.match(dialog,/确认才写入存档/);assert.doesNotMatch(dialog,/@submit|type="submit"/)
})
