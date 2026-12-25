import test from 'node:test'
import assert from 'node:assert/strict'
import {createBeautifyUiDraft,beautifyDraftIdentity as I} from '../../../src/modules/mesh-beautify-faces/beautify-ui-draft.mjs'
import {faceRows} from '../../../src/modules/ui-face-menu/face-menu.mjs'
const clone=structuredClone,sha=x=>x.repeat(64)
const certs=[{version:'5.3.1',buildHash:'6dba84d904e6',pairCounts:[1]}]
function source(){
 const vertices=[[0,0,0],[3,0,0],[2,2,0],[0,2,0]],edges=[[0,1],[1,2],[2,3],[3,0],[0,2]],faces=[[0,1,2],[0,2,3]],count=[4,5,2]
 const topology={count,vertices,edges,faces,hidden:{v:[],e:[],f:[]},tri:faces.map((f,i)=>[...f,i])}
 const mesh={...clone(topology),name:'A',editable:true,objectHidden:false,meshUsers:1,sharedObjectTransform:false,mirror:false,modifiers:[],modifierInfo:[],evaluated:null,
  transformLocks:{position:[false,false,false],rotation:[false,false,false],scale:[false,false,false]},position:[0,0,0],matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],rotation:[0,0,0],scale:[1,1,1],dimensions:[3,2,0],materialSlotInfo:{slots:[]},uvInfo:{maps:[]},uvRoleInfo:{},vertexGroupInfo:{},beautifyFacesEligibility:{block:null,sourceDigest:sha('a'),ownershipDigest:sha('b')}}
 const state={revision:7,version:'5.3.1',buildHash:'6dba84d904e6',scene:'Scene',frame:1,timeline:{subframe:0},beautifyFacesEnabled:true,mesh,
   objectSelection:{active:'D',selected:['D']},objects:[{name:'A',kind:'MESH'},{name:'D',kind:'MESH'}],context:[{name:'D'}]}
 return {state,mesh,topology}
}
function mockAdapter(){
 const beforeSet=new WeakSet();return {
 captureBefore(s,d){if(s.mesh.beautifyFacesEligibility?.block!==null)return null;const x=Object.freeze({certificate:Object.freeze({sourceDigest:s.mesh.beautifyFacesEligibility.sourceDigest,ownershipDigest:s.mesh.beautifyFacesEligibility.ownershipDigest,pairCount:d.ids.length/2})});beforeSet.add(x);return x},
 isBefore:x=>beforeSet.has(x),normalizePreview:x=>x,cancelEnvelope(x,r){return {object:x?.object,revision:x?.revision,sequence:x?.sequence,proof:x?.proof}},
 normalizeCommit(r){return r[I.receipt]}
 }
}
function env(){
 const observers=[],portals=[],listeners=new Map,winListeners=new Map
 const eventBody=(store,k,cb)=>{const s=store.get(k)??new Set();s.add(cb);store.set(k,s)}
 const rm=(store,k,cb)=>{const s=store.get(k);s?.delete(cb);if(!s?.size)store.delete(k)}
 const emit=(store,k,target)=>{for(const fn of [...(store.get(k)??[])])fn({type:k,target})}
 const doc={documentElement:{},activeElement:null,querySelectorAll(s){
  if(s.startsWith('[role="menu"][data-state="open"],'))return portals.filter(p=>p.isConnected)
  return portals.filter(p=>p.isConnected&&p.matches(s))
 },addEventListener:(k,f)=>eventBody(listeners,k,f),removeEventListener:(k,f)=>rm(listeners,k,f)}
 const win={MutationObserver:class{constructor(cb){this.cb=cb;this.records=[];observers.push(this)}observe(){}takeRecords(){return this.records.splice(0)}disconnect(){this.closed=true}},addEventListener:(k,f)=>eventBody(winListeners,k,f),removeEventListener:(k,f)=>rm(winListeners,k,f)}
 doc.defaultView=win
 function el({attrs={},selectors=[],children=[],disabled=false,id=''}={}){
  const x={attrs,selectors,children,disabled,id,p:null,ownerDocument:doc,isConnected:true,hasAttribute:k=>Object.hasOwn(attrs,k),getAttribute:k=>attrs[k]??null,
   matches(s){if(s==='[role="menu"],[role="dialog"],[role="alertdialog"]')return ['menu','dialog','alertdialog'].includes(attrs.role);return this.selectors.includes(s)},
   contains(y){return y===this||this.children.some(c=>c.contains(y))},querySelectorAll(s){return this.children.flatMap(c=>[...(c.matches(s)?[c]:[]),...c.querySelectorAll(s)])},
   focus(){doc.activeElement=this;emit(listeners,'focusin',this)}}
  return x
 }
 const canvas=el();canvas.focus()
 const roleOpen='[role="menu"][data-state="open"].face-pointer-popup'
 function menu(){
  const row=el({selectors:['[role="menuitem"][data-face-pointer-kind="BEAUTIFY_FILL"]'],attrs:{role:'menuitem'}}),p=el({attrs:{role:'menu'},selectors:[roleOpen],children:[row]})
  portals.push(p);row.focus();return {p,row,entry:{kind:'face',portal:p,row,event:{type:'click',target:row}}}
 }
 function search(){
  const input=el({attrs:{role:'combobox','aria-controls':'op-search-options','aria-activedescendant':'os-beautify-faces'},selectors:['[role="combobox"]']})
  const row=el({attrs:{role:'option','aria-selected':'true'},selectors:['[role="option"]#os-beautify-faces'],id:'os-beautify-faces'})
  const list=el({attrs:{role:'listbox'},selectors:['[role="listbox"]'],id:'op-search-options',children:[row]})
  const p=el({attrs:{role:'dialog'},selectors:['[role="dialog"][data-state="open"].opsearch'],children:[input,list]})
  portals.push(p);input.focus();return {p,row,input,entry:{kind:'search',portal:p,row,input,event:{type:'keydown',key:'Enter',target:input}}}
 }
 function records(addedNodes=[],removedNodes=[]){for(const o of observers.filter(x=>!x.closed))o.records.push({type:'childList',addedNodes,removedNodes})}
 function close(p){p.isConnected=false;records([],[p]);canvas.focus()}
 function dialog(sequence,focus=true){
  const preview=el({selectors:['button.beautify-preview']}),apply=el({selectors:['button.beautify-apply']}),close=el({selectors:['button.beautify-close']})
  const p=el({attrs:{role:'dialog'},selectors:['[role="dialog"][data-state="open"].beautify-faces-dialog[data-beautify-owner="'+sequence+'"]'],children:[preview,apply,close]})
  portals.push(p);records([p]);if(focus)close.focus();return {p,preview,apply,close}
 }
 function rogue(){
  const p=el({attrs:{role:'dialog'}});for(const o of observers.filter(x=>!x.closed))o.records.push({type:'childList',addedNodes:[p],removedNodes:[p]})
 }
 return {doc,win,canvas,el,menu,search,close,dialog,rogue,records,observers,portals,listeners,winListeners,emit}
}
function fixture(options={}){
 const {state,mesh,topology}=source(),dom=env(),local={active:'A',selected:['A']},selected=[1,0],history=[1,0]
 const draft=createBeautifyUiDraft({enabled:true,certifiedRuntimes:certs,adapter:mockAdapter(),...options})
 const live={eligible:true,state,mesh,selection:local,selected,history,activeFace:0,object:'A',display:'edit',mode:'f',tool:'select',epoch:1,generation:2,workspace:'model',camera:'top',projection:'ortho',canvas:dom.canvas}
 return {draft,live,topology,...dom}
}
function handoff(h,kind='face'){const scope=h.draft.capture(h.live);assert.ok(scope);const m=h[kind==='face'?'menu':'search'](),t=h.draft.entryTicket(scope,m.entry,h.live);assert.ok(t);h.close(m.p);const a=t.afterClose(h.live);assert.ok(a);assert.equal(t.afterClose(h.live),null);return {a,scope}}
function mount(h,a){const d=h.dialog(a.sequence,false);if(typeof a.bindDialog==='function')assert.equal(a.bindDialog(d.p,h.live),true);d.close.focus();return d}
function start(h,kind='face'){const {a,scope}=handoff(h,kind),d=mount(h,a);return {a,d,scope}}
function ready(h,kind='face',change=true){const {a,d,scope}=start(h,kind);d.preview.focus();const r=a.preview(h.live);assert.ok(r);assert.equal(a.preview(h.live),null);const p=reply(h,r,change),q=a.acceptPreview(p,h.live);return {a,d,scope,r,p,q,ready:q.ready}}
function reply(h,request,changed=true){
 const after=clone(h.topology),pairs=changed?[{beforeFaces:[0,1],oldEdge:[0,2],newEdge:[1,3],afterFaces:[[0,1,3],[1,2,3]]}]:[]
 if(changed){after.edges=[[0,1],[1,2],[2,3],[3,0],[1,3]];after.faces=pairs[0].afterFaces;after.tri=after.faces.map((f,i)=>[...f,i])}
 return {object:'A',revision:7,sequence:request.sequence,proof:changed?sha('c'):null,nativeVersion:'5.3.1',buildHash:'6dba84d904e6',nativeStatus:'FINISHED',changed,
  sourceDigest:sha('a'),ownershipDigest:sha('b'),expectedDigest:changed?sha('d'):sha('a'),selection:clone(request.selection),afterTopology:after,pairs,selectedAfter:[1,0],historyAfter:[],activeAfter:0}
}
function confirm(h,x){x.d.apply.focus();const a=x.a.confirm({ready:x.ready,confirm:true},h.live);assert.ok(a.command);assert.equal(h.doc.activeElement,x.d.close);assert.equal(x.a.checkRequest(a.command,h.live),true);assert.equal(x.a.checkRequest(a.command,h.live),false);return a.command}
function result(h,x){return {revision:8,mesh:{...clone(h.live.mesh),...clone(x.p.afterTopology)},selected:[...x.p.selectedAfter],[I.receipt]:{object:'A',revision:8,sequence:x.r.sequence,proof:x.p.proof,nativeStatus:'FINISHED',sourceDigest:x.p.sourceDigest,ownershipDigest:x.p.ownershipDigest,actualDigest:x.p.expectedDigest,selectedAfter:[...x.p.selectedAfter],historyAfter:[...x.p.historyAfter],activeAfter:x.p.activeAfter}}}
test('disconnected default-off, Face row disabled unchanged, unknown/missing certification and adapter refuse',()=>{
 assert.equal(I.route,false);assert.equal(I.angleDegrees,180)
 const row=faceRows.find(x=>x.kind===I.faceKind);assert.equal(row.route,false);assert.equal(row.english,I.english)
 for(const o of [{enabled:false},{certifiedRuntimes:[]},{certifiedRuntimes:[{version:'5.3.1',buildHash:'Unknown',pairCounts:[1]}]},{adapter:null},{adapter:{}},{certifiedRuntimes:[{version:'5.3.1',buildHash:'6dba84d904e6',pairCounts:[2]}]}]){const h=fixture(o);assert.equal(h.draft.capture(h.live),null)}
})
test('fixed native 180 default and immutable actual ordered face IDs/active pick history',()=>{
 const h=fixture(),scope=h.draft.capture(h.live);assert.ok(scope);assert.deepEqual(scope.snapshot.selection,{mode:'f',ids:[1,0],activeFace:0,angle:'DEFAULT_180'})
 assert.ok(Object.isFrozen(scope.snapshot.selection.ids));assert.ok(Object.isFrozen(scope.snapshot.topology.faces[0]))
 for(const mutate of [l=>l.history=[],l=>l.activeFace=1,l=>l.selected=[0,0],l=>l.selected=[0],l=>l.mode='e',l=>l.display='object',l=>l.selection.selected.push('D'),l=>l.state.beautifyFacesEnabled=false,l=>l.mesh.beautifyFacesEligibility.block='blocked',l=>l.mesh.hidden.e=[0],l=>l.mesh.modifiers.push('Mirror'),l=>l.mesh.transformLocks.position[0]=true,l=>l.mesh.faces[0]=[0,1,1],l=>l.mesh.edges[0]=[1,1],l=>l.mesh.count=[4,5,3],l=>l.mesh.tri[0]=[0,2,1,0]]){const x=fixture();mutate(x.live);assert.equal(x.draft.capture(x.live),null)}
})
for(const kind of ['face','search'])test(kind+' dedicated actual-entry evidence, explicit preview then one Apply/receipt, overlay from measured endpoints only',()=>{
 const h=fixture(),x=ready(h,kind);assert.ok(x.ready);assert.equal(x.q.noOp,false);assert.deepEqual(x.ready.overlay,[{removed:[0,2],added:[1,3]}]);assert.equal(h.live.mesh.edges.at(-1).join(':'),'0:2')
 const cmd=confirm(h,x);assert.deepEqual(cmd,{op:'beautify_faces',object:'A',revision:7,data:{mode:'f',ids:[1,0],activeFace:0,angle:'DEFAULT_180',sequence:x.r.sequence,proof:sha('c'),confirm:true}})
 assert.deepEqual(x.ready.plan.historyAfter,[]);assert.equal(x.ready.plan.activeAfter,0);assert.equal(x.a.checkReceipt(result(h,x),h.live),true);assert.equal(x.a.checkReceipt(result(h,x),h.live),false);assert.equal(h.live.state.revision,7);assert.ok(h.observers.every(o=>o.closed))
})
test('opening never previews; fixed-angle no-op FINISHED gives no proof, overlay, edit or history write',()=>{
 const h=fixture(),x=ready(h,'face',false);assert.equal(x.q.noOp,true);assert.equal(x.ready,null);assert.equal(x.q.cancel,null);assert.equal(x.a.stage(),'finished');assert.equal(x.a.confirm({ready:null,confirm:true},h.live).command,null);assert.equal(h.live.state.revision,7)
})
test('unknown/wrong focused Face or F3 rows, foreign/duplicate portal, disabled row cannot capture',()=>{
 for(const kind of ['face','search'])for(const mutate of [(h,m)=>m.row.disabled=true,(h,m)=>h.canvas.focus(),(h,m)=>h.portals.push(h.el({attrs:{role:'dialog'}})),(h,m)=>m.entry.event.defaultPrevented=true,(h,m)=>m.row.selectors=[]]){const h=fixture(),s=h.draft.capture(h.live),m=h[kind==='face'?'menu':'search']();mutate(h,m);assert.equal(h.draft.entryTicket(s,m.entry,h.live),null)}
})
test('foreign transient portal / foreign focus ABA / same-ref selection drift before close permanently retires entry',()=>{
 for(const mutate of [(h,m)=>h.rogue(),(h,m)=>{h.el().focus();m.row.focus()},(h,m,t)=>{h.live.selected.reverse();assert.equal(t.observe(h.live),false);h.live.selected.reverse()},(h,m)=>h.live.mesh.vertices[0][0]=1]){
  const h=fixture(),s=h.draft.capture(h.live),m=h.menu(),t=h.draft.entryTicket(s,m.entry,h.live);assert.ok(t);mutate(h,m,t);h.close(m.p);assert.equal(t.afterClose(h.live),null);assert.equal(t.afterClose(h.live),null);assert.ok(h.observers.every(o=>o.closed))
 }
})
test('raw preview malformed/correlated old/new wrong edge, winding, count, topology, source, active/order rejects and cancels exact',()=>{
 for(const mutate of [p=>p.pairs[0].oldEdge=[0,1],p=>p.pairs[0].newEdge=[0,1],p=>p.pairs[0].afterFaces=[[0,3,1],[1,2,3]],p=>p.afterTopology.faces[0].reverse(),p=>p.afterTopology.edges[4]=[0,2],p=>p.afterTopology.vertices[0][0]=3,p=>p.afterTopology.count=[4,5,3],p=>p.afterTopology.tri[0][1]=2,p=>p.selectedAfter=[0,0],p=>p.historyAfter=[0,0],p=>p.sourceDigest=sha('f'),p=>p.ownershipDigest=sha('f'),p=>p.selection.ids.reverse(),p=>p.selection.activeFace=1,p=>p.selection.angle='0',p=>p.expectedDigest=p.sourceDigest,p=>p.nativeStatus='CANCELLED',p=>p.unknown=true]){
  const h=fixture(),{a,d}=start(h);d.preview.focus();const r=a.preview(h.live),p=reply(h,r);mutate(p);const x=a.acceptPreview(p,h.live);assert.equal(x.ready,null);assert.deepEqual(x.cancel,{object:'A',revision:7,sequence:r.sequence,proof:sha('c')});assert.equal(a.acceptPreview(p,h.live).cancel,null)
 }
})
test('no-op with proof or changed geometry does not produce ready; altered expected digest cannot authorize result',()=>{
 for(const mutate of [p=>p.proof=sha('c'),p=>p.afterTopology.vertices[0][0]=2,p=>p.pairs=[{}]]){const h=fixture(),{a,d}=start(h);d.preview.focus();const r=a.preview(h.live),p=reply(h,r,false);mutate(p);assert.equal(a.acceptPreview(p,h.live).ready,null)}
})
test('pending cancellation retires old sequence before successor and exact late cancel only once',()=>{
 const h=fixture(),{a,d}=start(h);d.preview.focus();const r=a.preview(h.live);assert.equal(a.retire(),null);h.close(d.p)
 const nextScope=h.draft.capture(h.live),m=h.menu();assert.equal(h.draft.entryTicket(nextScope,m.entry,h.live),null)
 const p=reply(h,r);assert.deepEqual(a.acceptPreview(p,h.live).cancel,{object:'A',revision:7,sequence:r.sequence,proof:sha('c')});assert.equal(a.acceptPreview(p,h.live).cancel,null)
 h.close(m.p);const z=start(h);assert.ok(z.a.sequence>r.sequence);z.a.retire()
})
test('READY focus/portal/selection ABA, peer interruption terminal and no stale Apply',()=>{
 for(const mutate of [(h,x)=>h.rogue(),(h,x)=>{h.el().focus();x.d.apply.focus()},(h,x)=>{h.live.mesh.vertices[0][0]=1;assert.ok(x.a.observe(h.live));h.live.mesh.vertices[0][0]=0},(h,x)=>{h.live.generation++;assert.ok(x.a.observe(h.live));h.live.generation--},(h,x)=>assert.ok(x.a.observe(h.live,{interrupt:true}))]){
  const h=fixture(),x=ready(h);mutate(h,x);x.d.apply.focus();assert.equal(x.a.confirm({ready:x.ready,confirm:true},h.live).command,null);assert.equal(x.a.stage(),'retired')
 }
})
test('replacement dialog / wrong Apply focus / synchronous close focus ABA refuses commit',()=>{
 for(const mutate of [(h,x)=>h.dialog(x.r.sequence),(h,x)=>x.d.close.focus(),(h,x)=>{const old=x.d.close.focus;x.d.close.focus=()=>{old();h.el().focus();old()}}]){
  const h=fixture(),x=ready(h);x.d.apply.focus();mutate(h,x);assert.equal(x.a.confirm({ready:x.ready,confirm:true},h.live).command,null)
 }
})
test('actual response independent public topology/expected receipt/no peers and one-use; stale/malformed commit never accepts',()=>{
 for(const mutate of [r=>r.mesh.edges[4]=[0,2],r=>r.mesh.faces[0].reverse(),r=>r.mesh.vertices[0][0]=2,r=>r.mesh.position[0]=1,r=>r.selected.reverse(),r=>r[I.receipt].actualDigest=sha('f'),r=>r[I.receipt].activeAfter=null,r=>r[I.receipt].proof=sha('f'),r=>r.objectOriginToVolume={},r=>r.revision=9]){
  const h=fixture(),x=ready(h);confirm(h,x);const z=result(h,x);mutate(z);assert.equal(x.a.checkReceipt(z,h.live),false);assert.equal(x.a.checkReceipt(result(h,x),h.live),false)
 }
 const h=fixture(),x=ready(h);confirm(h,x);h.live.epoch++;assert.ok(x.a.observe(h.live));h.live.epoch--;assert.equal(x.a.checkReceipt(result(h,x),h.live),false)
})
test('transport failure and exact terminal cancellation cannot revive same scope or commit',()=>{
 const h=fixture(),{a,d}=start(h);d.preview.focus();const r=a.preview(h.live);assert.equal(a.transportFailed(),null);const late=a.acceptPreview(reply(h,r),h.live);assert.equal(late.ready,null);assert.equal(late.cancel.proof,sha('c'));assert.equal(a.stage(),'retired')
 const j=fixture(),x=ready(j);confirm(j,x);assert.ok(x.a.transportFailed());assert.equal(x.a.checkReceipt(result(j,x),j.live),false)
})
test('actual 5.3 single-ac shape observed cyclic reindex and independent active face plus empty history are supported without history invention',()=>{
 const h=fixture(),{a,d}=start(h);d.preview.focus();const r=a.preview(h.live),p=reply(h,r)
 // Native v5 single-ac actual live after face cycles [2,3,1], [3,0,1]
 // and independent activeFace=0, selectHistory=[] (no native rerun here).
 p.afterTopology.faces=[[2,3,1],[3,0,1]];p.afterTopology.tri=p.afterTopology.faces.map((f,i)=>[...f,i])
 p.afterTopology.edges=[[3,0],[2,1],[0,1],[3,2],[3,1]]
 p.pairs[0].afterFaces=clone(p.afterTopology.faces);p.selectedAfter=[0,1];p.historyAfter=[];p.activeAfter=0
 const q=a.acceptPreview(p,h.live);assert.ok(q.ready);assert.deepEqual(q.ready.plan.historyAfter,[]);assert.equal(q.ready.plan.activeAfter,0)
 const x={a,d,r,p,ready:q.ready};confirm(h,x);assert.equal(a.checkReceipt(result(h,x),h.live),true)
})
test('prospective multi-pair only when explicitly certified, disjoint coverage and actual reordered native IDs; no broader claim',()=>{
 const h=fixture({certifiedRuntimes:[{version:'5.3.1',buildHash:'6dba84d904e6',pairCounts:[2]}]})
 const m=h.live.mesh,t=h.topology,vs=t.vertices.map(v=>[v[0]+10,v[1],v[2]]),moreE=t.edges.map(e=>e.map(i=>i+4)),moreF=t.faces.map(e=>e.map(i=>i+4))
 h.topology={count:[8,10,4],vertices:[...t.vertices,...vs],edges:[...t.edges,...moreE],faces:[...t.faces,...moreF],hidden:t.hidden,tri:[...t.faces,...moreF].map((f,i)=>[...f,i])}
 Object.assign(m,clone(h.topology));h.live.selected=[3,1,2,0];h.live.history=[3,0];h.live.activeFace=0
 const s=h.draft.capture(h.live);assert.ok(s);const mnu=h.menu(),ticket=h.draft.entryTicket(s,mnu.entry,h.live);h.close(mnu.p);const a=ticket.afterClose(h.live),d=mount(h,a)
 d.preview.focus();const r=a.preview(h.live),p=reply(h,r);p.selection=clone(r.selection)
 p.afterTopology={...clone(h.topology),faces:[[4,5,7],[1,2,3],[5,6,7],[0,1,3]],edges:[[4,5],[1,2],[7,4],[2,3],[0,1],[6,7],[5,6],[3,0],[1,3],[5,7]]}
 p.afterTopology.tri=p.afterTopology.faces.map((f,i)=>[...f,i])
 p.pairs=[{beforeFaces:[2,3],oldEdge:[4,6],newEdge:[5,7],afterFaces:[[4,5,7],[5,6,7]]},{beforeFaces:[0,1],oldEdge:[0,2],newEdge:[1,3],afterFaces:[[0,1,3],[1,2,3]]}]
 p.selectedAfter=[2,3,0,1];p.historyAfter=[];p.activeAfter=2
 const q=a.acceptPreview(p,h.live);assert.ok(q.ready);assert.deepEqual(q.ready.overlay,[{removed:[4,6],added:[5,7]},{removed:[0,2],added:[1,3]}])
 const x={a,d,r,p,ready:q.ready};confirm(h,x);assert.equal(a.checkReceipt(result(h,x),h.live),true)
 const wrong=fixture({certifiedRuntimes:[{version:'5.3.1',buildHash:'6dba84d904e6',pairCounts:[17]}]});assert.equal(wrong.draft.capture(wrong.live),null)
})


test('unbound foreign same-marker modal cannot self-claim even if uniquely connected and focused',()=>{
 const h=fixture(),{a}=handoff(h),fake=h.dialog(a.sequence);fake.preview.focus()
 assert.equal(a.preview(h.live),null);assert.equal(a.stage(),'retired')
 const genuine=h.dialog(a.sequence,false);fake.p.isConnected=false
 if(typeof a.bindDialog==='function')assert.equal(a.bindDialog(genuine.p,h.live),false)
})
test('pre-bind transient foreign same-marker mutation is rejected even if genuine exact ref is only live portal',()=>{
 const h=fixture(),{a}=handoff(h),fake=h.dialog(a.sequence,false)
 fake.p.isConnected=false;h.records([],[fake.p]);const genuine=h.dialog(a.sequence,false)
 const bound=a.bindDialog(genuine.p,h.live)
 genuine.preview.focus()
 assert.equal(bound,false);assert.equal(a.preview(h.live),null);assert.equal(a.stage(),'retired')
})
test('explicit trusted exact ref bind is one-use; null revocation is terminal with own exact pending cancellation',()=>{
 const h=fixture(),x=ready(h);assert.ok(x.ready)
 assert.equal(x.a.bindDialog(null,h.live),false);assert.equal(x.a.stage(),'retired')
 assert.deepEqual(x.a.takeCancellation(),{object:'A',revision:7,sequence:x.r.sequence,proof:sha('c')})
 assert.equal(x.a.takeCancellation(),null);x.d.p.isConnected=false;h.records([],[x.d.p]);const alt=h.dialog(x.r.sequence,false)
 assert.equal(x.a.bindDialog(alt.p,h.live),false);alt.apply.focus()
 assert.equal(x.a.confirm({ready:x.ready,confirm:true},h.live).command,null)
 const j=fixture(),y=start(j);assert.equal(y.a.bindDialog(y.d.p,j.live),false);assert.equal(y.a.stage(),'retired')
})
test('bound ref deletion or detach-reattach same element cannot resurrect by marker nor reference',()=>{
 for(const replace of [true,false]){
  const h=fixture(),x=ready(h);assert.ok(x.ready)
  x.d.p.isConnected=false;h.records([],[x.d.p]);let target
  if(replace){target=h.dialog(x.r.sequence,false)}else{x.d.p.isConnected=true;h.records([x.d.p]);target=x.d}
  target.apply.focus()
  assert.equal(x.a.confirm({ready:x.ready,confirm:true},h.live).command,null);assert.equal(x.a.stage(),'retired')
  if(typeof x.a.bindDialog==='function')assert.equal(x.a.bindDialog(target.p,h.live),false)
 }
})


test('ordered selected final ID must be actual history active; do not reorder/invent active to match stock request',()=>{
 const h=fixture();h.live.selected=[0,1] // history still [1,0], actual active remains 0
 const before=[...h.live.selected]
 assert.equal(h.draft.capture(h.live),null);assert.deepEqual(h.live.selected,before);assert.deepEqual(h.live.history,[1,0]);assert.equal(h.live.activeFace,0)
 const j=fixture();j.live.selected=[0,1];j.live.history=[0,1];j.live.activeFace=1
 const scope=j.draft.capture(j.live);assert.ok(scope);assert.deepEqual(scope.snapshot.selection,{mode:'f',ids:[0,1],activeFace:1,angle:'DEFAULT_180'})
 // The positive is the exact shape used by previously measured native v6; no native here.
})
