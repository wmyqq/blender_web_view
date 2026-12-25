import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,appRange,runAppExtraction} from '../core-12/app-extraction.mjs'
import {createBeautifyUiDraft,beautifyDraftIdentity} from '../../../src/modules/mesh-beautify-faces/beautify-ui-draft.mjs'
import {beautifyCapability,createBeautifyPublicUiAdapter,beautifyPublicSchema,beautifyPreviewSchema} from '../../../src/modules/mesh-beautify-faces/beautify-public-ui-adapter.mjs'
const Vue=createRequire(import.meta.url)('vue'),{ref,shallowRef,computed,watch,nextTick,effectScope,toRaw}=Vue
const source=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),app=parseVueApp(source,'App.vue')
const declared=appDeclarations(app,['beautifyOwner','beautifySearchContent','beautifyEntry','beautifyDraft','executingSearch','launchOperator','searchMenuKeys']).nodes
const range=appRange(app,app.source.indexOf('// Beautify Faces: separate default-off public ABI'),app.source.indexOf('const loopOwnedKeys='))
const nodes=app.body.filter(n=>declared.includes(n)||range.nodes.includes(n)),extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
const clone=structuredClone,sha=x=>x.repeat(64)
function state(changed=false){
 const faces=changed?[[2,3,1],[3,0,1]]:[[0,1,2],[0,2,3]],edges=changed?[[0,1],[1,2],[0,3],[2,3],[3,1]]:[[0,2],[0,1],[1,2],[0,3],[2,3]]
 const interior=changed?4:0
 const mesh={name:'A',editable:true,objectHidden:false,meshUsers:1,sharedObjectTransform:false,mirror:false,modifiers:[],modifierInfo:[],evaluated:null,
  count:[4,5,2],vertices:[[0,0,0],[6,0,0],[8,5,0],[1,2,0]],edges,faces,hidden:{v:[],e:[],f:[]},tri:faces.map((f,i)=>[...f,i]),
  transformLocks:{position:[false,false,false],rotation:[false,false,false],scale:[false,false,false]},position:[0,0,0],matrix:[1,0,0,0,0,1,0,0,0,1,0,0,0,0,0,1],rotation:[0,0,0],scale:[1,1,1],dimensions:[8,5,0],
  materialSlotInfo:{slots:[]},uvInfo:{maps:[]},uvRoleInfo:{},vertexGroupInfo:{},sharpEdges:[],seamEdges:[],faceMaterialKeys:[0,0],
  edgeFaceCounts:[0,1,2,3,4].map(i=>i===interior?2:1),nonManifoldEdges:[0,1,2,3,4].filter(i=>i!==interior),looseGeometry:{v:[],e:[],f:[]},
  beautifyFacesEligibility:{block:null,sourceDigest:sha(changed?'d':'a'),ownershipDigest:sha('b'),pairCount:1}}
 return {revision:changed?8:7,version:'5.3.1',buildHash:'6dba84d904e6',scene:'Scene',frame:1,timeline:{subframe:0},mesh,
  beautifyFacesEnabled:true,beautifyFacesCapability:{schema:beautifyPublicSchema,version:'5.3.1',buildHash:'6dba84d904e6',certifiedPairCount:1,projection:'PUBLIC_EXPECTED_V1'},
  objectSelection:{active:'D',selected:['D']},objects:[{name:'A',kind:'MESH'},{name:'D',kind:'MESH'}],context:[{name:'D'}]}
}
const topology=m=>Object.fromEntries(['count','vertices','edges','faces','hidden','tri'].map(k=>[k,clone(m[k])]))
const flush=async()=>{for(let i=0;i<4;i++){await nextTick();await Promise.resolve()}}
function harness(t,{kind='face',enabled=true}={}){
 const initial=state();if(!enabled)delete initial.beautifyFacesCapability
 const sr=shallowRef(initial),mesh=computed(()=>sr.value.mesh),sel=ref([0,1]),history=shallowRef([0,1]),selection=shallowRef({active:'A',selected:['A']})
 const portals=[],observers=[],requests=[],accepted=[],overlays=[],clears=[],listeners=new Map(),wListeners=new Map()
 function listener(store,k,fn){let set=store.get(k);if(!set)store.set(k,set=new Set());set.add(fn)}
 function remove(store,k,fn){store.get(k)?.delete(fn)}
 function emit(store,k,target){for(const fn of [...(store.get(k)??[])])fn({type:k,target})}
 class Observer{constructor(cb){this.cb=cb;this.records=[];observers.push(this)}observe(){}takeRecords(){return this.records.splice(0)}disconnect(){this.closed=true}}
 const openSelector='[role="menu"][data-state="open"],[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]'
 const roleSelector='[role="menu"],[role="dialog"],[role="alertdialog"]'
 const doc={activeElement:null,documentElement:{},body:{},defaultView:{MutationObserver:Observer,addEventListener:(k,f)=>listener(wListeners,k,f),removeEventListener:(k,f)=>remove(wListeners,k,f)},
  addEventListener:(k,f)=>listener(listeners,k,f),removeEventListener:(k,f)=>remove(listeners,k,f),
  querySelectorAll(q){if(q===openSelector||q==='[role="dialog"][data-state="open"],[role="menu"][data-state="open"],[role="alertdialog"][data-state="open"]')return portals.filter(p=>p.isConnected);return portals.filter(p=>p.isConnected&&p.matches(q))},
  querySelector(q){return this.querySelectorAll(q)[0]??null}}
 function n({attrs={},selectors=[],children=[],id='',disabled=false}={}){
  return {attrs,selectors,children,id,disabled,isConnected:true,ownerDocument:doc,hasAttribute:k=>Object.hasOwn(attrs,k),getAttribute:k=>attrs[k]??null,
   matches(q){return q===roleSelector?['menu','dialog','alertdialog'].includes(attrs.role):selectors.includes(q)},contains(x){return x===this||children.some(c=>c.contains(x))},
   querySelectorAll(q){return children.flatMap(c=>[...(c.matches(q)?[c]:[]),...c.querySelectorAll(q)])},querySelector(q){return this.querySelectorAll(q)[0]??null},focus(){doc.activeElement=this;emit(listeners,'focusin',this)}}
 }
 function record(addedNodes=[],removedNodes=[]){for(const o of observers.filter(o=>!o.closed))o.records.push({type:'childList',addedNodes,removedNodes})}
 const canvas=n(),faceRow=n({attrs:{role:'menuitem'},selectors:['[role="menuitem"][data-face-pointer-kind="BEAUTIFY_FILL"]']})
 const facePortal=n({attrs:{role:'menu'},selectors:['[role="menu"][data-state="open"].face-pointer-popup'],children:[faceRow]})
 const input=n({attrs:{role:'combobox','aria-controls':'op-search-options','aria-activedescendant':'os-beautify-faces'},selectors:['[role="combobox"]']})
 const item=n({id:'os-beautify-faces',attrs:{role:'option','aria-selected':'true'},selectors:['[role="option"]#os-beautify-faces']})
 const list=n({id:'op-search-options',attrs:{role:'listbox'},selectors:['[role="listbox"]'],children:[item]})
 const searchPortal=n({attrs:{role:'dialog'},selectors:['[role="dialog"][data-state="open"].opsearch'],children:[input,list]})
 portals.push(kind==='face'?facePortal:searchPortal);(kind==='face'?faceRow:input).focus()
 const faceMenuRequest=shallowRef(kind==='face'?Object.freeze({canvas,view:'top',projection:'ortho',allowed:['BEAUTIFY_FILL'],scope:{}}):null),opSearchOpen=ref(kind==='search')
 const host=shallowRef({querySelector:()=>canvas}),peer=ref(false),busy=ref(false)
 const args={ref,shallowRef,computed,watch,nextTick,toRaw,createBeautifyUiDraft,beautifyDraftIdentity,beautifyCapability,createBeautifyPublicUiAdapter,queueMicrotask,onUnmounted(){},
  state:sr,mesh,sel,meshPickHistory:history,activeMeshElement:computed(()=>history.value.at(-1)??null),objectSelection:selection,objectPicked:ref(true),busy,online:ref(true),name:ref('A'),display:ref('edit'),mode:ref('f'),tool:ref('select'),workspace:ref('layout'),camera:ref('top'),projection:ref('ortho'),
  vertexGroupDocumentEpoch:ref(1),modelLocked:ref(false),readOnlyObject:ref(false),previewing:ref(false),pendingFrame:ref(null),inCamera:ref(false),localTarget:ref(null),numericTransform:ref(null),objectDeleteOpen:ref(false),
  nativeObjectSnapOwner:ref(null),nativeObjectSnapOpen:ref(false),menubarValue:ref(''),opSearchOpen,faceMenuRequest,faceMenuScope:ref({}),sameDeleteScope:()=>true,host,opSearchInput:shallowRef(input),opSearchIndex:ref(0),opSearchResults:ref([{id:'beautify-faces'}]),activeOp:computed(()=>({id:'beautify-faces'})),opCatalog:computed(()=>[{id:'beautify-faces',enabled:enabled}]),auth:'mock-same-origin-token',
  objectDeleteCompeting:(...a)=>peer.value||(!a[0]&&opSearchOpen.value)||(!a[12]&&!!faceMenuRequest.value),
  vp:{showBeautifyPreview(owner,source,raw,lines){overlays.push({owner,source,raw,lines});return true},clearBeautifyPreview:o=>clears.push(o)},
  api(url,o){requests.push({url,body:JSON.parse(o.body),token:o.headers['X-Modeler-Token']});if(url.includes('cancel'))return Promise.resolve({cancelled:true});return new Promise(resolve=>requests.at(-1).resolve=resolve)},
  accept(r,fit,ids){accepted.push({r,fit,ids});sr.value=r;sel.value=ids;history.value=[]},err:ref(''),status:ref('')}
 const effects=effectScope();t.after(()=>effects.stop())
 const ex=effects.run(()=>runAppExtraction(extraction,args,['beautifyOwner','beautifyStage','beautifyMessage','beautifyNativeReadback','beautifySearchContent','beautifyAvailable','beginBeautifyFace','completeBeautifyFace','launchOperator','searchMenuKeys','previewBeautify','confirmBeautify','cancelBeautify','inspectBeautifyOwner']))
 ex.beautifySearchContent.value={$el:searchPortal}
 function closeSource(p){p.isConnected=false;record([],[p]);canvas.focus()}
 function begin(){if(kind==='face')return ex.beginBeautifyFace({kind:'face',portal:facePortal,row:faceRow,event:{type:'click',target:faceRow}},faceMenuRequest.value)
  const e={type:'keydown',key:'Enter',target:input,preventDefault(){this.defaultPrevented=true}};ex.searchMenuKeys(e);assert.equal(e.defaultPrevented,true);return !opSearchOpen.value}
 async function complete(){if(kind==='face'){const intent=faceMenuRequest.value;closeSource(facePortal);await ex.completeBeautifyFace(intent)}else closeSource(searchPortal);await flush()}
 function mountDialog(bind=true){
  const o=ex.beautifyOwner.value;assert.ok(o)
  const preview=n({selectors:['button.beautify-preview']}),apply=n({selectors:['button.beautify-apply']}),close=n({selectors:['button.beautify-close']})
  const p=n({attrs:{role:'dialog'},selectors:['[role="dialog"][data-state="open"].beautify-faces-dialog[data-beautify-owner="'+o.sequence+'"]'],children:[preview,apply,close]})
  portals.push(p);record([p]);if(bind)assert.equal(o.bind(p),true);close.focus();return {p,preview,apply,close}
 }
 function response(changed=true){
  const req=requests.find(r=>r.url.includes('preflight')).body,after=changed?state(true):sr.value,expected=clone(after);delete expected.revision
  return {schema:beautifyPreviewSchema,plan:{object:'A',revision:7,sequence:req.sequence,proof:changed?sha('c'):null,nativeVersion:'5.3.1',buildHash:'6dba84d904e6',nativeStatus:'FINISHED',changed,sourceDigest:sha('a'),ownershipDigest:sha('b'),expectedDigest:changed?sha('d'):sha('a'),
    selection:req.selection,afterTopology:topology(after.mesh),pairs:changed?[{beforeFaces:[0,1],oldEdge:[0,2],newEdge:[1,3],afterFaces:[[2,3,1],[3,0,1]]}]:[],selectedAfter:[0,1],historyAfter:changed?[]:[1],activeAfter:changed?0:1},expectedPublic:changed?expected:null}
 }
 function committed(p){const r=clone(p.expectedPublic);return {...r,revision:8,selected:[0,1],meshBeautifyFaces:{object:'A',revision:8,sequence:p.plan.sequence,proof:p.plan.proof,nativeStatus:'FINISHED',sourceDigest:sha('a'),ownershipDigest:sha('b'),actualDigest:sha('d'),selectedAfter:[0,1],historyAfter:[],activeAfter:0}}}
 return {ex,args,begin,complete,mountDialog,response,committed,sr,sel,history,peer,requests,accepted,overlays,clears,doc,canvas,n,record,portals}
}
async function ready(h,changed=true){assert.equal(h.begin(),true);await h.complete();const d=h.mountDialog();await flush();assert.equal(h.requests.length,0);d.preview.focus();const pending=h.ex.previewBeautify();assert.equal(h.requests.length,1);const p=h.response(changed);h.requests[0].resolve(p);assert.equal(await pending,true);return {d,p}}
test('current unqualified server cannot open Face or F3, no requests, no geometry-only fallback',async t=>{
 for(const kind of ['face','search']){const h=harness(t,{kind,enabled:false});assert.equal(h.ex.beautifyAvailable(kind),false);assert.equal(h.begin(),false);assert.equal(h.requests.length,0)}
})
for(const kind of ['face','search'])test('actual App '+kind+' focused handoff -> explicit Preview -> one Apply and exact expected public state; actual native active separate from history',async t=>{
 const h=harness(t,{kind}),before=h.sr.value,{d,p}=await ready(h)
 assert.equal(h.ex.beautifyStage.value,'ready');assert.deepEqual(h.overlays[0].lines,[{removed:[0,2],added:[1,3]}]);assert.equal(h.sr.value,before)
 d.apply.focus();const pending=h.ex.confirmBeautify();assert.equal(h.doc.activeElement,d.close);assert.equal(h.requests.at(-1).url,'/api/edit')
 assert.deepEqual(h.requests.at(-1).body,{op:'beautify_faces',object:'A',revision:7,data:{mode:'f',ids:[0,1],activeFace:1,angle:'DEFAULT_180',sequence:1,proof:sha('c'),confirm:true}})
 assert.equal(await h.ex.confirmBeautify(),false);assert.equal(h.sr.value,before)
 h.requests.at(-1).resolve(h.committed(p));assert.equal(await pending,true);assert.equal(h.accepted.length,1);assert.equal(h.sr.value.revision,8)
 assert.deepEqual(h.history.value,[]);assert.equal(h.ex.beautifyNativeReadback.value.activeFace,0);assert.equal(h.clears[0],h.overlays[0].owner)
})
test('actual App native unchanged FINISHED mock terminal no apply/readback mutation, keeps old pick history',async t=>{
 const h=harness(t),before=h.sr.value;await ready(h,false)
 assert.equal(h.requests.length,1);assert.equal(h.ex.beautifyOwner.value,null);assert.equal(h.sr.value,before);assert.deepEqual(h.history.value,[0,1]);assert.equal(h.accepted.length,0);assert.equal(h.overlays.length,0);assert.equal(await h.ex.confirmBeautify(),false)
})
test('source portal disappearing foreign ABA / unbound same marker cannot request preview',async t=>{
 const h=harness(t);assert.equal(h.begin(),true);const foreign=h.n({attrs:{role:'dialog'}});h.record([foreign],[foreign]);await h.complete();assert.equal(h.ex.beautifyOwner.value,null);assert.equal(h.requests.length,0)
 const j=harness(t);assert.equal(j.begin(),true);await j.complete();const d=j.mountDialog(false);d.preview.focus();await flush();assert.equal(await j.ex.previewBeautify(),false);assert.equal(j.requests.length,0)
})
test('pending cancellation drains exact old response only, readiness/commit focus ABA prevents accepting live state',async t=>{
 const h=harness(t);assert.ok(h.begin());await h.complete();const d=h.mountDialog();d.preview.focus();const pending=h.ex.previewBeautify();assert.equal(h.ex.cancelBeautify(),true);h.requests[0].resolve(h.response());assert.equal(await pending,false);assert.equal(h.requests[1].url,'/api/cancel-beautify-faces');assert.deepEqual(h.requests[1].body,{object:'A',revision:7,sequence:1,proof:sha('c')})
 const j=harness(t),before=j.sr.value,x=await ready(j);x.d.apply.focus();const write=j.ex.confirmBeautify();j.canvas.focus();x.d.close.focus();j.requests.at(-1).resolve(j.committed(x.p));assert.equal(await write,false);assert.equal(j.sr.value,before);assert.equal(j.accepted.length,0);assert.equal(j.requests.filter(r=>r.url==='/api/edit').length,1)
})
test('correlated expected public tampering / wrong actual receipt / competing proof refusal',async t=>{
 const h=harness(t),before=h.sr.value;assert.ok(h.begin());await h.complete();const d=h.mountDialog();d.preview.focus();const pending=h.ex.previewBeautify(),p=h.response();p.expectedPublic.objects[1].name='bad';h.requests[0].resolve(p);assert.equal(await pending,false);assert.equal(h.sr.value,before);assert.equal(h.overlays.length,0)
 for(const tamper of [r=>r.mesh.edgeFaceCounts[0]=2,r=>r.meshBeautifyFaces.activeAfter=1,r=>r.objectOriginToVolume={},r=>r.mesh.faces[0].reverse()]){
  const j=harness(t),before=j.sr.value,x=await ready(j);x.d.apply.focus();const write=j.ex.confirmBeautify();const bad=j.committed(x.p);tamper(bad);j.requests.at(-1).resolve(bad);assert.equal(await write,false);assert.equal(j.sr.value,before);assert.equal(j.accepted.length,0)
 }
})


test('provisional exact server qualification: bare boolean/unknown build/extra cap or eligibility metadata cannot authorize',()=>{
 assert.equal(beautifyCapability(state()),true)
 for(const mutate of [s=>delete s.beautifyFacesEnabled,s=>s.beautifyFacesEnabled=false,s=>s.beautifyFacesEnabled=1,s=>delete s.beautifyFacesCapability,
  s=>s.beautifyFacesCapability.schema='wrong',s=>s.beautifyFacesCapability.certifiedPairCount=2,s=>s.beautifyFacesCapability.extra=true,
  s=>{s.buildHash=s.beautifyFacesCapability.buildHash='Unknown'},s=>s.mesh.beautifyFacesEligibility.block='unsupported',s=>s.mesh.beautifyFacesEligibility.ownershipDigest=s.mesh.beautifyFacesEligibility.sourceDigest,s=>s.mesh.beautifyFacesEligibility.extra=true]){
  const s=state();mutate(s);assert.equal(beautifyCapability(s),false)
 }
})
test('actual App ownership/selection/modal/viewport stale changes before Apply cancel one exact proof',async t=>{
 for(const change of [h=>{h.peer.value=true;h.peer.value=false},h=>{h.sel.value.reverse();h.sel.value.reverse()},h=>{h.args.vertexGroupDocumentEpoch.value++;h.args.vertexGroupDocumentEpoch.value--},h=>{h.args.camera.value='front';h.args.camera.value='top'}]){
  const h=harness(t),x=await ready(h);change(h);x.d.apply.focus();assert.equal(await h.ex.confirmBeautify(),false)
  assert.equal(h.requests.filter(r=>r.url==='/api/edit').length,0);assert.equal(h.requests.filter(r=>r.url.includes('cancel')).length,1);assert.equal(h.ex.beautifyOwner.value,null)
 }
})

test('actual shared edit never provides generic Beautify fallback, and blocks legacy writes under its own pending modal/handoff',async()=>{
 const extraction=appDeclarations(app,['edit']),status=ref(''),owner=ref(null),calls=[]
 const run=(entry=null)=>new Function('beautifyOwner','beautifyEntry','status','api',extraction.code+'\nreturn edit')(owner,entry,status,(...args)=>calls.push(args))
 assert.equal(await run()('beautify_faces',{},'A'),false);assert.equal(calls.length,0)
 owner.value={};assert.equal(await run()('move',{},'A'),false);owner.value=null
 assert.equal(await run({})('undo',{},'A'),false);assert.equal(calls.length,0)
})
