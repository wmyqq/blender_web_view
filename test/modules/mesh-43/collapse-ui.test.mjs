import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {collapseEligibility,sameCollapseScope,collapsePreviewCommand,validCollapsePreview,collapseCommand,cancelCollapseCommand,validCollapseReceipt} from '../../../src/modules/mesh-43/collapse-ui.mjs'
// Synthetic certificate unit test, NOT Blender evidence. The separate native
// oracle/HTTP test will verify real topology and selection after native execution.
const mesh={name:'Wires',collapseWireBlock:null,vertices:[[.1,0,0],[1.234567,0,0],[5.3,0,0],[12,0,0],[16,0,0],[30,0,0],[32,0,0],[40,0,0]].map(p=>p.map(x=>Number(Math.fround(x).toFixed(7)))),
 edges:[[0,1],[1,2],[3,4],[5,6]],faces:[],hidden:{v:[],e:[],f:[]},count:[8,4,0]}
const live={enabled:true,mesh,object:mesh.name,revision:3,epoch:1,workspace:'layout',generation:1,mode:'v',ids:[4,2,1,0,3]}
const scope=collapseEligibility(live),seq=8
const rows=[{source:[0,1,2],vertex:4,co:[Math.fround(2.55),0,0]},{source:[3,4],vertex:1,co:[14,0,0]}]
const core={kind:'COLLAPSE',sourceIds:[0,1,2,3,4],components:rows,selected:[1,4],
 before:[8,4,0],after:[5,1,0],moves:rows.flatMap(r=>r.source.map(i=>[mesh.vertices[i].map(Math.fround),r.co]))}
const preview={...core,object:mesh.name,revision:3,sequence:seq,proof:'ab'.repeat(32)}
const reply={revision:4,mesh:{...mesh,count:[5,1,0],vertices:[mesh.vertices[5],rows[1].co,mesh.vertices[6],mesh.vertices[7],rows[0].co.map(x=>Number(x.toFixed(7)))],edges:[[0,2]]},
 selected:[1,4],collapseWire:core}
test('draft cert scope: whole independent loose wire paths only; partial, branch, loop, hide and stale capability refused',()=>{
 assert.ok(scope);assert.deepEqual(scope.components,[[0,1,2],[3,4]])
 assert.deepEqual(scope.protectedIds,[5,6,7]);assert.deepEqual(scope.after,[5,1,0])
 assert.deepEqual(collapsePreviewCommand(scope,live,seq),{object:'Wires',revision:3,sequence:seq,collapse:{mode:'v',ids:[0,1,2,3,4]}})
 for(const state of [{enabled:false},{mode:'e'},{ids:[0,1]},{ids:[0,1,2,7]},{ids:[0,0]},{ids:[99,1]},{mesh:{...mesh,collapseWireBlock:'no'}},
  {mesh:{...mesh,hidden:{v:[],e:[2],f:[]}}},{mesh:{...mesh,faces:[[0,1,2]]}},{mesh:{...mesh,edges:[...mesh.edges,[1,7]]}},
  {mesh:{...mesh,edges:[...mesh.edges,[0,2]]}}]){
  assert.equal(collapseEligibility({...live,...state}),null)
 }
 for(const state of [{revision:4},{epoch:2},{generation:2},{workspace:'model'},{mesh:{...mesh}}])assert.equal(collapsePreviewCommand(scope,{...live,...state},seq),null)
 assert.equal(sameCollapseScope(scope,collapseEligibility({...live,ids:[0,1,2,3,4]})),false)
 const overlap=structuredClone(mesh);overlap.vertices[3]=[2,0,0];overlap.vertices[4]=[6,0,0]
 assert.equal(collapseEligibility({...live,mesh:overlap}),null)
 assert.ok(collapseEligibility({...live,ids:[0,1,2]}))
})
test('draft explicit confirmation requires exact source/revision/sequence/native component receipt; no Collapse aliases',()=>{
 assert.ok(validCollapsePreview(preview,scope,seq))
 assert.deepEqual(cancelCollapseCommand(scope,preview,seq),{object:'Wires',revision:3,sequence:seq,proof:preview.proof})
 assert.equal(collapseCommand(scope,live,preview,seq,false),null)
 assert.equal(collapseCommand(scope,live,null,seq,true),null)
 assert.deepEqual(collapseCommand(scope,live,preview,seq,true),{op:'collapse_wire',object:'Wires',data:{mode:'v',ids:[0,1,2,3,4],confirm:true,sequence:seq,proof:preview.proof,preview:rows.map(r=>({source:r.source,co:r.co}))}})
 for(const change of [p=>p.revision++,p=>p.sequence++,p=>delete p.proof,p=>p.proof='guess',p=>p.kind='CENTER',p=>p.components[1].source=[2,4],p=>p.components[1].co=[1,0,0],
  p=>p.components[1].vertex=p.components[0].vertex,p=>p.selected=[0,1],p=>p.moves[0][1]=[99,0,0],p=>p.after=[4,1,0]]){
  const p=structuredClone(preview);change(p);assert.equal(validCollapsePreview(p,scope,seq),false)
  assert.equal(collapseCommand(scope,live,p,seq,true),null)
 }
})
test('draft archive receipt accepts exact native-selected component coordinate/identity and protected geometry only',()=>{
 assert.ok(validCollapseReceipt(reply,scope,preview,seq))
 for(const change of [r=>r.revision++,r=>r.selected.reverse(),r=>r.mesh.vertices[0]=[31,0,0],r=>r.mesh.edges[0]=[1,2],r=>r.mesh.faces=[[0,2,4]],
  r=>r.mesh.vertices[4]=[3,0,0],r=>r.mesh.vertices[4][0]+=1e-6,r=>r.collapseWire.components[0].co=[3,0,0],r=>r.collapseWire.selected=[1,2]]){
  const r=structuredClone(reply);change(r);assert.equal(validCollapseReceipt(r,scope,preview,seq),false)
 }
})
test('release Vue integration: server defaults on, explicit opt-out fails closed, separate from legacy merge target',async()=>{
 const app=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
 const menu=await readFile(new URL('../../../src/modules/ui-merge-menu/merge-menu.mjs',import.meta.url),'utf8')
 assert.match(app,/collapseWireEnabled===true/)
 assert.match(app,/preview-collapse/)
 assert.match(app,/cancel-collapse/)
 assert.match(app,/validCollapseReceipt\(r,source,knifeSource\.preview,knifeSource\.sequence\)/)
 const server=await readFile(new URL('../../../server/index.mjs',import.meta.url),'utf8')
 assert.match(server,/collapseWireEnabled:collapseEnabled/)
 assert.match(server,/const collapseEnabled=process\.env\.MODELER_DISABLE_COLLAPSE!=='1'/)
 assert.equal([...server.matchAll(/if\(!collapseEnabled/g)].length,3)
 assert.match(menu,/row.kind!=='COLLAPSE'/)
 const worker=await readFile(new URL('../../../server/worker.py',import.meta.url),'utf8')
 assert.match(worker,/if op=='collapse_wire':/)
 assert.match(worker,/if op == 'preview_collapse':/)
 const integration=await readFile(new URL('collapse-http.test.mjs',import.meta.url),'utf8')
 assert.doesNotMatch(integration,/skip:|MODELER_RUN_DRAFT_COLLAPSE/)
 assert.match(integration,/assert.equal\(input.collapseWireEnabled,false\)/)
})

test('actual App edit receipt branch refuses changed scope, invalid native result and stale ABA before accepting archive',async()=>{
 const app=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
 const start=app.indexOf("    if(op==='collapse_wire'){"),end=app.indexOf("    if(op==='delete_edge_loop'){",start)
 assert.ok(start>=0&&end>start)
 const branch=app.slice(start,end)
 const ref=value=>({value})
 const args={collapseGeneration:ref(scope.generation),mesh:ref(scope.mesh),vertexGroupDocumentEpoch:ref(scope.epoch),
  name:ref(scope.object),state:ref({revision:scope.revision}),workspace:ref(scope.workspace),display:ref('edit'),mode:ref('v'),
  sel:ref([...scope.ids]),err:ref(''),status:ref(''),validCollapseReceipt}
 const check=new Function(...Object.keys(args),'op','knifeSource','r',branch+'\nreturn true')
 const capture={scope,preview,sequence:seq}
 const call=(source=capture,r=reply)=>check(...Object.values(args),'collapse_wire',source,r)
 assert.equal(call(),true)
 for(const [key,value] of [['collapseGeneration',scope.generation+1],['mesh',{...mesh}],['vertexGroupDocumentEpoch',scope.epoch+1],
  ['name','Other'],['state',{revision:4}],['workspace','model'],['display','object'],['mode','e'],['sel',[0,1]]]){
  const before=args[key].value;args[key].value=value
  assert.equal(call(),false,key);assert.match(args.err.value,/不要重复提交/);args[key].value=before
 }
 const forged=structuredClone(reply);forged.collapseWire.components[0].co[0]+=1
 assert.equal(call(capture,forged),false)
 assert.equal(call(null),false)
 assert.equal(call(),true)
 // The actual controlled Reka dialog is confirm-only: no submit handler,
 // Apply disabled until trusted preview, close maps to cancellation.
 const dialog=app.slice(app.indexOf('<DialogRoot :open="collapseOpen"'),app.indexOf('<DialogRoot :open="deleteLoopOpen"'))
 assert.match(dialog,/@update:open="setCollapseDialog"/)
 assert.match(dialog,/:disabled="!collapseCanApply" @click="applyCollapse\(collapseState\)"/)
 assert.match(dialog,/确认才写入存档/)
 assert.doesNotMatch(dialog,/@submit|type="submit"/)
})
