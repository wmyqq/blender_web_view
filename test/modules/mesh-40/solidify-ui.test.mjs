import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import * as logic from '../../../src/modules/mesh-40/solidify-faces.mjs'
const vertices=[[-2,-1,0],[0,-1,0],[2,-1,0],[-2,1,0],[0,1,0],[2,1,0]]
const mesh={name:'Disc',vertices,edges:[[0,3],[0,1],[1,4],[3,4],[1,2],[2,5],[4,5]],faces:[[0,1,4,3],[1,2,5,4]],
  solidifyFacesBlock:null,uvInfo:{maps:[{name:'Original UV'}]},hidden:{v:[],e:[],f:[]}}
const live={enabled:true,mesh,object:mesh.name,revision:3,epoch:1,workspace:'layout',mode:'f',ids:[1,0]}
const scope=logic.solidifyFacesEligibility(live).scope,draft=logic.solidifyFacesDefaults(scope),command=logic.solidifyFacesCommand(scope,live,draft)
const after={...mesh,vertices:[...vertices,[-2,-1,-.25],[-2,1,-.25],[0,1,-.25],[0,-1,-.25],[2,1,-.25],[2,-1,-.25]],
  edges:[...mesh.edges,[6,7],[7,8],[9,8],[6,9],[8,10],[11,10],[9,11],[3,7],[6,0],[2,11],[10,5],[4,8],[9,1]],
  faces:[...mesh.faces,[6,7,8,9],[9,8,10,11],[0,3,7,6],[5,2,11,10],[3,4,8,7],[1,0,6,9],[4,5,10,8],[2,1,9,11]]}
const reply={revision:4,mesh:after,selected:[2,3],solidifyFaces:{before:[6,7,2],after:[12,20,10],thickness:.25,faces:[2,3],originalFaces:[0,1],
 sideFaces:[4,5,6,7,8,9],sideUvCollapsed:true,
 vertexSources:[0,1,2,3,4,5,0,3,4,1,5,2],originalVertices:[0,1,2,3,4,5],capVertices:[6,9,11,7,8,10],
 edgeSources:[0,1,2,3,4,5,6,0,3,2,1,6,5,4,null,null,null,null,null,null],
 faceSources:[0,1,0,1,0,1,0,0,1,1]}}
reply.solidifyFaces.cornerSources=after.faces.flatMap((f,i)=>f.map(v=>{
 const donor=reply.solidifyFaces.faceSources[i],sourceV=reply.solidifyFaces.vertexSources[v]
 return donor*4+mesh.faces[donor].indexOf(sourceV)
}))
test('partial original face selection and signed local thickness bounded by native range',()=>{
 assert.ok(scope);assert.deepEqual(scope.after,[12,20,10]);assert.equal(scope.max,10000)
 assert.ok(logic.solidifyFacesEligibility({...live,ids:[0]}).scope)
 assert.equal(logic.solidifyFacesCommand(scope,live,{thickness:'-.25'}).data.thickness,-.25)
 assert.deepEqual(command,{op:'solidify_faces',object:mesh.name,data:{mode:'f',ids:[1,0],thickness:.25}})
 for(const bad of ['0','-0','NaN','Infinity','1e10',''])assert.equal(logic.solidifyFacesCommand(scope,live,{thickness:bad}),null)
 for(const bad of [{mode:'v'},{ids:[]},{ids:[1,1]},{enabled:false},{mesh:{...mesh,solidifyFacesBlock:'closed shell'}},
  {mesh:{...mesh,hidden:{v:[0]}}},{mesh:{...mesh,solidifyFacesBlock:undefined}}])
  assert.equal(logic.solidifyFacesEligibility({...live,...bad}).scope,null)
 for(const stale of [{revision:4},{epoch:2},{workspace:'model'},{ids:[0,1]}])assert.equal(logic.solidifyFacesCommand(scope,{...live,...stale},draft),null)
})
test('actual authored native topology receipt and selected reverse cap; reject malformed mapping',()=>{
 assert.equal(logic.validSolidifyFacesReceipt(reply,scope,command.data),true)
 for(const corrupt of [
  x=>x.revision--,x=>x.selected=[0,1],x=>x.solidifyFaces.faces=[0,1],x=>x.solidifyFaces.originalFaces=[2,3],
  x=>x.solidifyFaces.faceSources[4]=1,x=>x.solidifyFaces.cornerSources[8]=1,x=>x.solidifyFaces.sideUvCollapsed=false,
  x=>x.solidifyFaces.sideFaces.reverse(),x=>x.mesh.edges[19]=[0,9],x=>x.mesh.faces[2].reverse(),
  x=>x.mesh.vertices[6]=[-2,-1,0],x=>x.mesh.hidden.v=[1]
 ]){const r=structuredClone(reply);corrupt(r);assert.equal(logic.validSolidifyFacesReceipt(r,scope,command.data),false)}
})
const require=createRequire(new URL('../../../package.json',import.meta.url)),Vue=require('vue'),{parse,compileScript,compileTemplate}=require('@vue/compiler-sfc')
const txt=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),appParsed=parseVueApp(txt),script=appParsed.source
function app(t,actualEdit=false){
 const names=[...(actualEdit?['desc','edit']:[]),'solidifyFacesOpen','solidifyFacesEpoch','solidifyFacesLive','solidifyFacesEligible','openSolidifyFaces','closeSolidifyFaces','interruptSolidifyFaces','applySolidifyFaces']
 const chosen=appDeclarations(appParsed,names,{watchTargets:['solidifyFacesEligible']})
 const generation=appParsed.body.filter(n=>n.expression?.callee?.name==='watch'&&script.slice(n.start,n.end).includes('solidifyFacesEpoch++'))
 assert.equal(generation.length,1)
 const nodes=appParsed.body.filter(n=>chosen.nodes.includes(n)||generation.includes(n))
 const picked={...chosen,nodes,code:nodes.map(n=>script.slice(n.start,n.end)).join('\n')}
 const {ref,shallowRef,computed,watch}=Vue,calls=[],accepts=[],flag={grab:false,modal:false}
 const state=ref({revision:3,mesh})
 const args={vertexCreaseOpen:ref(false),objectDeleteOpen:ref(false),...logic,ref,shallowRef,computed,watch,mesh:computed(()=>state.value.mesh),state,name:ref(mesh.name),mode:ref('f'),
  sel:ref([...live.ids]),workspace:ref('layout'),vertexGroupDocumentEpoch:ref(1),canTopologyPreview:ref(true),localTarget:ref(null),
  insetActive:ref(false),extrudeActive:ref(false),slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),
  regionPending:ref(false),knifeScope:ref(null),proportionalSession:ref(null),gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),
  pendingFrame:ref(null),meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),tool:ref('select'),display:ref('edit'),
  previewing:ref(false),inCamera:ref(false),vp:{hasGrab:()=>flag.grab},knifeModalPresent:()=>flag.modal,
  objectSelection:ref({selected:[mesh.name],active:mesh.name}),objectPicked:ref(true),modelLocked:ref(false),readOnlyObject:ref(null),online:ref(true),busy:ref(false),
  numericTransform:ref(null),meshPickHistory:ref([]),auth:'fixture',status:ref(''),err:ref(''),
  api(url,opt){return new Promise(resolve=>calls.push({url,wire:JSON.parse(opt.body),resolve}))},
  accept(r,fit,ids){accepts.push(ids);state.value=r}}
 if(!actualEdit)args.edit=(...params)=>calls.push(params)
 const effect=Vue.effectScope();t.after(()=>effect.stop())
 const expose=['solidifyFacesOpen','solidifyFacesSession','solidifyFacesDraft','openSolidifyFaces','applySolidifyFaces','closeSolidifyFaces','interruptSolidifyFaces','solidifyFacesEligible']
 const actual=effect.run(()=>runAppExtraction(picked,args,expose,{auditNames:names.filter(n=>n!=='edit')}))
 return {...args,...actual,calls,accepts,flag}
}
test('actual App scope/dialog stale selection and single native request',t=>{
 const a=app(t)
 assert.match(txt,/add\('solidify-faces','面实体化',\['Solidify Faces'/)
 a.flag.grab=true;assert.equal(a.openSolidifyFaces(),false);a.flag.grab=false
 for(const flag of ['individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','spinWireOpen','outsetOpen']){
  a[flag].value=true;assert.equal(a.openSolidifyFaces(),false);a[flag].value=false
  assert.ok(a.openSolidifyFaces());a[flag].value=true;assert.equal(a.solidifyFacesOpen.value,false);a[flag].value=false
 }
 assert.ok(a.openSolidifyFaces());a.sel.value=[0];a.sel.value=[1,0];assert.equal(a.solidifyFacesOpen.value,false)
 assert.ok(a.openSolidifyFaces());a.workspace.value='model';a.workspace.value='layout';assert.equal(a.solidifyFacesOpen.value,false)
 assert.ok(a.openSolidifyFaces());a.solidifyFacesDraft.value={thickness:'0'}
 a.applySolidifyFaces({scope:a.solidifyFacesSession.value,draft:a.solidifyFacesDraft.value})
 assert.equal(a.calls.length,0)
 a.solidifyFacesDraft.value=draft
 const captured={scope:a.solidifyFacesSession.value,draft:a.solidifyFacesDraft.value}
 a.applySolidifyFaces(captured);a.applySolidifyFaces(captured)
 assert.equal(a.calls.length,1);assert.deepEqual(a.calls[0].slice(0,3),['solidify_faces',command.data,mesh.name])
})
test('actual Vue modal exposes native thickness, warning collapsed side UV, not modifier',async()=>{
 const file='SolidifyFacesDialog.vue',src=await readFile(new URL('../../../src/modules/mesh-40/'+file,import.meta.url),'utf8')
 const {descriptor,errors}=parse(src);assert.deepEqual(errors,[])
 const compiled=compileScript(descriptor,{id:'solidify-faces'})
 assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:file,id:'solidify-faces',compilerOptions:{bindingMetadata:compiled.bindings}}).errors,[])
 assert.match(src,/UV，沿原边折叠、面积为零/);assert.match(src,/不添加修改器/);assert.match(src,/:disabled="!valid"/)
})

test('actual App native receipt gate validates write, competing modal ABA, blur and malformed receipt without Blender',async t=>{
 // Explicit synthetic contract receipt from the same topology fixture; native HTTP is separate.
 for(const kind of ['good','competing-modal','outset-ABA','blur','malformed']){
  const a=app(t,true);assert.ok(a.openSolidifyFaces())
  const captured={scope:a.solidifyFacesSession.value,draft:a.solidifyFacesDraft.value}
  const pending=a.applySolidifyFaces(captured);await a.applySolidifyFaces(captured)
  assert.equal(a.calls.length,1);assert.deepEqual(a.calls[0].wire,{op:'solidify_faces',object:mesh.name,revision:3,data:command.data})
  if(kind==='competing-modal'){a.degenerateDissolveOpen.value=true;a.degenerateDissolveOpen.value=false}
  if(kind==='outset-ABA'){a.outsetOpen.value=true;a.outsetOpen.value=false}
  if(kind==='blur')a.interruptSolidifyFaces()
  const result=structuredClone(reply);if(kind==='malformed')result.solidifyFaces.faces=[0,1]
  a.calls[0].resolve(result);await pending
  if(kind==='good')assert.deepEqual(a.accepts, [reply.selected])
  else{assert.equal(a.accepts.length,0);assert.match(a.err.value,/不要重复提交/)}
 }
})
