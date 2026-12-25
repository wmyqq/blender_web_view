import test from 'node:test'
import assert from 'node:assert/strict'
import {captureControlledFixtureIntent,captureControlledMainSource,sameControlledMainSource,fixedKnownFixtureRequest} from '../../../server/modules/ui-30-product-host/controlled-known-fixture-policy.mjs'
import {REQUEST_SCHEMA} from '../../../server/modules/ui-30-object-select/selection-contract.mjs'
const entry='01234567-89ab-cdef-0123-456789abcdef',generation='d'.repeat(32)
const principal={account:'a'.repeat(32),workspace:'b'.repeat(32),session:'c'.repeat(32)}
// Invented descriptor and coordinates; no private archive fingerprint or
// native receipt from any previous run. Neither tests nor leaf mints readiness.
const local=()=>({schema:'UI30_LOCAL_CONTROLLED_FIXTURE_V1',intent:'QUALIFICATION_ONLY',lane:'TRIANGLE_V1',runtime:[5,3,1],buildHash:'6dba84d904e6',sourceSha256:'e'.repeat(64),byteLength:42,entry,revision:0,scene:'Synthetic',layer:'Layer',frame:1,subframe:0,initialFocus:'A',domain:['A','B','C'],selected:['A'],active:'A',action:'SELECT'})
function pub(){
 const g=name=>({name,kind:'MESH',surfaceSource:'ORIGINAL',vertices:[[0,0,0],[1,0,0],[0,1,0]],edges:[[0,1],[1,2],[2,0]],faces:[[0,1,2]],tri:[[0,1,2,0]],matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],hidden:{v:[],e:[],f:[]}})
 const objects=['A','B','C'].map(name=>({name,kind:'MESH',hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true,editable:true,parent:null,count:[3,3,1]}))
 return {version:'5.3.1',buildHash:'6dba84d904e6',scene:'Synthetic',frame:1,timeline:{frame:1,subframe:0},sceneCamera:null,
 layout:[{name:'Layout',screen:'Layout',areas:[{kind:'VIEW_3D'}],view:{localCamera:null,shading:'SOLID',projection:'PERSP'}}],objects,
 objectSelection:{active:'A',selected:['A']},mesh:{...g('A'),editable:true,objectHidden:false,evaluated:null,modifiers:[],modifierInfo:[]},context:[g('B'),g('C')]}
}
const current=()=>({entry,revision:0,mainWorker:{},mainGeneration:generation,writeEpoch:8,publication:pub(),healthy:true,importing:false,peerPending:false,closing:false})
const req=()=>({schema:REQUEST_SCHEMA,revision:0,entry,mainGeneration:generation,session:principal.session,sequence:1,documentEpoch:1,selectionEpoch:1,renderEpoch:1,focusEpoch:1,action:'SELECT',selected:['A'],active:'A',
 view:{workspace:'layout',mode:'OBJECT',rendered:['A','B','C'],selectable:['A','B','C'],local:false,sceneCamera:false,preview:false,tool:'select'}})
test('synthetic intent and source fence accepts exact only; not an admission or broker',()=>{
 const i=captureControlledFixtureIntent(local()),d=current(),a=captureControlledMainSource(d,i)
 assert.ok(i&&a);assert.equal(fixedKnownFixtureRequest(req(),a,principal).action,'SELECT')
 assert.ok(sameControlledMainSource(a,captureControlledMainSource(d,i)));assert.equal(a.publicationRef,d.publication)
 assert.equal(captureControlledMainSource(d,local()),null);assert.equal(fixedKnownFixtureRequest(req(),{...a},principal),null)
 assert.equal(a.projected.archived.active,'A');assert.equal(Object.isFrozen(a.publication),true)
 assert.equal(Object.hasOwn(a,'readiness'),false);assert.equal(Object.hasOwn(a,'sourceQualification'),false)
})
test('local intent rejects generic activation, V2, path, foreign seed/domain, changed build or malformed hash',()=>{
 for(const over of [{intent:'ENABLE_PRODUCT'},{lane:'CONVEX_PLANAR_TRI_QUAD_V1'},{path:'/tmp/foreign.blend'},{selected:['A','B']},{domain:['A','B','D']},{action:'DESELECT'},{runtime:[4,3,2]},{buildHash:'unknown'},{sourceSha256:'wrong'},{revision:1},{initialFocus:'B'},{active:null}]){
  assert.equal(captureControlledFixtureIntent({...local(),...over}),null)
 }
})
test('pre-route refusal of every unsupported action/seed/scope before any possible pin dispatch',()=>{
 const a=captureControlledMainSource(current(),captureControlledFixtureIntent(local()))
 const mutations=[r=>r.action='DESELECT',r=>r.action='INVERT',r=>r.selected=[],r=>r.selected=['A','B','C'],r=>r.selected=['B'],r=>r.active=null,r=>r.active='B',
  r=>r.session='f'.repeat(32),r=>r.revision++,r=>r.mainGeneration='f'.repeat(32),r=>r.view.local=true,r=>r.view.rendered=['B','A','C'],r=>r.view.rendered=['A','B'],
  r=>r.sourceSha256='f'.repeat(64)]
 for(const mutate of mutations){const r=req();mutate(r);assert.equal(fixedKnownFixtureRequest(r,a,principal),null)}
 let getter=0;const fake={...principal,get session(){getter++;return principal.session}}
 assert.equal(fixedKnownFixtureRequest(req(),a,fake),null);assert.equal(getter,0)
})
test('same-source exact worker/entry/revision/epoch/publication refs and actual content required',()=>{
 const i=captureControlledFixtureIntent(local()),d=current(),a=captureControlledMainSource(d,i)
 for(const override of [{mainWorker:{}},{writeEpoch:9},{publication:structuredClone(d.publication)}]){
  const fresh=captureControlledMainSource({...d,...override},i);assert.ok(fresh);assert.equal(sameControlledMainSource(a,fresh),false)
 }
 for(const override of [{revision:1},{healthy:false},{importing:true},{peerPending:true},{closing:true}]){
  assert.equal(captureControlledMainSource({...d,...override},i),null)
 }
 d.publication.mesh.vertices[0][0]=-.25
 assert.equal(sameControlledMainSource(a,captureControlledMainSource(d,i)),false)
 let getter=0;const fake={...d,get publication(){getter++;return d.publication}}
 assert.equal(captureControlledMainSource(fake,i),null);assert.equal(getter,0)
})
test('archived focus/selection, domain, scene, frame and actual public triangle source mismatch refuse',()=>{
 const i=captureControlledFixtureIntent(local())
 for(const mutate of [p=>p.objectSelection.active='B',p=>p.objectSelection.selected=['A','B'],p=>p.scene='Other',p=>p.timeline.subframe=.5,
  p=>p.mesh.tri[0]=[2,1,0,0],p=>p.context[0].surfaceSource='EVALUATED',p=>p.objects[0].viewportHidden=true]){
  const d=current();mutate(d.publication);assert.equal(captureControlledMainSource(d,i),null)
 }
})
