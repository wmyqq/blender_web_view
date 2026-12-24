import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {captureWireScope,wireEligibility,sameWireScope,wirePreviewCommand,validWirePreview,wireCommand,validWireReceipt,wireOverlay} from '../../../src/modules/mesh-45-46/wire-proof-ui.mjs'
const mesh={name:'Wires',vertices:[[0,0,0],[2,0,0],[5,0,0],[7,0,0]],edges:[[0,1],[2,3]],faces:[],count:[4,2,0],hidden:{v:[],e:[],f:[]},
 subdivideWireBlock:null,subdivideWireCandidates:[0,1],extrudeVertexBlock:null,extrudeVertexCandidates:[0,1,2,3]}
const base={enabled:true,mesh,object:'Wires',revision:4,epoch:1,generation:2,workspace:'layout',ids:[0]}
const liveS={...base,mode:'e'},liveV={...base,mode:'v',axis:'Y',distance:'-.75'}
const scopeS=wireEligibility('subdivide',liveS),scopeV=wireEligibility('extrude',liveV),sequence=7,proof='ab'.repeat(32)
const nativeS={kind:'SUBDIVIDE_WIRE',sourceIds:[0],cuts:1,smoothness:0,before:[4,2,0],after:[5,3,0],
 vertices:[...mesh.vertices,[1,0,0]],edges:[[0,4],[2,3],[1,4]],outerMap:[[0,0],[1,1],[2,2],[3,3]],
 splits:[{source:0,vertex:4,co:[1,0,0],edges:[[0,4],[1,4]]}],selected:[0,2],selectedDomains:{v:[0,1,4],e:[0,2],f:[]}}
const nativeV={kind:'EXTRUDE_VERTEX',sourceIds:[0],axis:'Y',distance:-.75,before:[4,2,0],after:[5,3,0],
 vertices:[...mesh.vertices,[0,-.75,0]],edges:[[0,1],[2,3],[0,4]],outerMap:[[0,0],[1,1],[2,2],[3,3]],newVertex:4,newCo:[0,-.75,0],newEdge:[0,4],
 selected:[4],selectedDomains:{v:[4],e:[],f:[]}}
const wrap=r=>({...r,object:'Wires',revision:4,sequence,proof})
const previewS=wrap(nativeS),previewV=wrap(nativeV)
const reply=(kind,r)=>({revision:5,mesh:{name:'Wires',count:r.after,vertices:r.vertices,edges:r.edges,faces:[],hidden:{v:[],e:[],f:[]}},
 selected:r.selected,[kind==='subdivide'?'subdivideWire':'extrudeVertex']:r})
test('wire scope is explicit native capability + current bare selection + fixed cut or valid signed local axis',()=>{
 assert.ok(scopeS);assert.ok(scopeV)
 for(const kind of ['subdivide','extrude']){
  const l=kind==='subdivide'?liveS:liveV
  for(const x of [{enabled:false},{mode:'f'},{ids:[]},{ids:[0,0]},{object:'Other'},{revision:-1},
    {mesh:{...mesh,faces:[[0,1,2]]}},{mesh:{...mesh,hidden:{e:[1]}}},{mesh:{...mesh,vertices:[[NaN,0,0],...mesh.vertices.slice(1)]}}])
   assert.equal(captureWireScope(kind,{...l,...x}),null)
 }
 for(const change of [{axis:'WORLD_X'},{axis:'XY'},{distance:'0'},{distance:'NaN'},{distance:'1/2'},{distance:'1001'},{distance:''},{ids:[0,1]}])
  assert.equal(wireEligibility('extrude',{...liveV,...change}),null)
 assert.equal(wireEligibility('subdivide',{...liveS,mesh:{...mesh,subdivideWireCandidates:[]}}),null)
 assert.equal(wireEligibility('extrude',{...liveV,mesh:{...mesh,extrudeVertexBlock:'hidden'}}),null)
 assert.deepEqual(wirePreviewCommand(scopeS,liveS,sequence),{object:'Wires',revision:4,sequence,subdivide:{mode:'e',ids:[0],cuts:1,smoothness:0}})
 assert.deepEqual(wirePreviewCommand(scopeV,liveV,sequence),{object:'Wires',revision:4,sequence,extrudeVertex:{mode:'v',ids:[0],axis:'Y',distance:-.75}})
 assert.equal(wirePreviewCommand(scopeV,{...liveV,distance:'-.5'},sequence),null)
 assert.equal(sameWireScope(scopeS,wireEligibility('subdivide',{...liveS,generation:3})),false)
})
test('native proof payload validates all protected points/edges, exact split/moved point and selection; no synthetic success',()=>{
 for(const [kind,s,l,p,r]of [['subdivide',scopeS,liveS,previewS,nativeS],['extrude',scopeV,liveV,previewV,nativeV]]){
  assert.ok(validWirePreview(p,s,sequence));assert.ok(validWireReceipt(reply(kind,r),s,p,sequence));assert.equal(wireCommand(s,l,p,sequence,false),null)
  assert.equal(wireCommand(s,l,p,sequence,true).op,kind==='subdivide'?'subdivide_wire':'extrude_vertex_wire')
  for(const mutate of [x=>x.sequence++,x=>x.proof='false',x=>x.vertices[0][0]+=1,x=>x.edges[0]=[0,0],x=>x.outerMap[0]=[0,1],x=>x.selected=[],x=>x.vertices[4]=[50,0,0]]){
   const x=structuredClone(p);mutate(x);assert.equal(validWirePreview(x,s,sequence),false)
  }
  for(const mutate of [x=>x.revision++,x=>x.mesh.name='Other',x=>x.mesh.vertices[0][0]+=1,x=>x.mesh.edges[0]=[0,0],x=>x.selected=[]]){
   const x=structuredClone(reply(kind,r));mutate(x);assert.equal(validWireReceipt(x,s,p,sequence),false)
  }
  // A different raw native coordinate, even if the display rounding might
  // match, is not accepted as the exact server preview's native receipt.
  const x=structuredClone(reply(kind,r));const rr=x[kind==='subdivide'?'subdivideWire':'extrudeVertex'];rr.vertices[4][1]+=1e-8
  if(kind==='extrude')rr.newCo=[...rr.vertices[4]];else rr.splits[0].co=[...rr.vertices[4]]
  assert.equal(validWireReceipt(x,s,p,sequence),false)
  const overlay=wireOverlay(p);assert.equal(overlay.object,'Wires');assert.equal(overlay.resultEdges.length,kind==='subdivide'?2:1)
 }
 assert.equal(wireCommand(null,liveS,previewS,sequence,true),null)
})
test('actual App edit receipt branches reject stale scope/epoch/generation or forged native topology before accepting archive',async()=>{
 const app=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),ref=value=>({value})
 for(const [kind,op,generation,s,p,r,end]of [['subdivide','subdivide_wire','subdivideWireGeneration',scopeS,previewS,nativeS,"    if(op==='extrude_vertex_wire'){"],
   ['extrude','extrude_vertex_wire','extrudeVertexGeneration',scopeV,previewV,nativeV,"    if(op==='spin_wire'){"]]){
  const a=app.indexOf("    if(op==='"+op+"'){"),b=app.indexOf(end,a);assert.ok(a>=0&&b>a)
  const args={[generation]:ref(s.generation),mesh:ref(s.mesh),vertexGroupDocumentEpoch:ref(s.epoch),name:ref(s.object),state:ref({revision:s.revision}),
   workspace:ref(s.workspace),display:ref('edit'),mode:ref(s.mode),sel:ref([...s.ids]),err:ref(''),status:ref(''),validWireReceipt}
  const fn=new Function(...Object.keys(args),'op','knifeSource','r',app.slice(a,b)+'\nreturn true'),capture={scope:s,preview:p,sequence}
  const call=(source=capture,response=reply(kind,r))=>fn(...Object.values(args),op,source,response)
  assert.equal(call(),true)
  for(const [k,v]of [[generation,s.generation+1],['mesh',{...mesh}],['vertexGroupDocumentEpoch',s.epoch+1],['name','Other'],['state',{revision:5}],['workspace','model'],['display','object'],['mode','f'],['sel',[1]]]){
   const before=args[k].value;args[k].value=v;assert.equal(call(),false,k);assert.match(args.err.value,/不要重复提交/);args[k].value=before
  }
  const x=structuredClone(reply(kind,r));x.mesh.vertices[0][0]=99;assert.equal(call(capture,x),false);assert.equal(call(null),false)
 }
 const d=app.slice(app.indexOf('<DialogRoot :open="extrudeVertexOpen"'),app.indexOf('<DialogRoot v-model:open="weldDialog"'))
 assert.match(d,/@click="previewExtrudeVertex"/);assert.match(d,/:disabled="!extrudeVertexCanApply" @click="applyExtrudeVertex\(extrudeVertexState\)"/)
 assert.doesNotMatch(d,/@submit|type="submit"/)
})
