import test from 'node:test'
import assert from 'node:assert/strict'
import {createBeautifyPublicProjectionDraft} from '../../../server/modules/mesh-beautify-faces/beautify-public-projection-draft.mjs'
// Entirely authored synthetic structural rows; no native data replay or
// algorithm. These are independent mock input/output triangles solely to
// exercise exact indexed projection and one-use DTO semantics.
const cp=x=>structuredClone(x)
const scalar=x=>{const a=Buffer.alloc(4),b=Buffer.alloc(8);a.writeFloatLE(x);b.writeDoubleLE(x);return{f32:a.toString('hex'),f64:b.toString('hex')}}
const points=[[10,12,5],[15,12,5],[14,16,5],[10,15,5]]
const baseEdges=[[0,1],[1,2],[2,3],[3,0]],beforeFaces=[[0,1,2],[0,2,3]],afterFaces=[[3,0,1],[1,2,3]]
const edgeKey=e=>[...e].sort((a,b)=>a-b).join(':')
const rows=(faces,diagonal)=>{
 const edges=[...baseEdges.map(cp),diagonal],idx=new Map(edges.map((e,i)=>[edgeKey(e),i]))
 return{name:'SyntheticMesh',vertices:points.map(v=>({co:v.map(scalar),hide:false,select:true})),
  edges:edges.map(v=>({v,hide:false,select:true})),faces:faces.map((v,i)=>({v,hide:false,select:true,loopStart:3*i,loopTotal:3})),
  loops:faces.flatMap(v=>v.map((x,j)=>[x,idx.get(edgeKey([x,v[(j+1)%3]]))])),triangles:faces.map((v,i)=>[...v,i])}
}
const publicRows=m=>({count:[4,5,2],vertices:cp(points),edges:m.edges.map(e=>cp(e.v)),faces:m.faces.map(f=>cp(f.v)),hidden:{v:[],e:[],f:[]},tri:cp(m.triangles)})
function fixture(changed=true){
 const b=rows(beforeFaces.map(cp),[0,2]),a=changed?rows(afterFaces.map(cp),[1,3]):cp(b)
 const request={mode:'f',ids:[0,1],activeFace:1,angle:'DEFAULT_180'},object='SyntheticPanel',mesh='SyntheticMesh'
 const sourceDigest='1'.repeat(64),ownerDigest='2'.repeat(64),archive='3'.repeat(64),candidate=changed?'4'.repeat(64):null
 const dom={v:[0,1,2,3],e:[0,1,2,3,4],f:[0,1]}
 const active=changed?0:1,history=changed?[]:[['f',1]]
 const editAfter={verts:a.vertices.map((v,id)=>({...cp(v),id})),edges:a.edges.map((v,id)=>({...cp(v),id})),faces:a.faces.map((v,id)=>({...cp(v),id})),activeFace:active,selectHistory:cp(history)}
 const storedSelection={activeFace:active,domains:cp(dom),history:cp(history)}
 const pair={sourceFaces:[0,1],vertices:[0,1,2,3],oldDiagonal:[0,2],actualDiagonal:changed?[1,3]:[0,2],changed,
  oldFaceKeys:cp(beforeFaces),newFaceKeys:changed?[[0,1,3],[1,2,3]]:cp(beforeFaces)}
 const certificate={schema:changed?'BEAUTIFY_STOCK_CERT_V1':'BEAUTIFY_IN_MEMORY_ONLY_V1',object,mesh,sourceDigest,sourceArchiveSha256:archive,runtime:'5.3.1/6dba84d904e6',
  request:cp(request),counts:[4,5,2,6],pairs:[pair],changedPairs:changed?1:0,wouldWrite:changed,nativeStatus:['FINISHED'],selectedDomains:cp(dom),
  nativeEditAfter:{domains:cp(dom),activeFace:active,history:cp(history)},afterDigest:changed?'5'.repeat(64):sourceDigest,publicationAuthorized:false}
 const after=publicRows(a),w=changed?{mesh,verticesRaw:a.vertices.map(v=>cp(v.co)),edges:cp(after.edges),faces:cp(after.faces),loops:cp(a.loops),triangles:cp(after.tri),
  pairs:[{beforeFaces:[0,1],oldEdge:[0,2],newEdge:[1,3],afterFaces:[0,1]}],storedSelection:cp(storedSelection),ownershipDigest:ownerDigest}:null
 return {object,revision:3,sequence:1,nativeVersion:'5.3.1',buildHash:'6dba84d904e6',request,sourceDigest,ownershipDigest:ownerDigest,sourceArchiveSha256:archive,candidateArchiveSha256:candidate,
  disposition:changed?'PRIVATE_CANDIDATE_VERIFIED':'DISCARDED_NO_WRITE',certificate,beforeRaw:b,afterRaw:a,editAfter,beforeTopology:publicRows(b),afterTopology:after,
  actualIndexedWitness:w,storedSelection}
}
function projection(x){const p=createBeautifyPublicProjectionDraft({qualified:()=>true});const d=p.prepare(x);return d?p.finalize(d,x.certificate.wouldWrite?'f'.repeat(64):null):null}
test('default projection refuses all synthetic unqualified shapes',()=>{
 const x=fixture();assert.equal(createBeautifyPublicProjectionDraft().prepare(x),null)
 for(const v of [()=>false,()=>1,null])assert.equal(createBeautifyPublicProjectionDraft({qualified:v}).prepare(x),null)
})
test('synthetic exact indexed private rows project without tessellation; no private archive data in result',()=>{
 const x=fixture(),p=projection(x);assert.ok(p);assert.equal(p.changed,true);assert.equal(p.nativeStatus,'FINISHED')
 assert.deepEqual(p.afterTopology.faces,afterFaces);assert.deepEqual(p.pairs,[{beforeFaces:[0,1],oldEdge:[0,2],newEdge:[1,3],afterFaces}])
 assert.notDeepEqual(p.afterTopology.faces,x.certificate.pairs[0].newFaceKeys)
 assert.deepEqual(p.selectedAfter,[0,1]);assert.equal(p.activeAfter,0);assert.deepEqual(p.historyAfter,[])
 assert.equal(Object.hasOwn(p,'candidateArchiveSha256'),false);assert.equal(Object.hasOwn(p,'beforeRaw'),false)
})
test('synthetic no-write route terminal null proof with separate in-memory schema only',()=>{
 const x=fixture(false),p=projection(x);assert.ok(p);assert.equal(p.changed,false);assert.equal(p.proof,null);assert.deepEqual(p.pairs,[])
 assert.deepEqual(p.afterTopology,x.beforeTopology);assert.equal(p.activeAfter,1);assert.deepEqual(p.historyAfter,[1])
 for(const mutate of [y=>y.certificate.schema='BEAUTIFY_STOCK_CERT_V1',y=>y.candidateArchiveSha256='6'.repeat(64),y=>y.actualIndexedWitness={},y=>y.storedSelection.activeFace=0]){
  const y=fixture(false);mutate(y);assert.equal(projection(y),null)
 }
})
test('synthetic alternate winding/index/UV/selection/owner/candidate evidence mismatches reject',()=>{
 for(const mutate of [
  x=>x.afterTopology.faces.reverse(),x=>x.afterTopology.tri.reverse(),x=>x.afterRaw.loops[0][1]=99,
  x=>x.afterRaw.vertices[0].co[0].f64='000000000000f03f',x=>x.editAfter.faces[0].v.reverse(),x=>x.editAfter.faces[0].select=false,
  x=>x.certificate.nativeEditAfter.activeFace=1,x=>x.storedSelection.history=[['f',0]],x=>x.actualIndexedWitness.faces.reverse(),
  x=>x.actualIndexedWitness.pairs[0].afterFaces=[1,0],x=>x.actualIndexedWitness.ownershipDigest='7'.repeat(64),x=>x.candidateArchiveSha256=null,
  x=>x.certificate.schema='BEAUTIFY_IN_MEMORY_ONLY_V1',x=>x.certificate.publicationAuthorized=true,x=>x.certificate.nativeStatus=['CANCELLED']
 ]){const x=fixture();mutate(x);assert.equal(projection(x),null)}
})
test('synthetic projection prepare/finalize one-use scoped object, cannot mint proof by cloning',()=>{
 const p=createBeautifyPublicProjectionDraft({qualified:()=>true}),d=p.prepare(fixture());assert.ok(d);assert.equal(Object.hasOwn(d,'proof'),false)
 assert.equal(p.finalize(cp(d),'a'.repeat(64)),null);assert.equal(p.finalize(d,null),null);assert.equal(p.finalize(d,'a'.repeat(64)),null)
 const fresh=p.prepare(fixture());assert.ok(p.finalize(fresh,'a'.repeat(64)));assert.equal(p.finalize(fresh,'a'.repeat(64)),null)
})
