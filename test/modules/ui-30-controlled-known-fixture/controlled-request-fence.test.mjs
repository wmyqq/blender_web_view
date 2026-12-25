import test from 'node:test'
import assert from 'node:assert/strict'
import {captureControlledFixtureIntent,captureControlledMainSource,sameControlledMainSource,fixedKnownFixtureRequest} from '../../../server/modules/ui-30-product-host/controlled-known-fixture-policy.mjs'
import {REQUEST_SCHEMA,childRequest} from '../../../server/modules/ui-30-object-select/selection-contract.mjs'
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
import {createControlledRequestKernel,controlledRequestDisabledBroker} from '../../../server/modules/ui-30-product-host/controlled-request-fence.mjs'
function synthetic({unreaped=false,releaseFalse=false,pinDeferred=null}={}){
 const d=current(),intent=captureControlledFixtureIntent(local()),s=captureControlledMainSource(d,intent),controller=new AbortController(),alive=new AbortController(),calls=[]
 const q=Object.freeze({schema:'UI30_ARCHIVE_SOURCE_V1',revision:0,entry,mainGeneration:generation,writeEpoch:8,sourceSha256:intent.sourceSha256,scene:intent.scene,layer:intent.layer,frame:intent.frame,subframe:intent.subframe,workspace:'Layout',screen:'Layout',runtime:Object.freeze([5,3,1]),buildHash:'6dba84d904e6',originalArchiveOnly:true,completeInventory:true,noExternalResources:true})
 const archivePath='/synthetic/private/'+entry+'.blend',pin=Object.freeze({path:archivePath,entry,revision:0,sourceSha256:intent.sourceSha256,mainGeneration:generation,writeEpoch:8}),lease={}
 const st={blocked:false,retired:false,active:false};let derived=null,admissionRetires=0,transportAbort=0
 const transport={status:()=>({...st}),async pinArchive(desc,signal){calls.push('pin');assert.deepEqual(desc,pin);assert.notEqual(signal,controller.signal);derived=signal;st.active=st.blocked=true;signal.addEventListener('abort',()=>{transportAbort++;st.retired=true;st.blocked=true});if(pinDeferred)await pinDeferred;return lease},async inspectPin(l,sig){calls.push('inspect');assert.equal(l,lease);assert.equal(sig,derived);return {syntheticPin:true}},startChild(spec){calls.push(spec.request.role);assert.equal(spec.lease,lease);assert.equal(spec.signal,derived);const result={syntheticUnverifiedReceipt:spec.request.role};return {generation:{},result:Promise.resolve(result),reaped:Promise.resolve(!unreaped),abort:()=>{calls.push('abort');st.retired=true}}},async releasePin(l){calls.push('release');assert.equal(l,lease);if(releaseFalse)return false;st.active=st.blocked=false;return true}}
 const admitted={source:s,qualification:q,archivePath,transport},kernel=createControlledRequestKernel({admitted,readLiveSource:()=>captureControlledMainSource(d,intent),lifetimeSignal:alive.signal,retireAdmission:()=>{admissionRetires++;alive.abort()}})
 const descriptor={...principal,entry,revision:0,mainWorker:d.mainWorker,mainGeneration:generation,writeEpoch:d.writeEpoch,publication:d.publication}
 const begin=()=>{assert.equal(kernel.allowPublicScope(),true);assert.equal(kernel.qualificationFor(descriptor),q);const k=kernel.reserve(req(),principal);assert.ok(k);return k}
 const spec=(role,override={})=>({lease,signal:controller.signal,nonce:role==='OBSERVE'?'1'.repeat(32):'2'.repeat(32),request:childRequest(role,role==='OBSERVE'?'3'.repeat(32):'4'.repeat(32),'5'.repeat(32),intent.sourceSha256,fixedKnownFixtureRequest(req(),s,principal)),...override})
 return {d,s,q,kernel,controller,alive,calls,st,descriptor,lease,pin,begin,spec,retireCount:()=>admissionRetires,transportAborts:()=>transportAbort}
}
test('synthetic core never mints enabled broker, rejects plain forged source/qualification before any transport',()=>{
 const x=synthetic(),b=controlledRequestDisabledBroker();assert.equal(Object.hasOwn(x.kernel,'readiness'),false);assert.equal(Object.hasOwn(x.kernel,'capability'),false);assert.equal(b.readiness().sandboxActuallyVerified,false);assert.equal(b.qualification({}),null)
 const bad={source:{...x.s},qualification:x.q,archivePath:x.pin.path,transport:{status:()=>({blocked:false,active:false,retired:false}),pinArchive(){throw Error('should not run')},inspectPin(){},startChild(){},releasePin(){}}};let read=0
 assert.throws(()=>createControlledRequestKernel({admitted:bad,readLiveSource:()=>{read++;return x.s},lifetimeSignal:x.alive.signal,retireAdmission(){}}),/CONTROLLED_ADMISSION_SHAPE/);assert.equal(read,0)
})
test('all unsupported action/seed/view/owner never reserve/pin/CANARY or poison live owner',async()=>{
 const x=synthetic(),k=x.kernel;assert.equal(k.qualificationFor(x.descriptor),x.q)
 const bad=[{action:'INVERT'},{action:'DESELECT'},{selected:[]},{selected:['A','B','C']},{selected:['B']},{active:null},{active:'B'},{session:'8'.repeat(32)},{entry:'c'.repeat(36)},{mainGeneration:'3'.repeat(32)},{revision:1},{view:{...req().view,rendered:['A','B'],selectable:['A','B']}}]
 for(const d of bad)assert.equal(k.reserve({...req(),...d},principal),null)
 assert.equal(k.reserve(req(),{...principal,session:'9'.repeat(32)}),null);assert.equal(k.qualificationFor({...x.descriptor,session:'9'.repeat(32)}),null)
 await assert.rejects(k.pinArchive(x.pin,x.controller.signal),/CONTROLLED_PIN_REFUSED/);assert.deepEqual(x.calls,[]);assert.equal(k.privateStatus().retired,false);assert.ok(k.reserve(req(),principal))
})
test('one fixed reserve, own durable blocked lease, exact ticket scope reentry through successful final release and no replay',async()=>{
 const x=synthetic(),k=x.kernel,tk=x.begin();assert.equal(k.allowPublicScope(),false);assert.equal(k.qualificationFor(x.descriptor),null);assert.equal(k.qualificationFor(x.descriptor,{}),null);assert.equal(k.qualificationFor(x.descriptor,tk),x.q);assert.equal(k.reserve(req(),principal),null);assert.equal(k.finish({}),false)
 await assert.rejects(k.pinArchive({...x.pin,writeEpoch:9},x.controller.signal),/CONTROLLED_PIN_REFUSED/);assert.deepEqual(x.calls,[])
 const l=await k.pinArchive(x.pin,x.controller.signal);assert.equal(l,x.lease);assert.equal(x.st.blocked,true);assert.equal(k.available(),true);assert.equal(k.qualificationFor(x.descriptor,tk),x.q);assert.equal(k.qualificationFor(x.descriptor),null);assert.equal(k.allowPublicScope(),false)
 assert.deepEqual(await k.inspectPin(l,x.controller.signal),{syntheticPin:true});const o=k.startChild(x.spec('OBSERVE'));assert.deepEqual(await o.result,{syntheticUnverifiedReceipt:'OBSERVE'});assert.equal(await o.reaped,true);assert.equal(k.qualificationFor(x.descriptor,tk),x.q)
 const a=k.startChild(x.spec('ACT'));assert.deepEqual(await a.result,{syntheticUnverifiedReceipt:'ACT'});assert.equal(await a.reaped,true);assert.equal(await k.releasePin(l),true);assert.equal(x.st.blocked,false);assert.equal(k.qualificationFor(x.descriptor,tk),x.q)
 assert.equal(k.finish(tk),true);assert.equal(k.privateStatus().consumed,true);assert.equal(k.privateStatus().retired,true);assert.equal(k.available(),false);assert.equal(k.reserve({...req(),sequence:2},principal),null);assert.equal(k.qualificationFor(x.descriptor),null);await assert.rejects(k.pinArchive(x.pin,x.controller.signal));assert.deepEqual(x.calls,['pin','inspect','OBSERVE','ACT','release']);assert.equal(x.retireCount(),1);assert.equal(x.transportAborts(),0)
})
test('foreign active/unknown durable marker is never mistaken for own lease',()=>{
 for(const state of [{blocked:true,active:false,retired:false},{blocked:true,active:true,retired:false},{blocked:true,active:false,retired:true},{blocked:false,active:true,retired:false}]){const x=synthetic();Object.assign(x.st,state);assert.equal(x.kernel.allowPublicScope(),false);assert.equal(x.kernel.qualificationFor(x.descriptor),null);assert.equal(x.kernel.privateStatus().retired,true);assert.deepEqual(x.calls,[])}
})
test('cross-phase request action/seed/operation mismatch never reaches actual ACT transport, owner marker retained',async()=>{
 for(const change of [{action:'INVERT'},{seed:{activeId:'A',selectedIds:['B']}},{operationId:'6'.repeat(32)}]){
  const x=synthetic(),k=x.kernel,tk=x.begin();await k.pinArchive(x.pin,x.controller.signal);await k.startChild(x.spec('OBSERVE')).result
  const a=x.spec('ACT');assert.throws(()=>k.startChild({...a,request:{...a.request,...change}}),/CONTROLLED_CHILD/);assert.deepEqual(x.calls,['pin','OBSERVE']);assert.equal(x.transportAborts(),1);assert.equal(x.st.blocked,true);assert.equal(await k.releasePin(x.lease),false);assert.equal(k.finish(tk),false);assert.equal(k.available(),false)
 }
})
test('source revision/generation/peer/in-place drift and lifetime cancellation sticky even after ABA',async()=>{
 for(const mutate of [d=>d.writeEpoch++,d=>d.mainWorker={},d=>d.peerPending=true,d=>d.publication.mesh.vertices[0][0]=.25]){
  const x=synthetic(),k=x.kernel,tk=x.begin();await k.pinArchive(x.pin,x.controller.signal);mutate(x.d);assert.equal(k.qualificationFor(x.descriptor,tk),null);assert.equal(k.privateStatus().retired,true);assert.equal(x.transportAborts(),1);assert.equal(x.st.blocked,true);assert.equal(await k.releasePin(x.lease),false)
 }
 for(const source of ['owner','startup']){const x=synthetic(),k=x.kernel,tk=x.begin();await k.pinArchive(x.pin,x.controller.signal);(source==='owner'?x.controller:x.alive).abort();assert.equal(k.available(),false);assert.equal(k.qualificationFor(x.descriptor,tk),null);assert.equal(x.transportAborts(),1);assert.equal(x.st.retired,true);assert.equal(await k.releasePin(x.lease),false)}
})
test('cancel during pending pin cannot be reused after late lease resolves; no cleanup guessed',async()=>{
 let resolve;const x=synthetic({pinDeferred:new Promise(r=>resolve=r)}),k=x.kernel,tk=x.begin();const p=k.pinArchive(x.pin,x.controller.signal);assert.equal(k.available(),false);assert.equal(k.allowPublicScope(),false);x.controller.abort();resolve();await assert.rejects(p,/CONTROLLED_PIN_UNPROVEN/);assert.equal(k.finish(tk),false);assert.equal(k.available(),false);assert.deepEqual(x.calls,['pin']);assert.equal(x.st.blocked,true);assert.equal(x.transportAborts(),1)
})
test('unreaped or failed release preserves owner marker, never returns clean finish or another child',async()=>{
 const x=synthetic({unreaped:true});let tk=x.begin();await x.kernel.pinArchive(x.pin,x.controller.signal);const h=x.kernel.startChild(x.spec('OBSERVE'));await assert.rejects(h.result,/CONTROLLED_CHILD_REAP_UNPROVEN/);assert.equal(await h.reaped,false);assert.equal(x.kernel.finish(tk),false);assert.equal(x.kernel.available(),false);assert.equal(x.st.blocked,true)
 const y=synthetic({releaseFalse:true});tk=y.begin();await y.kernel.pinArchive(y.pin,y.controller.signal);await y.kernel.startChild(y.spec('OBSERVE')).result;await y.kernel.startChild(y.spec('ACT')).result;assert.equal(await y.kernel.releasePin(y.lease),false);assert.equal(y.kernel.finish(tk),false);assert.equal(y.kernel.available(),false);assert.equal(y.st.blocked,true)
})
test('safe release after observe-only refusal does not fabricate clean HTTP success or permit retry',async()=>{
 const x=synthetic(),k=x.kernel,tk=x.begin();await k.pinArchive(x.pin,x.controller.signal);await k.startChild(x.spec('OBSERVE')).result;assert.equal(await k.releasePin(x.lease),true);assert.equal(k.finish(tk),false);assert.equal(k.privateStatus().consumed,true);assert.equal(k.available(),false);assert.deepEqual(x.calls,['pin','OBSERVE','release'])
})
