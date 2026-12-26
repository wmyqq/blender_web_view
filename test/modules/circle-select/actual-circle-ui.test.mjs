import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {parseVueApp,appRange,runAppExtraction} from '../core-12/app-extraction.mjs'
const root=new URL('../../../',import.meta.url)
const req=createRequire(new URL('package.json',root))
const {ref,watch,effectScope}=req('vue')
const app=readFileSync(new URL('src/App.vue',root),'utf8')
const viewport=readFileSync(new URL('src/viewport.js',root),'utf8')
const appParsed=parseVueApp(app),js=appParsed.source
const start=js.indexOf('function circleSelectionState(){'),end=js.indexOf('onMounted(async()=>{',start)
assert(start>=0&&end>start)
test('actual App scope and selection use current geometry, no edit transaction, preserve surviving history; shape/circle/modal scope gates',t=>{
  const args={ref,watch,online:ref(true),objectDeleteOpen:ref(false),objectCircleRows:ref(null),
    selectBoxTool:ref(false),selectCircleTool:ref(false),selectLassoTool:ref(false),selectionToolModes:ref({circle:'SUB'}),circleToolRadius:ref(25),CIRCLE_RADIUS_MAX:512,writable:ref(true),modelLocked:ref(false),display:ref('edit'),mode:ref('e'),
    tool:ref('select'),shading:ref('SOLID'),inCamera:ref(false),previewing:ref(false),localTarget:ref(null),
    numericTransform:ref(null),insetActive:ref(false),extrudeActive:ref(false),duplicateElementsActive:ref(false),
    slideVertexActive:ref(false),regionPending:ref(false),knifeScope:ref(null),proportionalSession:ref(null),meshContextOpen:ref(false),
    opSearchOpen:ref(false),gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),mesh:ref({vertices:[[0,0,0],[1,0,0],[2,0,0]],edges:[[0,1],[1,2]],faces:[],tri:[],modifierInfo:[]}),
    state:ref({revision:3}),vertexGroupDocumentEpoch:ref(2),name:ref('原生模型'),xray:ref(false),busy:ref(false),
    workspace:ref('layout'),objectSelection:ref({selected:['原生模型']}),status:ref(''),sel:ref([0]),
    meshPickHistory:ref([0]),labels:{e:'边'},host:ref(null),
  }
  let starts=0,checks=0,options=null
  args.vp={hasGrab:()=>false,beginCircleSelect:opt=>{starts++;options=opt;return true},checkCircleSelect:()=>checks++}
  const scope=effectScope();t.after(()=>scope.stop())
  const c=scope.run(()=>runAppExtraction(appRange(appParsed,start,end),args,
    ['circleSelectionState','canCircleSelect','startCircleSelect','acceptCircleSelection','finishCircleSelection','activateSelectCircle','changeCircleToolRadius','persistentCircleOptions','beginPersistentCircle']))
  for(const flag of ['knifeScope','proportionalSession','insetActive','numericTransform','opSearchOpen','gridFillOpen','vertexBevelOpen','individualExtrudeOpen','individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen']){
    args[flag].value={};assert(!c.canCircleSelect());args[flag].value=null
  }
  args.shading.value='WIREFRAME';assert(!c.canCircleSelect());args.shading.value='SOLID'
  args.mesh.value={...args.mesh.value,modifierInfo:[{kind:'MIRROR'}]};assert(!c.canCircleSelect())
  args.mesh.value={...args.mesh.value,modifierInfo:[]}
  assert(c.startCircleSelect());assert.equal(starts,1);assert.equal(args.tool.value,'circle')
  c.acceptCircleSelection({selected:[0,5],history:[0]});assert.deepEqual(args.sel.value,[0])
  c.acceptCircleSelection({selected:[0,1],history:[1]});assert.deepEqual(args.sel.value,[0])
  c.acceptCircleSelection({selected:[0,1],history:[0]});assert.deepEqual(args.sel.value,[0,1]);assert.deepEqual(args.meshPickHistory.value,[0])
  // No App handler accepts a stale invalid domain ID or pretends a brush is
  // a clicked active element or sends a native edit.
  assert.match(args.status.value,/未写入存档/)
  c.finishCircleSelection();assert.equal(args.tool.value,'select');assert.deepEqual(args.sel.value,[0,1]);assert(checks>0)
  c.activateSelectCircle();assert.equal(args.selectCircleTool.value,true);assert.equal(args.tool.value,'select')
  assert(c.changeCircleToolRadius(40));assert(!c.changeCircleToolRadius(513))
  assert.deepEqual(c.persistentCircleOptions(),{persistent:true,radius:40,mode:'SUB'})
  assert(c.beginPersistentCircle({x:12,y:13}));assert.equal(args.tool.value,'circle');assert.deepEqual(options,{persistent:true,radius:40,mode:'SUB',center:{x:12,y:13}})
  c.finishCircleSelection('stroke-end');assert.equal(args.tool.value,'select');assert.equal(args.selectCircleTool.value,true)
  assert.deepEqual(args.sel.value,[0,1]);assert.equal(starts,2)
  assert.match(app,/circleScope:\(\)=>tool.value==='circle'\?circleSelectionState\(\):null/)
  assert.doesNotMatch(js.slice(start,end),/\bedit\(|\bapi\(/)
  assert.match(viewport,/circle\.down\(e,localCirclePoint\(e\)\)/)
  assert.match(viewport,/if\(circle.isActive\(\)\)\{e.preventDefault\(\);e.stopImmediatePropagation\(\);circle.wheel/)
})
