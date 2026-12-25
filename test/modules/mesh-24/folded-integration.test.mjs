import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import * as T from 'three'
import {strip,fixture,endpoints,mix} from './folded-fixture.mjs'
import {createKnifeViewport} from '../../../src/modules/mesh-21/knife-viewport.mjs'
import * as single from '../../../src/modules/mesh-21/knife-write.mjs'
import * as multi from '../../../src/modules/mesh-22/knife-path-write.mjs'
import * as fold from '../../../src/modules/mesh-24/folded-write.mjs'
import {traceFoldedPath} from '../../../src/modules/mesh-24/folded-path.mjs'
import {foldedRouteIntent} from '../../../src/modules/mesh-24/folded-route.mjs'

const raw=strip([0,35]),mesh={...raw,name:'Knife 两面',editable:true,knifeBlock:null,knifePathBlock:null,
  knifeFoldedPathBlock:null,count:[6,7,2]}
const f=fixture(mesh,{perspective:false,position:[0,9,0]}),[a,b]=endpoints(mesh,.4,.6)
const route=traceFoldedPath(f.value,a,b).result
const data={faces:route.faces,points:route.points}
const vertices=[...mesh.vertices,...route.local]
const faces=[[0,2,7,6],[6,7,3,1],[2,4,8,7],[7,8,5,3]]
const map=new Map()
for(const f of faces)for(let i=0;i<f.length;i++){
 const pair=[f[i],f[(i+1)%f.length]].sort((a,b)=>a-b);map.set(pair.join(':'),pair)
}
const allEdges=[...map.values()],cut=[allEdges.findIndex(e=>e.includes(6)&&e.includes(7)),allEdges.findIndex(e=>e.includes(7)&&e.includes(8))]
const receipt={revision:8,mesh:{...mesh,vertices,edges:allEdges,faces,count:[9,12,4]},selected:cut,
 knifeFoldedPathResult:{edges:cut,vertices:[6,7,8],faces:[[0,1],[2,3]],delta:[3,5,2]}}
const live={enabled:true,epoch:4,revision:7,object:mesh.name,mesh},scope=single.captureKnifeScope(live)
test('folded command and ordered receipt are capability-gated; reject wrong shared edge or stale state',()=>{
 assert.deepEqual(fold.knifeFoldedCommand(scope,live,data),{op:'knife_folded_path',object:mesh.name,revision:7,data})
 assert.equal(fold.knifeFoldedCommand(scope,{...live,revision:8},data),null)
 assert.equal(fold.knifeFoldedCommand(scope,live,{...data,points:[data.points[0],{v:2},data.points[2]]}),null)
 const old={...live,mesh:{...mesh,knifeFoldedPathBlock:undefined}}
 assert.equal(fold.knifeFoldedCommand(single.captureKnifeScope(old),old,data),null)
 assert.equal(fold.validKnifeFoldedReceipt(receipt,scope,data),true)
 assert.equal(fold.validKnifeFoldedReceipt({...receipt,selected:[...cut].reverse()},scope,data),false)
})
test('actual Three viewport two/three points on physical fold and native command only on Enter; old and coplanar remain unchanged',()=>{
 const group=new T.Group(),tri=mesh.faces.flatMap((f,i)=>[[f[0],f[1],f[2],i],[f[0],f[2],f[3],i]])
 let object=mesh,commits=[],feedback=[]
 const ui=createKnifeViewport({group,readView:()=>({mesh:object,camera:f.camera,sourceTriangles:tri,rect:{width:960,height:600},context:[]}),
   frame(){},commit:x=>commits.push(x),feedback:x=>feedback.push(x)})
 const p=f.px(mix(mix(mesh.vertices[0],mesh.vertices[1],.4),mix(mesh.vertices[2],mesh.vertices[3],.4),.003))
 const q=f.px(mix(mix(mesh.vertices[4],mesh.vertices[5],.6),mix(mesh.vertices[2],mesh.vertices[3],.6),.003))
 assert.equal(ui.begin(),null);ui.click(p);ui.click(q);assert.equal(commits.length,0)
 assert.match(feedback.at(-1),/折面/u)
 const attr=group.children[0].children[0].geometry.attributes.position
 assert.equal(attr.count,3);assert.ok(Math.abs(attr.getY(2)-attr.getY(1))>.1)
 ui.cancel();assert.equal(commits.length,0)
 assert.equal(ui.begin(),null);ui.click(p);ui.click(q);assert.equal(ui.confirm(),true)
 assert.equal(commits[0].points.length,3)
 object={...mesh,knifeFoldedPathBlock:undefined}
 assert.equal(ui.begin(),null);ui.click(p);ui.click(q);assert.equal(ui.confirm(),false);assert.equal(commits.length,1)
 ui.close()
 const flat=strip([0,0]),v=fixture(flat),[x,y]=endpoints(flat)
 // Prepared actual anchors are required by original path planner.
 const {view}= {view:v.value}
 const result=traceFoldedPath(view,x,y).result
 const endpointsReal=[0,result.local.length-1].map((i,k)=>({face:k,wire:result.points[i],local:result.local[i],clip:v.clip(result.local[i]),ends:[...flat.edges[result.points[i].e]]}))
 const standard=foldedRouteIntent(view,...endpointsReal,true,true)
 assert.equal(standard.value.points.length,2);assert.equal(standard.folded,undefined)
})
const project=new URL('../../../',import.meta.url),require=createRequire(new URL('package.json',project))
const {ref,shallowRef,computed}=require('vue')
const source=await readFile(new URL('src/App.vue',project),'utf8'),appParsed=parseVueApp(source)
function app(){
  const names=['desc','edit','knifeScope','knifeLiveState','knifeCanStart','knifeModalPresent','startKnife',
    'stopKnife','knifeOutside','knifeBlur','writeKnife']
  const state=ref({revision:7,mesh,objects:[{name:mesh.name,kind:'MESH'}],context:[]})
  const posts=[],accepted=[],mode=ref('f')
  const args={beautifyOwner:ref(null),beautifyEntry:null,objectDeleteOpen:ref(false),objectKeepOffsetOwner:shallowRef(null),objectIndividualSnapOwner:shallowRef(null),objectActiveSnapOwner:shallowRef(null),geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),
    ...single,...multi,...fold,ref,shallowRef,computed,state,mesh:computed(()=>state.value.mesh),name:ref(mesh.name),
    vertexGroupDocumentEpoch:ref(4),operandWire:ref(''),writable:ref(true),display:ref('edit'),tool:ref('select'),
    modelLocked:ref(false),shading:ref('SOLID'),xray:ref(false),previewing:ref(false),inCamera:ref(false),
    localTarget:ref(null),pendingFrame:ref(null),insetActive:ref(false),extrudeActive:ref(false),slideVertexActive:ref(false),
    duplicatePlacement:ref(null),duplicateElementsActive:ref(false),numericTransform:ref(null),meshContextOpen:ref(false),
    opSearchOpen:ref(false),regionPending:ref(false),status:ref(''),err:ref(''),vp:{beginKnife(){return null},clearKnife(){},hasGrab(){return false}},
    host:ref({querySelector(){return {focus(){}}}}),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),globalThis:{document:{querySelector(){return null}}},
    readOnlyObject:ref(null),online:ref(true),busy:ref(false),mode,objectPicked:ref(true),sel:ref([0]),
    meshPickHistory:shallowRef([0]),auth:'test',
    api(url,opts){assert.equal(url,'/api/edit');return new Promise(resolve=>posts.push({wire:JSON.parse(opts.body),resolve}))},
    accept(result,fit,selection){accepted.push({mode:mode.value,fit,selection});state.value=result}
  }
  const actual=runAppExtraction(appDeclarations(appParsed,names),args,names,{auditNames:names.filter(name=>name!=='edit')})
  return {...actual,...args,posts,accepted}
}

test('actual App revision transport dispatches folded and trusts only exact ordered shared-edge receipt before EDGE',async()=>{
 const x=app();x.startKnife();const pending=x.writeKnife(data)
 assert.equal(x.posts[0].wire.op,'knife_folded_path');assert.equal(x.mode.value,'f')
 x.posts[0].resolve(receipt);await pending
 assert.deepEqual(x.accepted,[{mode:'e',fit:false,selection:cut}])
 const y=app();y.startKnife();const bad=y.writeKnife(data)
 y.posts[0].resolve({...receipt,selected:[...cut].reverse()});await bad
 assert.equal(y.accepted.length,0);assert.equal(y.mode.value,'f')
})
test('folded triangle terminal may use the independent 3-side shape without widening single-face Knife',()=>{
 const m=strip([0,35]);m.faces[0]=[0,2,3];m.edges.push([0,3])
 const v=fixture(m,{perspective:false,position:[0,9,0]})
 const e=m.edges.findIndex(pair=>pair.includes(0)&&pair.includes(3))
 const a={face:0,wire:{e,from:0,t:.3}},b=endpoints(m,.4,.4)[1]
 const r=traceFoldedPath(v.value,a,b)
 assert.equal(r.reason,null,r.reason);assert.deepEqual(r.result.faces,[0,1])
})
