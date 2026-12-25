import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import * as T from 'three'
import {grid,meshFrom,ends,fixture} from './knife-path-fixture.mjs'
import {createKnifeViewport} from '../../../src/modules/mesh-21/knife-viewport.mjs'
import * as single from '../../../src/modules/mesh-21/knife-write.mjs'
import * as multi from '../../../src/modules/mesh-22/knife-path-write.mjs'
import {traceKnifePath} from '../../../src/modules/mesh-22/knife-path.mjs'

const raw=grid(2)
const mesh={...raw,name:'Knife 两面',editable:true,knifeBlock:null,knifePathBlock:null,count:[6,7,2]}
const [a,b]=ends(mesh,.4,.5)
const data={faces:[0,1],points:[a.wire,b.wire]}
const selected=(m,a,b)=>m.edges.findIndex(e=>e.includes(a)&&e.includes(b))
const next=meshFrom([...mesh.vertices,[0,.4,0],[1,.45,0],[2,.5,0]],
  [[0,1,7,6],[6,7,4,3],[1,2,8,7],[7,8,5,4]])
const edges=[selected(next,6,7),selected(next,7,8)],changed={...mesh,...next,count:[9,12,4]}
const receipt={revision:8,mesh:changed,selected:edges,knifePathResult:{edges,vertices:[6,7,8],faces:[[0,1],[2,3]],delta:[3,5,2]}}
const live={enabled:true,epoch:4,revision:7,object:mesh.name,mesh}
const scope=single.captureKnifeScope(live)

test('K path command is capability-gated and sends only both original terminals; exact ordered native chain required in readback',()=>{
  assert.deepEqual(multi.knifePathCommand(scope,live,data),{op:'knife_path',object:mesh.name,revision:7,data})
  assert.equal(multi.knifePathCommand(scope,{...live,revision:8},data),null)
  const old={...live,mesh:{...mesh,knifePathBlock:undefined}}
  assert.equal(multi.knifePathCommand(single.captureKnifeScope(old),old,data),null)
  assert.equal(multi.knifePathCommand(scope,live,{...data,crossings:[{e:1,from:0,t:.4}]}),null)
  assert.equal(multi.knifePathCommand(scope,live,{...data,faces:[0,0]}),null)
  assert.equal(multi.knifePathCommand(scope,live,{...data,points:[a.wire,{v:0}]}),null)
  assert.equal(multi.validKnifePathReceipt(receipt,scope,data),true)
  for(const patch of [{selected:[...edges].reverse()},{mesh:{...changed,count:[9,11,4]}},
    {knifePathResult:{...receipt.knifePathResult,delta:[2,5,2]}},
    {knifePathResult:{...receipt.knifePathResult,faces:[[0,1],[0,3]]}},
    {knifePathResult:{...receipt.knifePathResult,vertices:[6,8,7]}},
    {revision:7}]){
    assert.equal(multi.validKnifePathReceipt({...receipt,...patch},scope,data),false)
  }
})

test('one actual Three K draft automatically branches by the two clicked faces; same-face and old-engine behavior stay single',()=>{
  const camera=new T.OrthographicCamera(-1.42,1.42,.95,-.95,.05,40)
  camera.position.set(1,6,-.5);camera.up.set(0,0,-1);camera.lookAt(1,0,-.5);camera.updateMatrixWorld()
  const group=new T.Group(),width=960,height=600,tri=[[0,1,4,0],[0,4,3,0],[1,2,5,1],[1,5,4,1]]
  const click=(x,y)=>{const p=new T.Vector3(x,0,-y).project(camera);return [(1+p.x)*width/2,(1-p.y)*height/2]}
  let object=mesh,commits=[],feedback=[]
  const ui=createKnifeViewport({group,readView:()=>({mesh:object,camera,sourceTriangles:tri,
    rect:{width,height},context:[]}),frame(){},commit:data=>commits.push(data),feedback:s=>feedback.push(s)})
  assert.equal(ui.begin(),null);ui.click(click(.003,.4));ui.click(click(1.997,.5))
  assert.equal(commits.length,0)
  assert.equal(group.children[0].children[0].geometry.attributes.position.count,3)
  assert.match(feedback.at(-1),/2 个共面/u)
  assert.equal(ui.confirm(),true)
  assert.deepEqual(Object.keys(commits[0]),['faces','points'])
  assert.deepEqual(commits[0].faces,[0,1])
  assert.equal(ui.begin(),null);ui.click(click(.003,.4));ui.click(click(.997,.53));assert.equal(ui.confirm(),true)
  assert.deepEqual(Object.keys(commits[1]),['face','points']);assert.equal(commits[1].face,0)
  object={...mesh,knifePathBlock:undefined}
  assert.equal(ui.begin(),null);ui.click(click(.003,.4));ui.click(click(1.997,.5));assert.match(feedback.at(-1),/同一个原始面/u)
  assert.equal(ui.confirm(),false);assert.equal(commits.length,2)
  ui.click(click(.997,.53));assert.equal(ui.confirm(),true);assert.equal(commits[2].face,0)
  ui.close()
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
    ...single,...multi,ref,shallowRef,computed,state,mesh:computed(()=>state.value.mesh),name:ref(mesh.name),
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
test('actual App commits knife_path via normal revision transport, switches to EDGE only after a verified native receipt',async()=>{
  const x=app();x.startKnife()
  assert.equal(x.posts.length,0);assert.equal(x.mode.value,'f')
  const pending=x.writeKnife(data)
  assert.equal(x.mode.value,'f');assert.equal(x.posts.length,1)
  assert.deepEqual(x.posts[0].wire,{op:'knife_path',revision:7,object:mesh.name,data})
  x.posts[0].resolve(receipt);await pending
  assert.deepEqual(x.accepted,[{mode:'e',fit:false,selection:edges}]);assert.equal(x.mode.value,'e')
  const y=app();y.startKnife()
  const bad=y.writeKnife(data)
  y.posts[0].resolve({...receipt,selected:[...edges].reverse()});await bad
  assert.equal(y.accepted.length,0);assert.equal(y.mode.value,'f');assert.match(y.err.value,/不要重复提交/u)
  const z=app();z.startKnife();z.stopKnife();await z.writeKnife(data)
  assert.equal(z.posts.length,0)
})
test('production path module and prepared depth both use exact adjacent geometry without leaking derived crossings',()=>{
  const {view}=fixture(mesh)
  const route=traceKnifePath(view,a,b)
  assert.equal(route.reason,null,route.reason)
  assert.deepEqual(route.result.faces,[0,1])
  assert.ok(route.result.crossings[0].point.t>.4&&route.result.crossings[0].point.t<.5)
})
test('vertex-to-vertex path receipt reuses both original terminals and still demands every native segment',()=>{
  const data={faces:[0,1],points:[{v:0},{v:5}]}
  const n=meshFrom([...mesh.vertices,[1,.5,0]],[[0,1,6],[0,6,4,3],[1,2,5,6],[6,5,4]])
  const cut=[selected(n,0,6),selected(n,6,5)]
  const result={revision:8,mesh:{...mesh,...n,count:[7,10,4]},selected:cut,
    knifePathResult:{edges:cut,vertices:[0,6,5],faces:[[0,1],[2,3]],delta:[1,3,2]}}
  assert.equal(multi.validKnifePathReceipt(result,scope,data),true)
  assert.equal(multi.validKnifePathReceipt({...result,knifePathResult:{...result.knifePathResult,delta:[3,5,2]}},scope,data),false)
})
