import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {parseVueApp,appRange,runAppExtraction} from '../core-12/app-extraction.mjs'
import {createLassoGesture,lassoMode} from '../../../src/modules/lasso-select/lasso-gesture.mjs'
import {createScreenSelectionProjection} from '../../../src/modules/lasso-select/projected-selection.mjs'
import {createCircleVisibility} from '../../../src/modules/circle-select/circle-select.mjs'
import {proportionalViewStamp} from '../../../src/modules/mesh-23/proportional-view-guard.mjs'
import {nearestLoopSurface,nearestLoopHit} from '../../../src/loop-depth-pick.mjs'
import * as T from 'three'
const root=new URL('../../../',import.meta.url),req=createRequire(new URL('package.json',root))
const {ref,watch,effectScope}=req('vue')
const app=readFileSync(new URL('src/App.vue',root),'utf8'),viewport=readFileSync(new URL('src/viewport.js',root),'utf8')
const appParsed=parseVueApp(app),js=appParsed.source
// UI21 adds an independent trailing menu/controller block, verified by its
// own actual App/mounted tests. Keep this extraction scoped to Lasso.
const appStart=js.indexOf('function lassoSelectionState('),appEnd=js.indexOf('// UI21: source-aligned Object context menu',appStart)
assert(appStart>=0&&appEnd>appStart)
test('actual Vue App Lasso eligibility, menu, explicit Xray tool, no archive write, selected/history scope and ABA',t=>{
  const args={ref,watch,writable:ref(true),modelLocked:ref(false),display:ref('edit'),mode:ref('v'),
    tool:ref('select'),shading:ref('SOLID'),inCamera:ref(false),previewing:ref(false),localTarget:ref(null),
    numericTransform:ref(null),insetActive:ref(false),extrudeActive:ref(false),duplicateElementsActive:ref(false),
    slideVertexActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),knifeScope:ref(null),
    proportionalSession:ref(null),meshContextOpen:ref(false),opSearchOpen:ref(false),gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),
    modelingMenu:ref(''),pendingFrame:ref(null),shadeMenu:ref(false),snapDialog:ref(false),cursorDialog:ref(false),
    mesh:ref({vertices:[[0,0,0],[1,0,0],[2,0,0]],edges:[[0,1],[1,2]],faces:[],tri:[],modifierInfo:[]}),
    state:ref({revision:3}),vertexGroupDocumentEpoch:ref(2),name:ref('原生模型'),xray:ref(false),
    workspace:ref('layout'),status:ref(''),sel:ref([0]),meshPickHistory:ref([0]),labels:{v:'点'},host:ref(null),
    knifeModalPresent:()=>false,
  }
  let checks=0,captured=null,c
  args.vp={hasGrab:()=>false,isCircleSelecting:()=>false,isLassoSelecting:()=>!!captured,
    checkLassoSelect:()=>{checks++;if(captured&&JSON.stringify(c.lassoSelectionState())!==captured)captured=null},
    cancelLassoSelect:()=>{if(!captured)return false;captured=null;c.finishLassoSelection();return true}}
  const scope=effectScope();t.after(()=>scope.stop())
  c=scope.run(()=>runAppExtraction(appRange(appParsed,appStart,appEnd),args,
    ['lassoSelectionState','canLassoTool','startLassoTool','acceptLassoSelection','finishLassoSelection','cancelLassoTool']))
  assert(c.lassoSelectionState());assert(!c.canLassoTool())
  args.xray.value=true;assert(c.canLassoTool());args.opSearchOpen.value=true
  assert(c.canLassoTool());assert.equal(c.lassoSelectionState(),null)
  args.opSearchOpen.value=false;assert(c.startLassoTool());assert.equal(args.tool.value,'lasso')
  c.acceptLassoSelection({selected:[0,5],history:[0]});assert.deepEqual(args.sel.value,[0])
  c.acceptLassoSelection({selected:[0,1],history:[1]});assert.deepEqual(args.sel.value,[0])
  c.acceptLassoSelection({selected:[0,1],history:[0]});assert.deepEqual(args.sel.value,[0,1]);assert.deepEqual(args.meshPickHistory.value,[0])
  captured=JSON.stringify(c.lassoSelectionState());args.xray.value=false;args.xray.value=true
  assert.equal(captured,null);assert.equal(args.tool.value,'select');assert.deepEqual(args.sel.value,[0,1])
  for(const flag of ['knifeScope','proportionalSession','insetActive','numericTransform','gridFillOpen','vertexBevelOpen','individualExtrudeOpen','individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen','pendingFrame']){
    const old=args[flag].value;args[flag].value={};assert.equal(c.lassoSelectionState(),null);args[flag].value=old
  }
  for(const t of ['box','circle','loop','move','knife']){args.tool.value=t;assert.equal(c.lassoSelectionState(),null)}
  args.tool.value='select';captured=JSON.stringify(c.lassoSelectionState());args.workspace.value='modeling';args.workspace.value='layout'
  assert.equal(captured,null);assert(checks>0)
  assert.doesNotMatch(js.slice(appStart,appEnd),/\bedit\(|\bapi\(/)
  assert.match(app,/add\('select-lasso-mesh'.*canLassoTool\(\),startLassoTool/)
  assert.match(app,/if\(vp\?\.isLassoSelecting\(\)\|\|tool.value==='lasso'\)/)
})
function element(namespaceURI){
  const children=[],attrs=new Map()
  return {namespaceURI,style:{},children,attrs,setAttribute(k,v){attrs.set(k,v)},append(...x){children.push(...x)}}
}
function harness(){
  let rect={left:0,top:0,width:400,height:400},sel=[7],history=[7],commits=0,menu=0,notes=[],tools='select'
  const doc={activeElement:null,createElementNS:namespace=>element(namespace)}
  const listeners=new Map(),capture=new Set()
  const canvas={...element(),focus(){doc.activeElement=canvas},getBoundingClientRect:()=>rect,
    setPointerCapture:id=>capture.add(id),hasPointerCapture:id=>capture.has(id),releasePointerCapture:id=>capture.delete(id),
    addEventListener(kind,fn,phase=false){const rows=listeners.get(kind)||[];rows.push({fn,phase:phase===true||phase?.capture});listeners.set(kind,rows)}}
  const host={children:[],appendChild(o){this.children.push(o)}}
  const camera=new T.OrthographicCamera(-2,2,2,-2,.01,100);camera.position.z=10;camera.lookAt(0,0,0);camera.updateMatrixWorld()
  const quad=y=>[[-1,y,-1],[1,y,-1],[1,y,1],[-1,y,1]]
  const mesh={vertices:[...quad(0),...quad(2)],faces:[[0,1,2,3],[4,5,6,7]],edges:[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4]],tri:[[0,1,2,0],[0,2,3,0],[4,5,6,1],[4,6,7,1]]}
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(mesh.vertices.flatMap(([x,y,z])=>[x,z,-y]),3));geometry.setIndex(mesh.tri.flatMap(t=>t.slice(0,3)))
  const solid=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));solid.updateMatrixWorld()
  let scope={epoch:1,revision:1,object:'A',mode:'v',xray:true,workspace:'layout',tool:'select'},blocked=false
  const handlers={lassoScope:()=>blocked?null:{...scope,tool:tools},lassoSelection:()=>({selected:sel,history}),lassoApply:r=>{commits++;sel=r.selected;history=r.history},
    lassoFinish:r=>{notes.push(r);if(tools==='lasso'){tools='select';v.setTool(tools)}},contextMenu:()=>{menu++;return true}}
  const args={document:doc,canvas,host,camera,mesh,meshBase:mesh,solid,geometry,g:new T.Group(),triPicker:mesh.tri,
    createLassoGesture,lassoMode,createScreenSelectionProjection,createCircleVisibility,proportionalViewStamp,nearestLoopSurface,nearestLoopHit,
    contextDepthSurfaces:()=>[],surroundings:null,handlers,localPoint:e=>[e.clientX,e.clientY],circle:{isActive:()=>false,leave(){}},knife:{isActive:()=>false,cancel(){},leave(){}},
    tx:{axis:null},clearBox(){},finishLoop(){},endFilmDrag(){},resetLoop(){},hits(){},regionPending:false}
  const begin=viewport.indexOf('  const lassoGuide='),end=viewport.indexOf('  const knife=createKnifeViewport',begin)
  const localBegin=viewport.indexOf('  function localCirclePoint(event)'),localEnd=viewport.indexOf('  const lassoGuide=',localBegin)
  const downBegin=viewport.indexOf('  const downCapture=e=>'),downEnd=viewport.indexOf('  const size=new ResizeObserver',downBegin)
  const v=new Function(...Object.keys(args),`
    let sceneView=null,previewing=false,moving=false,busy=false,grab=null,boxDrag=null,navGesture=null,display='edit',tool='select',
      lastMouse=null,pointer=null,modalClick=null,proportionalViewContext=null,cursorClick=null,rightModalUntil=0,loopSlide=null,filmDrag=null
  `+viewport.slice(localBegin,localEnd)+viewport.slice(begin,end)+viewport.slice(downBegin,downEnd)+
    '\nreturn {lasso,getPointer:()=>lassoPointer,setTool:t=>{tool=t}}')(...Object.values(args))
  function event(kind,point,extra={}){
    const e={button:2,buttons:2,pointerId:1,pointerType:'mouse',ctrlKey:true,shiftKey:false,metaKey:false,altKey:false,
      clientX:point[0],clientY:point[1],preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...extra}
    for(const {fn} of (listeners.get(kind)||[]).slice().sort((a,b)=>Number(!!b.phase)-Number(!!a.phase))){fn(e);if(e.stopped)break}
    return e
  }
  function setTool(t){tools=t;v.setTool(t)}
  return {event,v,guide:host.children[0],get:()=>({sel,history,commits,menu,notes,capture}),
    setTool,setScope:s=>scope={...scope,...s},setRect:r=>rect={...rect,...r},setBlocked:b=>blocked=b}
}
const path=[[80,280],[120,280],[120,320],[80,320],[80,280]]
const draw=(h,e={})=>{h.event('pointerdown',path[0],e);for(const p of path.slice(1,-1))h.event('pointermove',p,e)}
test('actual viewport pointer routing: real SVG path and atomic ADD/SUB, ordinary right-context preserved; canceled capture never falls through',()=>{
  const h=harness()
  draw(h);assert.equal(h.guide.style.display,'block');assert.match(h.guide.children[1].attrs.get('points'),/80,280 120,280 120,320 80,320/)
  assert.equal(h.get().commits,0);assert(h.get().capture.has(1))
  h.event('pointerup',path.at(-1),{buttons:0});assert.equal(h.get().commits,1);assert.deepEqual(h.get().sel,[7,0,4]);assert.equal(h.guide.style.display,'none')
  assert(h.event('contextmenu',path[0]).prevented)
  draw(h,{shiftKey:true});h.event('pointerup',path.at(-1),{buttons:0,shiftKey:true});assert.deepEqual(h.get().sel,[7])
  draw(h);h.v.lasso.cancel();assert.equal(h.guide.style.display,'none')
  h.event('pointerup',path[0],{buttons:0});assert.equal(h.get().commits,2)
  h.event('pointerdown',path[0],{ctrlKey:false});h.event('pointerup',path[0],{ctrlKey:false,buttons:0})
  h.event('contextmenu',path[0],{ctrlKey:false});assert.equal(h.get().menu,1)
})
test('actual viewport resize/stale/modal/lost pointer/blur cancel and Xray-only explicit SET',()=>{
  const h=harness()
  draw(h);h.setRect({left:5});h.event('pointerup',path.at(-1),{buttons:0});assert.equal(h.get().commits,0)
  h.setRect({left:0});draw(h);h.setScope({revision:2});h.v.lasso.check();h.setScope({revision:1});h.event('pointerup',path.at(-1),{buttons:0});assert.equal(h.get().commits,0)
  draw(h);h.setBlocked(true);h.event('pointerup',path.at(-1),{buttons:0});assert.equal(h.get().commits,0);h.setBlocked(false)
  draw(h);h.event('lostpointercapture',path[0]);assert.equal(h.get().commits,0);assert(!h.v.getPointer())
  draw(h);h.event('blur',path[0]);h.event('pointerup',path.at(-1),{buttons:0});assert.equal(h.get().commits,0)
  h.setTool('lasso');h.setScope({xray:false});draw(h,{button:0,buttons:1,ctrlKey:false});h.event('pointerup',path.at(-1),{button:0,buttons:0,ctrlKey:false});assert.equal(h.get().commits,0)
  h.setTool('lasso');h.setScope({xray:true});draw(h,{button:0,buttons:1,ctrlKey:false});h.event('pointerup',path.at(-1),{button:0,buttons:0,ctrlKey:false});assert.deepEqual(h.get().sel,[0,4]);assert.deepEqual(h.get().history,[])
})
test('actual Solid Ctrl+RMB concave multi-segment gesture adds only front original vertex, SUB removes it; invalid bow-tie is atomic',()=>{
  const h=harness();h.setScope({xray:false})
  const concave=[[80,280],[120,280],[120,320],[100,320],[100,310],[80,310],[80,280]]
  const gesture=(path,extra={})=>{
    h.event('pointerdown',path[0],extra)
    for(const p of path.slice(1,-1))h.event('pointermove',p,extra)
    assert.equal(h.guide.style.display,'block')
    h.event('pointerup',path.at(-1),{...extra,buttons:0})
  }
  gesture(concave);assert.equal(h.get().commits,1);assert.deepEqual(h.get().sel,[7,0]);assert.deepEqual(h.get().history,[7])
  gesture(concave,{shiftKey:true});assert.equal(h.get().commits,2);assert.deepEqual(h.get().sel,[7]);assert.deepEqual(h.get().history,[7])
  gesture([[80,280],[120,320],[80,320],[120,280],[80,280]])
  assert.equal(h.get().commits,2);assert.deepEqual(h.get().sel,[7]);assert.match(h.get().notes.at(-1).message,/套索/)
  h.event('pointerdown',path[0],{ctrlKey:false});h.event('pointerup',path[0],{ctrlKey:false,buttons:0})
  h.event('contextmenu',path[0],{ctrlKey:false});assert.equal(h.get().menu,1)
})
