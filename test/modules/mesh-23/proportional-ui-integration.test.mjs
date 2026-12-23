import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import * as session from '../../../src/modules/mesh-23/proportional-session.mjs'
const base=new URL('../../../',import.meta.url)
const req=createRequire(new URL('package.json',base))
const T=req('three')
const {parse}=req('@vue/compiler-sfc')
const {ref,shallowRef,computed,watch,effectScope}=req('vue')
const app=readFileSync(new URL('src/App.vue',base),'utf8')
const vp=readFileSync(new URL('src/viewport.js',base),'utf8')
const {descriptor,errors}=parse(app);assert.deepEqual(errors,[])
const block=(text,start,end)=>{
  const i=text.indexOf(start),j=text.indexOf(end,i+start.length);assert(i>=0&&j>i)
  return text.slice(i,j)
}
const flush=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve()}
test('actual Vue App integration does not start ordinary G or move before native read; single commit and scope ABA',async t=>{
  const reads=[],moves=[],writes=[],cancels=[],g=[]
  const args={...session,ref,shallowRef,computed,watch,
    writable:ref(true),tool:ref('select'),mode:ref('v'),display:ref('edit'),mesh:shallowRef({proportionalMoveBlock:null,vertices:[[0,0,0],[1,0,0]]}),
    sel:ref([0]),name:ref('人体'),vertexGroupDocumentEpoch:ref(4),state:shallowRef({revision:10}),
    pendingFrame:ref(null),workspace:ref('layout'),camera:ref('front'),projection:ref('ortho'),status:ref(''),auth:'test-token',
  }
  for(const name of ['modelLocked','localTarget','numericTransform','insetActive','extrudeActive','slideVertexActive','duplicateElementsActive',
    'regionPending','knifeScope','meshContextOpen','maxViewport','busy'])args[name]=ref(false)
  args.vp={beginProportionalViewGuard:()=>true,checkProportionalViewGuard:()=>true,clearProportionalViewGuard:()=>{},hasGrab:()=>g.length>0,hasProportionalGrab:()=>g.length>0,
    beginGrab:options=>{g.push(options);return true},
    setProportionalWeights:(...a)=>moves.push(a),
    cancelProportionalGrab:()=>{g.length=0;cancels.push(true)},
  }
  args.api=(path,options)=>new Promise(resolve=>reads.push({path,body:JSON.parse(options.body),resolve}))
  args.edit=(...call)=>new Promise(resolve=>writes.push({call,resolve}))
  const scope=effectScope();t.after(()=>scope.stop())
  // Isolate proportional setup before the independent Circle controller/watchers.
  // The shared session ref can live in this section or be declared early for modal interlocks.
  const main=descriptor.scriptSetup.content
  const implementation=block(main,'const proportionalOn=','function circleSelectionState(){')
  const declarations=[...main.matchAll(/^const proportionalSession=shallowRef\(null\)$/gm)]
  assert.equal(declarations.length,1)
  const sessionLine=declarations[0][0]
  const c=scope.run(()=>new Function(...Object.keys(args),(implementation.includes(sessionLine)?'':sessionLine+'\n')+implementation+
    '\nreturn {proportionalOn,proportionalSession,proportionalController,startProportionalGrab,toggleProportional,changeProportionalRadius}')( ...Object.values(args)))
  assert(!c.startProportionalGrab());assert.equal(reads.length,0)
  c.toggleProportional();assert(c.startProportionalGrab())
  assert.equal(g.length,0);assert.equal(c.proportionalSession.value.phase,'WAITING');assert.equal(await c.proportionalController.confirm(),false)
  const first=reads[0];assert.equal(first.path,'/api/proportional-preview');assert.deepEqual(first.body,{object:'人体',revision:10,ids:[0],radius:1,connected:false})
  first.resolve({...first.body,vertexCount:2,weights:[1,.2]});await flush();assert.equal(g.length,1)
  for(let i=0;i<40;i++)c.proportionalController.move([i/10,0,0])
  assert.equal(reads.length,1)
  c.changeProportionalRadius(.25);assert.equal(c.proportionalSession.value.phase,'WAITING')
  assert.equal(await c.proportionalController.confirm(),false);assert.equal(moves.at(-1)[0],null)
  const next=reads[1];next.resolve({...next.body,vertexCount:2,weights:[1,0]});await flush()
  assert.equal(g.length,1);assert.deepEqual(moves.at(-1),[[1,0],.25])
  c.proportionalController.move([2,1,0])
  const commit=c.proportionalController.confirm();assert.equal(writes.length,1)
  assert.deepEqual(writes[0].call,['proportional_move',{ids:[0],radius:.25,connected:false,delta:[2,1,0]},'人体'])
  writes[0].resolve(true);await commit
  g.length=0
  assert(c.startProportionalGrab())
  args.camera.value='side';args.camera.value='front'
  const late=reads[2];late.resolve({...late.body,vertexCount:2,weights:[1,.2]});await flush()
  assert.equal(c.proportionalSession.value,null);assert.equal(g.length,0);assert(cancels.length>0)
})

test('actual viewport.ctxGrab uses native dense weights and Three matrices; reset dropped corner/edge and preserve ordinary G',()=>{
  const vectors=[[0,0,0],[1,0,0],[2,0,0]]
  const conv=p=>new T.Vector3(p[0],p[2],-p[1]), blender=v=>[v.x,-v.z,v.y]
  const group=new T.Group();group.scale.set(2,1,1);group.updateMatrixWorld(true)
  const positions=new T.BufferAttribute(new Float32Array(vectors.flatMap(p=>conv(p).toArray())),3)
  const edges=[[0,1],[1,2]]
  const edgePositions=new T.BufferAttribute(new Float32Array(edges.flatMap(pair=>pair.flatMap(id=>conv(vectors[id]).toArray()))),3)
  const surface=new Map(),reported=[],normal=[]
  const grab={axis:'x',space:'GLOBAL',digits:'2',shift:false,pivot:new T.Vector3(),delta:new T.Vector3(),ids:new Set([0]),
    affected:new Set(),proportional:{radius:2,weights:[1,.5,0]}}
  const args={T,grab,checkProportionalViewGuard:()=>true,renderer:{domElement:{getBoundingClientRect:()=>({width:200,height:200})}},worldAxes:{x:new T.Vector3(1,0,0)},
    localAxisDirection:()=>null,g:group,screen:p=>new T.Vector3(p.x*20,p.y*20),
    translated:(id,d)=>conv(vectors[id]).add(d),moveSurfacePoint:(id,p)=>surface.set(id,p.x),
    points:{geometry:{attributes:{position:positions}}},refreshMovedSurface:()=>normal.push(true),visibleEdges:edges,
    lines:{geometry:{attributes:{position:edgePositions}}},selected:{visible:true},evaluated:{visible:true},
    handlers:{proportionalDelta:d=>reported.push(d),grabPreview(){}},blender,frame(){}}
  const ctx=new Function(...Object.keys(args),block(vp,'  function ctxGrab(){','  function endGrab(commit){')+'\nreturn ctxGrab')( ...Object.values(args))
  ctx();assert.equal(positions.getX(0),1);assert.equal(positions.getX(1),1.5);assert.deepEqual(reported.at(-1),[2,-0,0])
  assert.equal(edgePositions.getX(1),1.5);assert.equal(edgePositions.getX(2),1.5)
  grab.proportional.weights=[1,0,0];ctx()
  assert.equal(positions.getX(1),1);assert.equal(surface.get(1),1);assert.equal(edgePositions.getX(1),1);assert.equal(edgePositions.getX(2),1)
  grab.proportional=null;grab.affected=new Set();ctx()
  assert.equal(positions.getX(0),1);assert.equal(positions.getX(1),1);assert(normal.length>=3)
})
