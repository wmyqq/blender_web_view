import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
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
 sideFaces:[4,5,6,7,8,9],vol:2,normal:[0,0,1],sideUvCollapsed:true}}
test('full explicit original face selection and positive local thickness bounded by min edge',()=>{
 assert.ok(scope);assert.deepEqual(scope.after,[12,20,10]);assert.equal(scope.max,.5)
 assert.deepEqual(command,{op:'solidify_faces',object:mesh.name,data:{mode:'f',ids:[1,0],thickness:.25}})
 for(const bad of ['0','-.25','.51','NaN','Infinity','1e10',''])assert.equal(logic.solidifyFacesCommand(scope,live,{thickness:bad}),null)
 for(const bad of [{mode:'v'},{ids:[0]},{ids:[1,1]},{enabled:false},{mesh:{...mesh,solidifyFacesBlock:'closed shell'}},
  {mesh:{...mesh,hidden:{v:[0]}}},{mesh:{...mesh,solidifyFacesBlock:undefined}}])
  assert.equal(logic.solidifyFacesEligibility({...live,...bad}).scope,null)
 for(const stale of [{revision:4},{epoch:2},{workspace:'model'},{ids:[0,1]}])assert.equal(logic.solidifyFacesCommand(scope,{...live,...stale},draft),null)
})
test('actual authored native topology receipt and selected reverse cap; reject malformed mapping',()=>{
 assert.equal(logic.validSolidifyFacesReceipt(reply,scope,command.data),true)
 for(const corrupt of [
  x=>x.revision--,x=>x.selected=[0,1],x=>x.solidifyFaces.faces=[0,1],x=>x.solidifyFaces.originalFaces=[2,3],
  x=>x.solidifyFaces.vol=undefined,x=>x.solidifyFaces.normal=[0,0],x=>x.solidifyFaces.sideUvCollapsed=false,
  x=>x.solidifyFaces.sideFaces.reverse(),x=>x.mesh.edges[19]=[0,9],x=>x.mesh.faces[2].reverse(),
  x=>x.mesh.vertices[6][2]=.25,x=>x.mesh.hidden.v=[1]
 ]){const r=structuredClone(reply);corrupt(r);assert.equal(logic.validSolidifyFacesReceipt(r,scope,command.data),false)}
})
const require=createRequire(new URL('../../../package.json',import.meta.url)),Vue=require('vue'),{parse,babelParse,compileScript,compileTemplate}=require('@vue/compiler-sfc')
const txt=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),script=parse(txt).descriptor.scriptSetup.content
function app(t){
 const names=['solidifyFacesOpen','solidifyFacesEpoch','solidifyFacesLive','solidifyFacesEligible','openSolidifyFaces','closeSolidifyFaces','applySolidifyFaces']
 const picked=babelParse(script,{sourceType:'module'}).program.body.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
  n.expression?.callee?.name==='watch'&&/solidifyFacesEligible|solidifyFacesEpoch\+\+/.test(script.slice(n.start,n.end)))
 const {ref,shallowRef,computed,watch}=Vue,calls=[],flag={grab:false,modal:false}
 const state=ref({revision:3,mesh})
 const args={...logic,ref,shallowRef,computed,watch,mesh:computed(()=>state.value.mesh),state,name:ref(mesh.name),mode:ref('f'),
  sel:ref([...live.ids]),workspace:ref('layout'),vertexGroupDocumentEpoch:ref(1),canTopologyPreview:ref(true),localTarget:ref(null),
  insetActive:ref(false),extrudeActive:ref(false),slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),
  regionPending:ref(false),knifeScope:ref(null),proportionalSession:ref(null),gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),
  pendingFrame:ref(null),meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),tool:ref('select'),display:ref('edit'),
  previewing:ref(false),inCamera:ref(false),vp:{hasGrab:()=>flag.grab},knifeModalPresent:()=>flag.modal,edit(...params){calls.push(params)}}
 const effect=Vue.effectScope();t.after(()=>effect.stop())
 const fn=new Function(...Object.keys(args),picked.map(n=>script.slice(n.start,n.end)).join('\n')+
  '\nreturn {solidifyFacesOpen,solidifyFacesSession,solidifyFacesDraft,openSolidifyFaces,applySolidifyFaces,closeSolidifyFaces,solidifyFacesEligible}')
 return {...args,...effect.run(()=>fn(...Object.values(args))),calls,flag}
}
test('actual App scope/dialog stale selection and single native request',t=>{
 const a=app(t)
 assert.match(txt,/add\('solidify-faces','面实体化',\['Solidify Faces'/)
 a.flag.grab=true;assert.equal(a.openSolidifyFaces(),false);a.flag.grab=false
 assert.ok(a.openSolidifyFaces());a.sel.value=[0];a.sel.value=[1,0];assert.equal(a.solidifyFacesOpen.value,false)
 assert.ok(a.openSolidifyFaces());a.workspace.value='model';a.workspace.value='layout';assert.equal(a.solidifyFacesOpen.value,false)
 assert.ok(a.openSolidifyFaces());a.solidifyFacesDraft.value={thickness:'-.25'}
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
 assert.match(src,/UV 沿原边折叠、面积为零/);assert.match(src,/不添加修改器/);assert.match(src,/:disabled="!valid"/)
})
