import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import fs from 'node:fs/promises'
import * as T from 'three'
import {KNIFE_TRI_LIMIT,knifeEdgeFactor,prepareKnifeProjection,knifeAnchorAt,knifeChord} from '../../../src/modules/mesh-21/knife-projection.mjs'
import {createKnifeViewport} from '../../../src/modules/mesh-21/knife-viewport.mjs'
import * as write from '../../../src/modules/mesh-21/knife-write.mjs'

const vertices=[[-.6,-.6,0],[.6,-.6,0],[.6,.6,0],[-.6,.6,0]]
const mesh={name:'矩形',editable:true,knifeBlock:null,count:[4,4,1],vertices,edges:[[0,1],[1,2],[2,3],[3,0]],
  faces:[[0,1,2,3]],hidden:{v:[],e:[],f:[]}}
const tri=[[0,1,2,0],[0,2,3,0]],size={width:400,height:400}
const clip=vertices.map(v=>[...v,1])
const projection=(options={})=>prepareKnifeProjection({mesh,clip,sourceTriangles:tri,contextTriangles:[],...size,...options})
const snap=(view,p,face=null)=>{
  const h=knifeAnchorAt(view,p,face)
  assert.equal(h.reason,null,h.reason);return h.value
}
const chord=(view,a,b)=>{
  const c=knifeChord(view,a,b)
  assert.equal(c.reason,null,c.reason);return c.value
}
test('K anchors use original cycle edges or vertices, perspective-correct t, never the triangulation diagonal',()=>{
  const v=projection().value
  const a=snap(v,[200,81]),b=snap(v,[319,200],0)
  assert.deepEqual(chord(v,a,b),{face:0,points:[{e:2,from:2,t:.5},{e:1,from:1,t:.5}]})
  const v0=snap(v,[82,318]),v2=snap(v,[318,82])
  assert.deepEqual(chord(v,v0,v2),{face:0,points:[{v:0},{v:2}]})
  assert.match(knifeAnchorAt(v,[200,200]).reason,/仅可吸附/u)
  assert.ok(knifeChord(v,a,snap(v,[170,81],0)).reason)
  assert.equal(knifeEdgeFactor(.5,1,3),.25)
  const scaled=clip.map((p,i)=>p.map(x=>x*[1,3,3,1][i]))
  const p=projection({clip:scaled}).value
  assert.equal(snap(p,[200,81]).wire.t,.75)
})
test('K refuses thin midpoint occlusion despite both endpoints visible; behind context does not occlude',()=>{
  const thin=z=>[[[-.15,-.008,z,1],[.15,-.008,z,1],[.15,.008,z,1]],
    [[-.15,-.008,z,1],[.15,.008,z,1],[-.15,.008,z,1]]]
  for(const [z,blocked] of [[-.4,true],[.4,false]]){
    const view=projection({contextTriangles:thin(z)}).value
    const a=snap(view,[200,81]),b=snap(view,[200,319],0)
    assert.equal(!!knifeChord(view,a,b).reason,blocked)
  }
  const cover=[[[-.2,.50,-.2,1],[.2,.5,-.2,1],[0,.8,-.2,1]]]
  assert.match(knifeAnchorAt(projection({contextTriangles:cover}).value,[200,81]).reason,/被遮挡/u)
})
test('K rejects context depth ties and mesh/clip ambiguity; handles edge-on incident side at orthographic anchor',()=>{
  const coincident=[tri[0].slice(0,3).map(i=>clip[i])]
  assert.ok(knifeAnchorAt(projection({contextTriangles:coincident}).value,[318,200]).reason)
  assert.ok(projection({contextTriangles:Array.from({length:KNIFE_TRI_LIMIT},()=>coincident[0])}).reason)
  assert.ok(knifeAnchorAt(projection({mesh:{...mesh,hidden:{v:[3],e:[],f:[]}}}).value,[200,81]).reason)
  const bad=[...clip];bad[3]=[-1.2,.6,0,1]
  assert.ok(knifeAnchorAt(projection({clip:bad}).value,[200,81]).reason)
  const mock={...mesh,vertices:[...vertices,[.6,-.6,.5],[.6,.6,.5]],
    edges:[...mesh.edges,[1,4],[4,5],[5,2]],faces:[mesh.faces[0],[1,4,5,2]]}
  const view=projection({mesh:mock,clip:mock.vertices.map(p=>[...p,1]),
    sourceTriangles:[...tri,[1,4,5,1],[1,5,2,1]]}).value
  assert.ok(chord(view,snap(view,[200,81]),snap(view,[319,200],0)))
})
test('Three overlay renders confirmed preview without picking or writes; Esc/view change cancel; Enter commits once',()=>{
  const group=new T.Group(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,10)
  cam.position.set(0,5,0);cam.up.set(0,0,-1);cam.lookAt(0,0,0);cam.updateMatrixWorld()
  let writes=[],messages=[],cancels=[],frames=0
  const ui=createKnifeViewport({group,frame(){frames++},feedback:x=>messages.push(x),canceled:x=>cancels.push(x),
    readView:()=>({mesh,camera:cam,sourceTriangles:tri,context:[],rect:size}),commit:x=>writes.push(x)})
  assert.equal(ui.begin(),null)
  ui.move([200,81],0)
  const hover=group.children[0].children
  assert.equal(hover.length,1)
  assert.equal(hover[0].material.color.getHex(),0x84dac1)
  assert.equal(hover[0].geometry.getAttribute('position').count,1)
  ui.move([200,200],1);assert.equal(hover.length,0) // invalid final position, even within old throttle
  ui.move([200,81],2);ui.leave();assert.equal(hover.length,0);assert.equal(writes.length,0)
  ui.click([200,81]);ui.move([319,200],100);assert.equal(writes.length,0)
  ui.click([319,200]);assert.equal(writes.length,0)
  assert.equal(group.children[0].children.length,2)
  for(const draw of group.children[0].children)assert.equal(draw.raycast(null,[]),undefined)
  ui.cancel();assert.equal(group.children[0].children.length,0);assert.equal(writes.length,0)
  assert.equal(ui.begin(),null);ui.click([200,81]);ui.click([319,200]);cam.zoom=1.1;cam.updateProjectionMatrix()
  assert.equal(ui.confirm(),false);assert.equal(writes.length,0);assert.equal(cancels.length,2)
  cam.zoom=1;cam.updateProjectionMatrix()
  assert.equal(ui.begin(),null);ui.click([200,81]);ui.click([319,200])
  assert.equal(ui.confirm(),true);assert.equal(ui.confirm(),false)
  assert.equal(writes.length,1);assert.equal(writes[0].face,0)
  assert.ok(messages.some(t=>t.includes('Enter')));assert.ok(frames>4)
  ui.close();assert.equal(group.children.length,0)
})
test('K request requires exact snapshot and bounded original IDs; receipt must select the real shared cut edge',()=>{
  const {captureKnifeScope,knifeCommand,validKnifeReceipt,knifeContextBlock}=write
  const live={enabled:true,epoch:4,revision:7,object:mesh.name,mesh}
  const scope=captureKnifeScope(live),data={face:0,points:[{v:0},{v:2}]}
  assert.deepEqual(knifeCommand(scope,live,data),{op:'knife_segment',object:mesh.name,revision:7,data})
  assert.equal(knifeCommand(scope,{...live,revision:8},data),null)
  assert.equal(knifeCommand(scope,live,{...data,points:[{e:1,from:2,t:.005},{v:0}]}),null)
  assert.equal(knifeCommand(scope,live,{...data,mirror:true}),null)
  assert.equal(knifeCommand(scope,live,{...data,points:[{v:999},{v:2}]}),null)
  assert.equal(knifeCommand(scope,live,{...data,points:[{e:1,from:0,t:.5},{v:3}]}),null)
  const result={revision:8,mesh:{...mesh,count:[4,5,2],edges:[...mesh.edges,[0,2]],faces:[[0,1,2],[0,2,3]]},
    selected:[4],knifeResult:{edge:4,vertices:[0,2],faces:[0,1]}}
  assert.equal(validKnifeReceipt(result,scope,data),true)
  assert.equal(validKnifeReceipt({...result,selected:[3]},scope,data),false)
  assert.equal(validKnifeReceipt({...result,mesh:{...result.mesh,faces:[[0,1,2],[0,1,3]]}},scope,data),false)
  assert.equal(knifeContextBlock({objects:[{name:mesh.name,kind:'MESH'}],context:[]},mesh.name,''),null)
  assert.match(knifeContextBlock({objects:[{name:'没有传过来的网格',kind:'MESH'}],context:[]},mesh.name,''),/遮挡/u)
})

const appRoot=new URL('../../../',import.meta.url),require=createRequire(new URL('package.json',appRoot))
const {ref,shallowRef,computed}=require('vue')
const appSource=await fs.readFile(new URL('src/App.vue',appRoot),'utf8'),appParsed=parseVueApp(appSource)
function app(){
  const names=['knifeScope','knifeLiveState','knifeCanStart','knifeModalPresent','startKnife','stopKnife','knifeOutside','knifeBlur','writeKnife']
  const state=ref({revision:7,mesh,objects:[{name:mesh.name,kind:'MESH'}],context:[]}),calls=[],focus=[]
  const args={...write,ref,shallowRef,computed,state,mesh:computed(()=>state.value.mesh),name:ref(mesh.name),
    vertexGroupDocumentEpoch:ref(4),operandWire:ref(''),writable:ref(true),display:ref('edit'),tool:ref('select'),
    modelLocked:ref(false),shading:ref('SOLID'),xray:ref(false),previewing:ref(false),inCamera:ref(false),
    localTarget:ref(null),pendingFrame:ref(null),insetActive:ref(false),extrudeActive:ref(false),slideVertexActive:ref(false),
    duplicatePlacement:ref(null),duplicateElementsActive:ref(false),numericTransform:ref(null),meshContextOpen:ref(false),
    opSearchOpen:ref(false),regionPending:ref(false),cutPreviewPending:ref(false),status:ref(''),vp:{
      beginKnife(){return null},clearKnife(){},hasGrab(){return false}
    },host:ref({querySelector(){return {focus:x=>focus.push(x)}}}),edit(...data){calls.push(data)},
    individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),globalThis:{document:{querySelector(){return null}}}
  }
  return {...runAppExtraction(appDeclarations(appParsed,names),args,names),...args,calls,focus}
}
test('Vue App stage is canvas-scoped; Escape/outside/stale writes none; one eligible two-point intent reaches normal archive edit',async()=>{
  const a=app(),data={face:0,points:[{v:0},{v:2}]}
  a.xray.value=true;a.startKnife();assert.equal(a.knifeScope.value,null)
  a.xray.value=false;a.startKnife();assert.ok(a.knifeScope.value);assert.equal(a.tool.value,'knife')
  a.knifeOutside({target:{}});assert.equal(a.knifeScope.value,null);assert.equal(a.calls.length,0)
  a.startKnife();a.state.value.revision=8;await a.writeKnife(data);assert.equal(a.calls.length,0)
  a.startKnife();await a.writeKnife(data)
  assert.equal(a.calls.length,1);assert.deepEqual(a.calls[0].slice(0,3),['knife_segment',data,mesh.name])
  assert.equal(a.knifeScope.value,null);assert.equal(a.tool.value,'select')
})
