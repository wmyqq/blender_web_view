import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import {viewportSelectTree} from '../../../src/viewport-select-menu.mjs'
import {similarFaceNormals} from '../../../src/face-by-normal.mjs'
import {similarFaceMetric} from '../../../src/face-by-area.mjs'
const require=createRequire(import.meta.url)
const {ref,shallowRef,computed,watch}=require('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const extraction=appDeclarations(app,['canSelectNativeTrait','canSelectNonManifold','canSelectLoose','canSelectInteriorFaces','canSelectNativeBySides','selectNonManifoldEdges','selectLooseGeometry','selectInteriorFaces','extendLooseGeometry','selectNativeMeshTrait','bySidesDialog','sideDraftValid','sameSideIntent','sideReady','openBySides','applyBySides','canSelectBySides','canSelectEdgeLength','canSelectNativeEdgeLength','edgeLengthDialog','edgeLengthDraftValid','edgeLengthReady','openSimilarEdgeLength','applySimilarEdgeLength','areaDialog','metricLabel','canSelectArea','canSelectNativeArea','canSelectNativeFaceSides','canSelectNativeVertexCount','canSelectNativeVertexNormal','angularMetric','countMetric','areaDraftValid','areaReady','openSimilarFaceMetric','applySimilarArea','edgeDirectionDialog','edgeDirectionDraftValid','edgeDirectionReady','openSimilarEdgeDirection','applySimilarEdgeDirection','canSelectNativeEdgeFaceCount','edgeFaceCountDialog','edgeFaceCountDraftValid','edgeFaceCountReady','openSimilarEdgeFaceCount','applySimilarEdgeFaceCount','canSelectMaterial','selectBySimilarMaterial','canSelectNativeEdgeAttribute','selectSimilarEdgeSeam','selectSimilarEdgeSharpness','canSelectNativeFaceSmooth','selectSimilarFaceSmooth','selectSimilarVertexGroups','canSelectNativeEdgeFreestyle','selectSimilarEdgeFreestyle','canSelectNativeFaceFreestyle','selectSimilarFaceFreestyle','canSelectNativeFaceRegions','selectSimilarFaceRegions'],{watchTargets:['bySidesDialog','edgeLengthDialog','areaDialog','edgeDirectionDialog','edgeFaceCountDialog']})
const source={matrix:Array(16).fill(0),name:'Mesh',count:[5,3,1],vertices:Array(5).fill([0,0,0]),edges:[[0,1],[1,2],[3,4]],faces:[[0,1,2]],hidden:{v:[4],e:[2],f:[]}}
function harness(t){
 const calls=[],flags={grab:false,circle:false,lasso:false}
 const provided={computed,ref,shallowRef,watch,similarFaceNormals,similarFaceMetric,writable:ref(true),numericTransform:ref(false),edgeSelectReady:computed(()=>provided.mode.value==='e'),canInvertMeshSelection:ref(true),mode:ref('v'),regionPending:ref(false),
   localTarget:ref(null),mesh:shallowRef(source),insetActive:ref(false),slideVertexActive:ref(false),duplicateElementsActive:ref(false),
   extrudeActive:ref(false),vp:{hasGrab:()=>flags.grab,isCircleSelecting:()=>flags.circle,isLassoSelecting:()=>flags.lasso},
   state:shallowRef({revision:7}),sel:shallowRef([0]),meshPickHistory:shallowRef([0]),regionEpoch:11,
   display:ref('edit'),tool:ref('select'),name:ref('Mesh'),auth:'test-token',labels:{v:'点',e:'边',f:'面'},err:ref(''),status:ref(''),
   api(route,options){return new Promise((resolve,reject)=>calls.push({route,options,resolve,reject}))}}
 t.after(watch(provided.sel,()=>{provided.meshPickHistory.value=[]},{flush:'sync'}))
 const api=runAppExtraction(extraction,provided,['canSelectNonManifold','canSelectLoose','canSelectInteriorFaces','canSelectNativeBySides','selectNonManifoldEdges','selectLooseGeometry','selectInteriorFaces','extendLooseGeometry','bySidesDialog','sideCount','sideCompare','sideExtend','sideReady','openBySides','applyBySides','canSelectBySides','canSelectNativeEdgeLength','edgeLengthDialog','edgeLengthTolerance','edgeLengthCompare','edgeLengthReady','openSimilarEdgeLength','applySimilarEdgeLength','canSelectNativeArea','canSelectNativeFaceSides','canSelectNativeVertexCount','canSelectNativeVertexNormal','areaDialog','areaThreshold','areaCompare','areaReady','openSimilarFaceMetric','applySimilarArea','edgeDirectionDialog','edgeDirectionDegrees','edgeDirectionReady','openSimilarEdgeDirection','applySimilarEdgeDirection','canSelectNativeEdgeFaceCount','edgeFaceCountDialog','edgeFaceCountCompare','edgeFaceCountReady','openSimilarEdgeFaceCount','applySimilarEdgeFaceCount','canSelectMaterial','selectBySimilarMaterial','canSelectNativeEdgeAttribute','selectSimilarEdgeSeam','selectSimilarEdgeSharpness','canSelectNativeFaceSmooth','selectSimilarFaceSmooth','selectSimilarVertexGroups','canSelectNativeEdgeFreestyle','selectSimilarEdgeFreestyle','canSelectNativeFaceFreestyle','selectSimilarFaceFreestyle','canSelectNativeFaceRegions','selectSimilarFaceRegions'])
 return {...provided,...api,flags,calls}
}
const settle=()=>new Promise(resolve=>setImmediate(resolve))
const receipt={object:'Mesh',revision:7,kind:'NON_MANIFOLD',mode:'v',ids:[0,1,2],history:[0],extend:true}
test('actual UI calls only native read-only selection, preserves live direct history, both domain menu and no archive mutation',async t=>{
 const h=harness(t),state=h.state.value
 assert.equal(h.canSelectNonManifold.value,true)
 assert.ok(h.selectNonManifoldEdges());assert.ok(!h.selectNonManifoldEdges())
 assert.equal(h.calls.length,1);assert.equal(h.calls[0].route,'/api/select-region')
 assert.deepEqual(h.calls[0].options.headers,{'Content-Type':'application/json','X-Modeler-Token':'test-token'})
 assert.deepEqual(JSON.parse(h.calls[0].options.body),{object:'Mesh',revision:7,selection:{kind:'NON_MANIFOLD',mode:'v',ids:[0],history:[0]}})
 h.calls[0].resolve(receipt);await settle()
 assert.deepEqual(h.sel.value,[0,1,2]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.equal(h.state.value,state)
 assert.match(h.status.value,/新增 2 点.*未写入存档/)
 h.mode.value='e';h.sel.value=[];assert.ok(h.canSelectNonManifold.value)
 assert.ok(h.selectNonManifoldEdges());assert.deepEqual(JSON.parse(h.calls[1].options.body).selection,{kind:'NON_MANIFOLD',mode:'e',ids:[],history:[]})
 h.calls[1].resolve({...receipt,mode:'e',ids:[1],history:[]});await settle()
 assert.deepEqual(h.sel.value,[1]);assert.deepEqual(h.meshPickHistory.value,[])
 assert.equal(viewportSelectTree([{id:'select-non-manifold',label:'选择非流形',enabled:true,run:h.selectNonManifoldEdges}]).find(x=>x.id==='traits').children[0].run,h.selectNonManifoldEdges)
})
test('face domain, local target, evaluated or incomplete topology and active gesture refuse before native request',t=>{
 const h=harness(t);h.mode.value='f';assert.ok(!h.selectNonManifoldEdges());h.mode.value='v'
 h.localTarget.value='Mesh';assert.ok(!h.selectNonManifoldEdges());h.localTarget.value=null
 h.mesh.value={...source,evaluated:true};assert.ok(!h.selectNonManifoldEdges())
 h.mesh.value={...source,vertices:[]};assert.ok(!h.selectNonManifoldEdges())
 h.mesh.value=source;h.flags.circle=true;assert.ok(!h.selectNonManifoldEdges());h.flags.circle=false
 h.flags.grab=true;assert.ok(!h.selectNonManifoldEdges())
 assert.equal(h.calls.length,0)
})
test('stale or unverified native reply preserves current selection and cannot fabricate activity',async t=>{
 for(const bad of [{...receipt,ids:[1,2]},{...receipt,ids:[0,4]},{...receipt,history:[1]},{...receipt,extend:false}]){
   const h=harness(t);assert.ok(h.selectNonManifoldEdges());h.calls[0].resolve(bad);await settle()
   assert.deepEqual(h.sel.value,[0]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.err.value,/无法验证/)
 }
 const h=harness(t);assert.ok(h.selectNonManifoldEdges());h.sel.value=[3];h.meshPickHistory.value=[3]
 h.calls[0].resolve(receipt);await settle();assert.deepEqual(h.sel.value,[3]);assert.deepEqual(h.meshPickHistory.value,[3])
 const stale=harness(t);assert.ok(stale.selectNonManifoldEdges());stale.state.value={revision:8}
 stale.calls[0].resolve(receipt);await settle();assert.deepEqual(stale.sel.value,[0])
})

test('Loose defaults to native replacement and clears direct history; explicit Extend retains existing selection and history',async t=>{
 const h=harness(t);assert.ok(h.selectLooseGeometry())
 const request=h.calls[0];assert.equal(request.route,'/api/select-region')
 assert.deepEqual(JSON.parse(request.options.body).selection,{kind:'LOOSE',mode:'v',ids:[0],history:[0],extend:false})
 request.resolve({...receipt,kind:'LOOSE',ids:[2],history:[],extend:false});await settle()
 assert.deepEqual(h.sel.value,[2]);assert.deepEqual(h.meshPickHistory.value,[])
 assert.match(h.status.value,/原生松散几何：1 点 · 已替换选区.*未写入存档/)
 h.mode.value='e';h.sel.value=[0];h.meshPickHistory.value=[0]
 assert.ok(h.extendLooseGeometry())
 assert.deepEqual(JSON.parse(h.calls[1].options.body).selection,{kind:'LOOSE',mode:'e',ids:[0],history:[0],extend:true})
 h.calls[1].resolve({...receipt,kind:'LOOSE',mode:'e',ids:[0,1],history:[0],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0])
 h.mode.value='f';h.sel.value=[0];h.meshPickHistory.value=[0]
 assert.ok(h.canSelectLoose.value);assert.ok(!h.canSelectNonManifold.value);assert.ok(h.selectLooseGeometry())
 h.calls[2].resolve({...receipt,kind:'LOOSE',mode:'f',ids:[],history:[],extend:false});await settle()
 assert.deepEqual(h.sel.value,[]);assert.deepEqual(h.meshPickHistory.value,[])
})
test('Loose never invents activity on replacement or returns a stale/forged native result',async t=>{
 for(const patch of [{history:[0]},{extend:true},{ids:[4]}]){
  const h=harness(t);assert.ok(h.selectLooseGeometry())
  h.calls[0].resolve({...receipt,kind:'LOOSE',ids:[0,2],history:[],extend:false,...patch});await settle()
  assert.deepEqual(h.sel.value,[0]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.err.value,/无法验证/)
 }
 const stale=harness(t);assert.ok(stale.selectLooseGeometry());stale.meshPickHistory.value=[]
 stale.calls[0].resolve({...receipt,kind:'LOOSE',ids:[2],history:[],extend:false});await settle()
 assert.deepEqual(stale.sel.value,[0])
})

test('Interior Faces routes the true native operator in all three original domains and retains direct history',async t=>{
 for(const [mode,ids] of [['v',[0,1]],['e',[0,1]],['f',[0]]]){
  const h=harness(t);h.mode.value=mode
  assert.ok(h.canSelectInteriorFaces.value);assert.ok(h.selectInteriorFaces())
  assert.deepEqual(JSON.parse(h.calls[0].options.body),{object:'Mesh',revision:7,selection:{kind:'INTERIOR_FACES',mode,ids:[0],history:[0]}})
  h.calls[0].resolve({...receipt,kind:'INTERIOR_FACES',mode,ids,history:[0],extend:true});await settle()
  assert.deepEqual(h.sel.value,ids);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生内部面选择.*未写入存档/)
 }
 const h=harness(t);assert.ok(h.selectInteriorFaces())
 h.calls[0].resolve({...receipt,kind:'INTERIOR_FACES',ids:[1,2],history:[1],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.err.value,/无法验证/)
 const trait=viewportSelectTree(['select-non-manifold','select-loose','select-interior-faces','select-faces-by-sides'].map(id=>({id,label:id,enabled:true,run:h.selectInteriorFaces}))).find(x=>x.id==='traits')
 assert.deepEqual(trait.children.map(x=>x.id),['select-non-manifold','select-loose','select-interior-faces','select-faces-by-sides'])
})

test('Faces by Sides opens native default parameters in three domains, validates exact receipt and preserves Extend history',async t=>{
 for(const mode of ['v','e','f']){
  const h=harness(t);h.mode.value=mode
  assert.equal(h.canSelectBySides.value,mode==='f');assert.ok(h.canSelectNativeBySides.value)
  assert.ok(h.openBySides());assert.ok(h.sideReady.value);assert.equal(h.sideCount.value,4);assert.equal(h.sideCompare.value,'EQUAL');assert.equal(h.sideExtend.value,true);assert.equal(h.calls.length,0)
  assert.ok(h.applyBySides());assert.equal(h.calls.length,1)
  const selection={kind:'FACES_BY_SIDES',mode,ids:[0],history:[0],number:4,type:'EQUAL',extend:true}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0]});await settle()
  assert.deepEqual(h.sel.value,[0]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生按边数选面.*未写入存档/)
 }
})
test('Faces by Sides validates modal parameters, rejects stale scope and forged reply, native replace clears history',async t=>{
 const h=harness(t);assert.ok(h.openBySides())
 for(const n of [2,3.5,2147483648,'4',true]){h.sideCount.value=n;assert.ok(!h.sideReady.value);assert.ok(!h.applyBySides())}
 h.sideCount.value=5;h.sideCompare.value='NOTEQUAL';h.sideExtend.value=false;assert.ok(h.applyBySides())
 h.calls[0].resolve({...receipt,kind:'FACES_BY_SIDES',number:5,type:'NOTEQUAL',extend:false,ids:[1],history:[]});await settle()
 assert.deepEqual(h.sel.value,[1]);assert.deepEqual(h.meshPickHistory.value,[])
 assert.ok(h.openBySides());h.state.value={revision:8};assert.ok(!h.sideReady.value);assert.ok(!h.applyBySides());assert.equal(h.calls.length,1)
 h.bySidesDialog.value=false;assert.ok(h.openBySides());assert.ok(h.applyBySides())
 h.calls[1].resolve({...receipt,revision:8,kind:'FACES_BY_SIDES',number:6,type:'EQUAL',extend:true,ids:[1,2],history:[]});await settle()
 assert.deepEqual(h.sel.value,[1]);assert.match(h.err.value,/无法验证/)
})

test('similar edge length queries native exact EQUAL/GREATER/LESS mode, always appends and retains direct history',async t=>{
 for(const compare of ['EQUAL','GREATER','LESS']){
  const h=harness(t);h.mode.value='e';assert.ok(h.canSelectNativeEdgeLength.value);assert.ok(h.openSimilarEdgeLength())
  assert.equal(h.edgeLengthTolerance.value,.01);assert.equal(h.edgeLengthCompare.value,'EQUAL');assert.equal(h.calls.length,0)
  h.edgeLengthCompare.value=compare;assert.ok(h.applySimilarEdgeLength())
  const selection={kind:'SIMILAR_EDGE_LENGTH',mode:'e',ids:[0],history:[0],threshold:.01,compare}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相似边长.*未写入存档/)
 }
})
test('similar edge length modal requires current nonempty seed, finite tolerance and truthful native receipt',async t=>{
 const h=harness(t);assert.ok(!h.openSimilarEdgeLength());h.mode.value='e';assert.ok(h.openSimilarEdgeLength())
 for(const n of [-1,1.001,'0.1',Infinity,NaN]){h.edgeLengthTolerance.value=n;assert.ok(!h.edgeLengthReady.value);assert.ok(!h.applySimilarEdgeLength())}
 h.edgeLengthTolerance.value=1;h.sel.value=[];assert.ok(!h.edgeLengthReady.value);assert.ok(!h.applySimilarEdgeLength());assert.equal(h.calls.length,0)
 h.edgeLengthDialog.value=false;h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.openSimilarEdgeLength());assert.ok(h.applySimilarEdgeLength())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_EDGE_LENGTH',mode:'e',ids:[0,1],threshold:.02,compare:'EQUAL'});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('similar face area uses native world-area EQUAL/GREATER/LESS, appends and preserves active face history',async t=>{
 for(const compare of ['EQUAL','GREATER','LESS']){
  const h=harness(t);assert.ok(!h.canSelectNativeArea.value);h.mode.value='f';assert.ok(h.canSelectNativeArea.value)
  assert.ok(h.openSimilarFaceMetric('AREA'));assert.equal(h.areaThreshold.value,.01);assert.equal(h.areaCompare.value,'EQUAL');assert.equal(h.calls.length,0)
  h.areaCompare.value=compare;assert.ok(h.applySimilarArea())
  const selection={kind:'SIMILAR_FACE_AREA',mode:'f',ids:[0],history:[0],threshold:.01,compare}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相似面积.*未写入存档/)
 }
})
test('similar face area rejects stale modal and invalid threshold/receipt without replacing selection',async t=>{
 const h=harness(t);h.mode.value='f';assert.ok(h.openSimilarFaceMetric('AREA'))
 for(const n of [-1,1.001,'0.1',Infinity,NaN]){h.areaThreshold.value=n;assert.ok(!h.areaReady.value);assert.ok(!h.applySimilarArea())}
 h.areaThreshold.value=1;h.sel.value=[];assert.ok(!h.areaReady.value);assert.ok(!h.applySimilarArea());assert.equal(h.calls.length,0)
 h.areaDialog.value=false;h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.openSimilarFaceMetric('AREA'));assert.ok(h.applySimilarArea())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_FACE_AREA',mode:'f',ids:[0],threshold:.02,compare:'EQUAL'});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('similar edge direction converts degrees to native fraction of pi, always appends and preserves active seed',async t=>{
 for(const degrees of [0,1.8,30,90]){
  const h=harness(t);h.mode.value='e';assert.ok(h.openSimilarEdgeDirection())
  assert.equal(h.edgeDirectionDegrees.value,1.8);assert.equal(h.calls.length,0)
  h.edgeDirectionDegrees.value=degrees;assert.ok(h.applySimilarEdgeDirection())
  const selection={kind:'SIMILAR_EDGE_DIRECTION',mode:'e',ids:[0],history:[0],threshold:degrees/180,compare:'EQUAL'}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相似边方向.*未写入存档/)
 }
})
test('similar direction rejects invalid angles, stale seed and forged normalized reply',async t=>{
 const h=harness(t);h.mode.value='e';assert.ok(h.openSimilarEdgeDirection())
 for(const n of [-1,90.01,'1.8',Infinity,NaN]){h.edgeDirectionDegrees.value=n;assert.ok(!h.edgeDirectionReady.value);assert.ok(!h.applySimilarEdgeDirection())}
 h.edgeDirectionDegrees.value=30;h.sel.value=[];assert.ok(!h.edgeDirectionReady.value);assert.ok(!h.applySimilarEdgeDirection());assert.equal(h.calls.length,0)
 h.edgeDirectionDialog.value=false;h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.openSimilarEdgeDirection());assert.ok(h.applySimilarEdgeDirection())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_EDGE_DIRECTION',mode:'e',ids:[0,1],threshold:1.8,compare:'EQUAL'});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('edge adjacent-face count calls native exact comparison without approximate snapshot metadata, preserves direct history',async t=>{
 for(const compare of ['EQUAL','GREATER','LESS']){
  const h=harness(t);h.mode.value='e';assert.ok(h.canSelectNativeEdgeFaceCount.value);assert.ok(h.openSimilarEdgeFaceCount())
  assert.equal(h.edgeFaceCountCompare.value,'EQUAL');assert.equal(h.calls.length,0)
  h.edgeFaceCountCompare.value=compare;assert.ok(h.applySimilarEdgeFaceCount())
  const selection={kind:'SIMILAR_EDGE_FACES',mode:'e',ids:[0],history:[0],compare}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相邻面数量.*未写入存档/)
 }
})
test('edge adjacent-face count modal rejects invalid comparison, stale seed and unverified receipt',async t=>{
 const h=harness(t);h.mode.value='e';assert.ok(h.openSimilarEdgeFaceCount());h.edgeFaceCountCompare.value='BAD';assert.ok(!h.edgeFaceCountReady.value);assert.ok(!h.applySimilarEdgeFaceCount())
 h.edgeFaceCountCompare.value='LESS';h.sel.value=[];assert.ok(!h.edgeFaceCountReady.value);assert.ok(!h.applySimilarEdgeFaceCount());assert.equal(h.calls.length,0)
 h.edgeFaceCountDialog.value=false;h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.openSimilarEdgeFaceCount());assert.ok(h.applySimilarEdgeFaceCount())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_EDGE_FACES',mode:'e',ids:[0,1],compare:'LESS'});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('similar face perimeter reuses native world perimeter comparison, not face area or display diagonals',async t=>{
 for(const compare of ['EQUAL','GREATER','LESS']){
  const h=harness(t);h.mode.value='f';assert.ok(h.openSimilarFaceMetric('PERIMETER'))
  assert.equal(h.areaThreshold.value,.01);assert.equal(h.areaCompare.value,'EQUAL');assert.equal(h.calls.length,0)
  h.areaCompare.value=compare;assert.ok(h.applySimilarArea())
  const selection={kind:'SIMILAR_FACE_PERIMETER',mode:'f',ids:[0],history:[0],threshold:.01,compare}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相似周长.*未写入存档/)
 }
})
test('similar perimeter rejects stale reference selection, invalid threshold and area receipt',async t=>{
 const h=harness(t);h.mode.value='f';assert.ok(h.openSimilarFaceMetric('PERIMETER'))
 h.areaThreshold.value=NaN;assert.ok(!h.areaReady.value);assert.ok(!h.applySimilarArea())
 h.areaThreshold.value=1;h.sel.value=[];assert.ok(!h.areaReady.value);assert.ok(!h.applySimilarArea());assert.equal(h.calls.length,0)
 h.areaDialog.value=false;h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.openSimilarFaceMetric('PERIMETER'));assert.ok(h.applySimilarArea())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_FACE_AREA',mode:'f',ids:[0],threshold:.01,compare:'EQUAL'});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('similar face normal converts degrees to native angular threshold, always retains seed/history',async t=>{
 for(const degrees of [0,1.8,30,180]){
  const h=harness(t);h.mode.value='f';assert.ok(h.openSimilarFaceMetric('NORMAL'))
  assert.equal(h.areaThreshold.value,1.8);assert.equal(h.calls.length,0)
  h.areaThreshold.value=degrees;assert.ok(h.applySimilarArea())
  const selection={kind:'SIMILAR_FACE_NORMAL',mode:'f',ids:[0],history:[0],threshold:degrees/180,compare:'EQUAL'}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相似法线方向.*未写入存档/)
 }
})
test('similiar face normal rejects invalid degrees and stale seed, verifies mode/receipt',async t=>{
 const h=harness(t);h.mode.value='f';assert.ok(h.openSimilarFaceMetric('NORMAL'))
 for(const n of [-1,180.01,'1.8',Infinity,NaN]){h.areaThreshold.value=n;assert.ok(!h.areaReady.value);assert.ok(!h.applySimilarArea())}
 h.areaThreshold.value=30;h.sel.value=[];assert.ok(!h.areaReady.value);assert.ok(!h.applySimilarArea());assert.equal(h.calls.length,0)
 h.areaDialog.value=false;h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.openSimilarFaceMetric('NORMAL'));assert.ok(h.applySimilarArea())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_FACE_NORMAL',mode:'f',ids:[0],threshold:1.8,compare:'EQUAL'});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('face material similarity invokes native DATA-slot identity with no frontend color or material key dependency',async t=>{
 const h=harness(t);h.mode.value='f';assert.ok(h.canSelectMaterial.value)
 assert.ok(h.selectBySimilarMaterial());assert.equal(h.calls.length,1)
 const selection={kind:'SIMILAR_FACE_MATERIAL',mode:'f',ids:[0],history:[0]}
 assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
 h.calls[0].resolve({...receipt,...selection,ids:[0],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相同材质（原生 DATA 槽）.*未写入存档/)
})
test('face material native selection needs current seed/native scope and validates history',async t=>{
 const h=harness(t);assert.ok(!h.selectBySimilarMaterial());h.mode.value='f';h.sel.value=[];assert.ok(!h.selectBySimilarMaterial())
 h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.selectBySimilarMaterial())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_FACE_MATERIAL',mode:'f',ids:[],history:[],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('similar polygon sides is reference-based native FACE_SIDES, without fixed number or tolerance',async t=>{
 for(const compare of ['EQUAL','GREATER','LESS']){
  const h=harness(t);h.mode.value='f';h.mesh.value={...source,matrix:null}
  assert.ok(h.canSelectNativeFaceSides.value);assert.ok(h.openSimilarFaceMetric('SIDES'))
  assert.equal(h.areaCompare.value,'EQUAL');assert.equal(h.calls.length,0)
  h.areaCompare.value=compare;assert.ok(h.applySimilarArea())
  const selection={kind:'SIMILAR_FACE_SIDES',mode:'f',ids:[0],history:[0],compare}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相似多边形边数.*未写入存档/)
 }
})
test('similar polygon sides forbids fixed-side NOTEQUAL, stale intent and forged fixed-side receipt',async t=>{
 const h=harness(t);h.mode.value='f';assert.ok(h.openSimilarFaceMetric('SIDES'));h.areaCompare.value='NOTEQUAL'
 assert.ok(!h.areaReady.value);assert.ok(!h.applySimilarArea());h.areaCompare.value='EQUAL';h.sel.value=[];assert.ok(!h.areaReady.value)
 h.areaDialog.value=false;h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.openSimilarFaceMetric('SIDES'));assert.ok(h.applySimilarArea())
 h.calls[0].resolve({...receipt,kind:'FACES_BY_SIDES',mode:'f',ids:[0],compare:'EQUAL'});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('vertex connecting-edge count invokes native VERT_EDGES in vertex mode, no threshold or face scope',async t=>{
 for(const compare of ['EQUAL','GREATER','LESS']){
  const h=harness(t);assert.ok(h.canSelectNativeVertexCount.value);assert.ok(h.openSimilarFaceMetric('VERT_EDGES'))
  assert.equal(h.areaCompare.value,'EQUAL');assert.equal(h.calls.length,0)
  h.areaCompare.value=compare;assert.ok(h.applySimilarArea())
  const selection={kind:'SIMILAR_VERT_EDGES',mode:'v',ids:[0],history:[0],compare}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相连边数量.*未写入存档/)
 }
})
test('vertex edge count rejects nonvertex mode, empty and stale selection or mismatched native kind',async t=>{
 const h=harness(t);h.mode.value='e';assert.ok(!h.openSimilarFaceMetric('VERT_EDGES'));h.mode.value='v';assert.ok(h.openSimilarFaceMetric('VERT_EDGES'))
 h.areaCompare.value='NOTEQUAL';assert.ok(!h.areaReady.value);assert.ok(!h.applySimilarArea())
 h.areaCompare.value='EQUAL';h.sel.value=[];assert.ok(!h.areaReady.value);assert.ok(!h.applySimilarArea())
 h.areaDialog.value=false;h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.openSimilarFaceMetric('VERT_EDGES'));assert.ok(h.applySimilarArea())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_EDGE_FACES',mode:'v',ids:[0,1],compare:'EQUAL'});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('vertex adjacent-face count invokes native VERT_FACES, distinct from connecting-edge count or edge domain',async t=>{
 for(const compare of ['EQUAL','GREATER','LESS']){
  const h=harness(t);assert.ok(h.canSelectNativeVertexCount.value);assert.ok(h.openSimilarFaceMetric('VERT_FACES'))
  assert.equal(h.areaCompare.value,'EQUAL');assert.equal(h.calls.length,0)
  h.areaCompare.value=compare;assert.ok(h.applySimilarArea())
  const selection={kind:'SIMILAR_VERT_FACES',mode:'v',ids:[0],history:[0],compare}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相邻面数量.*未写入存档/)
 }
})
test('vertex adjacent-face count rejects wrong mode, stale seed and edge-domain count receipt',async t=>{
 const h=harness(t);h.mode.value='f';assert.ok(!h.openSimilarFaceMetric('VERT_FACES'));h.mode.value='v';assert.ok(h.openSimilarFaceMetric('VERT_FACES'))
 h.areaCompare.value='NOTEQUAL';assert.ok(!h.areaReady.value);assert.ok(!h.applySimilarArea())
 h.areaCompare.value='EQUAL';h.sel.value=[];assert.ok(!h.areaReady.value);assert.ok(!h.applySimilarArea())
 h.areaDialog.value=false;h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.openSimilarFaceMetric('VERT_FACES'));assert.ok(h.applySimilarArea())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_EDGE_FACES',mode:'v',ids:[0,1],compare:'EQUAL'});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('vertex normal chooses native BMesh VERT_NORMAL and normalized radians in vertex mode',async t=>{
 for(const degrees of [0,1.8,30,180]){
  const h=harness(t);assert.ok(h.canSelectNativeVertexNormal.value);assert.ok(h.openSimilarFaceMetric('VERT_NORMAL'))
  assert.equal(h.areaThreshold.value,1.8);assert.equal(h.calls.length,0)
  h.areaThreshold.value=degrees;assert.ok(h.applySimilarArea())
  const selection={kind:'SIMILAR_VERT_NORMAL',mode:'v',ids:[0],history:[0],threshold:degrees/180,compare:'EQUAL'}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相似点法线.*未写入存档/)
 }
})
test('vertex normal rejects face domain, invalid angle, stale seed and mismatched face-normal receipt',async t=>{
 const h=harness(t);h.mode.value='f';assert.ok(!h.openSimilarFaceMetric('VERT_NORMAL'));h.mode.value='v';assert.ok(h.openSimilarFaceMetric('VERT_NORMAL'))
 for(const n of [-1,180.1,NaN]){h.areaThreshold.value=n;assert.ok(!h.areaReady.value);assert.ok(!h.applySimilarArea())}
 h.areaThreshold.value=30;h.sel.value=[];assert.ok(!h.areaReady.value);assert.ok(!h.applySimilarArea())
 h.areaDialog.value=false;h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.openSimilarFaceMetric('VERT_NORMAL'));assert.ok(h.applySimilarArea())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_FACE_NORMAL',mode:'v',ids:[0,1],threshold:.01,compare:'EQUAL'});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('similar seam queries native EDGE_SEAM with no compare/threshold/UV island surrogate, keeps history',async t=>{
 const h=harness(t);h.mode.value='e';h.mesh.value={...source,matrix:null}
 assert.ok(h.canSelectNativeEdgeAttribute.value);assert.ok(h.selectSimilarEdgeSeam())
 const selection={kind:'SIMILAR_EDGE_SEAM',mode:'e',ids:[0],history:[0]}
 assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
 h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相同接缝状态.*未写入存档/)
})
test('similar seam refuses missing native scope/seed and rejects wrong receipt or stale direct history',async t=>{
 const h=harness(t);assert.ok(!h.selectSimilarEdgeSeam());h.mode.value='e';h.sel.value=[];assert.ok(!h.selectSimilarEdgeSeam())
 h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.selectSimilarEdgeSeam())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_EDGE_SEAM',mode:'e',ids:[1],history:[],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('similar sharpness queries native EDGE_SHARPNESS with no compare/threshold/face smooth surrogate, keeps history',async t=>{
 const h=harness(t);h.mode.value='e';h.mesh.value={...source,matrix:null}
 assert.ok(h.canSelectNativeEdgeAttribute.value);assert.ok(h.selectSimilarEdgeSharpness())
 const selection={kind:'SIMILAR_EDGE_SHARPNESS',mode:'e',ids:[0],history:[0]}
 assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
 h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相同锐边状态.*未写入存档/)
})
test('similar sharpness refuses missing native scope/seed and rejects wrong receipt or stale direct history',async t=>{
 const h=harness(t);assert.ok(!h.selectSimilarEdgeSharpness());h.mode.value='e';h.sel.value=[];assert.ok(!h.selectSimilarEdgeSharpness())
 h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.selectSimilarEdgeSharpness())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_EDGE_SHARPNESS',mode:'e',ids:[1],history:[],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('similar face smooth queries native FACE_SMOOTH with no compare/threshold/edge sharp surrogate, keeps history',async t=>{
 const h=harness(t);h.mode.value='f';h.mesh.value={...source,count:[5,3,2],faces:[[0,1,2],[1,2,3]],matrix:null}
 assert.ok(h.canSelectNativeFaceSmooth.value);assert.ok(h.selectSimilarFaceSmooth())
 const selection={kind:'SIMILAR_FACE_SMOOTH',mode:'f',ids:[0],history:[0]}
 assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
 h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相同平直\/平滑状态.*未写入存档/)
})
test('similar face smooth refuses missing native scope/seed and rejects wrong receipt or stale direct history',async t=>{
 const h=harness(t);assert.ok(!h.selectSimilarFaceSmooth());h.mode.value='f';h.sel.value=[];assert.ok(!h.selectSimilarFaceSmooth())
 h.mesh.value={...source,count:[5,3,2],faces:[[0,1,2],[1,2,3]]};h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.selectSimilarFaceSmooth())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_FACE_SMOOTH',mode:'f',ids:[1],history:[],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('native coplanar uses raw combined 0–1 plane threshold, not normalized degrees; preserves seed/history',async t=>{
 for(const threshold of [0,.01,.125,1]){
  const h=harness(t);h.mode.value='f';assert.ok(h.openSimilarFaceMetric('COPLANAR'))
  assert.equal(h.areaThreshold.value,.01);assert.equal(h.calls.length,0)
  h.areaThreshold.value=threshold;assert.ok(h.applySimilarArea())
  const selection={kind:'SIMILAR_FACE_COPLANAR',mode:'f',ids:[0],history:[0],threshold,compare:'EQUAL'}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相似共面.*未写入存档/)
 }
})
test('native coplanar refuses invalid bounds, non-EQUAL, stale intent and wrong native receipt',async t=>{
 const h=harness(t);h.mode.value='f';assert.ok(h.openSimilarFaceMetric('COPLANAR'))
 for(const value of [-1,1.01,NaN,'0.1']){h.areaThreshold.value=value;assert.ok(!h.applySimilarArea())}
 h.areaThreshold.value=.125;h.areaCompare.value='GREATER';assert.ok(!h.applySimilarArea());h.areaCompare.value='EQUAL'
 h.meshPickHistory.value=[];assert.ok(!h.applySimilarArea());assert.equal(h.calls.length,0)
 h.areaDialog.value=false;h.meshPickHistory.value=[0];assert.ok(h.openSimilarFaceMetric('COPLANAR'));assert.ok(h.applySimilarArea())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_FACE_COPLANAR',mode:'f',ids:[0],threshold:.125,compare:'EQUAL',extend:true});await settle()
 assert.match(h.err.value,/无法验证/)
})

test('native edge face angle uses raw radians 0–1 (not normalized direction), exact history and response',async t=>{
 for(const threshold of [0,.01,.125,1]){
  const h=harness(t);h.mode.value='e';assert.ok(h.openSimilarFaceMetric('EDGE_FACE_ANGLE'))
  assert.equal(h.areaThreshold.value,.01);assert.equal(h.calls.length,0)
  h.areaThreshold.value=threshold;assert.ok(h.applySimilarArea())
  const selection={kind:'SIMILAR_EDGE_FACE_ANGLE',mode:'e',ids:[0],history:[0],threshold,compare:'EQUAL'}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相邻面夹角.*未写入存档/)
 }
})
test('edge face angle rejects non-edge domain, invalid raw threshold or compare, stale intent and mismatched receipt',async t=>{
 const h=harness(t);assert.ok(!h.openSimilarFaceMetric('EDGE_FACE_ANGLE'));h.mode.value='e';assert.ok(h.openSimilarFaceMetric('EDGE_FACE_ANGLE'))
 for(const n of [-1,1.01,'0.1',NaN]){h.areaThreshold.value=n;assert.ok(!h.applySimilarArea())}
 h.areaThreshold.value=.125;h.areaCompare.value='LESS';assert.ok(!h.applySimilarArea());h.areaCompare.value='EQUAL'
 h.sel.value=[];assert.ok(!h.applySimilarArea());assert.equal(h.calls.length,0)
 h.areaDialog.value=false;h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.openSimilarFaceMetric('EDGE_FACE_ANGLE'));assert.ok(h.applySimilarArea())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_EDGE_FACE_ANGLE',mode:'e',ids:[0],threshold:.125,compare:'EQUAL',extend:true});await settle()
 assert.match(h.err.value,/无法验证/)
})

test('native edge crease selects original weights without requiring transforms or writing, all native compare types',async t=>{
 for(const compare of ['EQUAL','GREATER','LESS']){
  const h=harness(t);h.mode.value='e';h.mesh.value={...source,matrix:null};assert.ok(h.openSimilarFaceMetric('EDGE_CREASE'))
  assert.equal(h.areaThreshold.value,.01);assert.equal(h.calls.length,0);h.areaThreshold.value=.125;h.areaCompare.value=compare;assert.ok(h.applySimilarArea())
  const selection={kind:'SIMILAR_EDGE_CREASE',mode:'e',ids:[0],history:[0],threshold:.125,compare}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相似折痕权重.*未写入存档/)
 }
})
test('edge crease refuses invalid threshold, stale direct reference or wrong receipt, no attribute mutation',async t=>{
 const h=harness(t);assert.ok(!h.openSimilarFaceMetric('EDGE_CREASE'));h.mode.value='e';assert.ok(h.openSimilarFaceMetric('EDGE_CREASE'))
 for(const n of [-1,1.01,'0.1',NaN]){h.areaThreshold.value=n;assert.ok(!h.applySimilarArea())}
 h.areaThreshold.value=.125;h.areaCompare.value='NOTEQUAL';assert.ok(!h.applySimilarArea());h.areaCompare.value='EQUAL'
 h.meshPickHistory.value=[];assert.ok(!h.applySimilarArea());assert.equal(h.calls.length,0)
 h.areaDialog.value=false;h.meshPickHistory.value=[0];assert.ok(h.openSimilarFaceMetric('EDGE_CREASE'));assert.ok(h.applySimilarArea())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_EDGE_CREASE',mode:'e',ids:[0],threshold:.125,compare:'EQUAL',extend:true});await settle()
 assert.match(h.err.value,/无法验证/)
})

test('native edge bevel selects original weights without requiring transforms or writing, all native compare types',async t=>{
 for(const compare of ['EQUAL','GREATER','LESS']){
  const h=harness(t);h.mode.value='e';h.mesh.value={...source,matrix:null};assert.ok(h.openSimilarFaceMetric('EDGE_BEVEL'))
  assert.equal(h.areaThreshold.value,.01);assert.equal(h.calls.length,0);h.areaThreshold.value=.125;h.areaCompare.value=compare;assert.ok(h.applySimilarArea())
  const selection={kind:'SIMILAR_EDGE_BEVEL',mode:'e',ids:[0],history:[0],threshold:.125,compare}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相似倒角权重.*未写入存档/)
 }
})
test('edge bevel refuses invalid threshold, stale direct reference or wrong receipt, no attribute mutation',async t=>{
 const h=harness(t);assert.ok(!h.openSimilarFaceMetric('EDGE_BEVEL'));h.mode.value='e';assert.ok(h.openSimilarFaceMetric('EDGE_BEVEL'))
 for(const n of [-1,1.01,'0.1',NaN]){h.areaThreshold.value=n;assert.ok(!h.applySimilarArea())}
 h.areaThreshold.value=.125;h.areaCompare.value='NOTEQUAL';assert.ok(!h.applySimilarArea());h.areaCompare.value='EQUAL'
 h.meshPickHistory.value=[];assert.ok(!h.applySimilarArea());assert.equal(h.calls.length,0)
 h.areaDialog.value=false;h.meshPickHistory.value=[0];assert.ok(h.openSimilarFaceMetric('EDGE_BEVEL'));assert.ok(h.applySimilarArea())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_EDGE_BEVEL',mode:'e',ids:[0],threshold:.125,compare:'EQUAL',extend:true});await settle()
 assert.match(h.err.value,/无法验证/)
})

test('native vertex crease selects original weights without requiring transforms or writing, all native compare types',async t=>{
 for(const compare of ['EQUAL','GREATER','LESS']){
  const h=harness(t);h.mode.value='v';h.mesh.value={...source,matrix:null};assert.ok(h.openSimilarFaceMetric('VERT_CREASE'))
  assert.equal(h.areaThreshold.value,.01);assert.equal(h.calls.length,0);h.areaThreshold.value=.125;h.areaCompare.value=compare;assert.ok(h.applySimilarArea())
  const selection={kind:'SIMILAR_VERT_CREASE',mode:'v',ids:[0],history:[0],threshold:.125,compare}
  assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
  h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
  assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相似点折痕权重.*未写入存档/)
 }
})
test('vertex crease refuses invalid threshold, stale direct reference or wrong receipt, no attribute mutation',async t=>{
 const h=harness(t);h.mode.value='e';assert.ok(!h.openSimilarFaceMetric('VERT_CREASE'));h.mode.value='v';assert.ok(h.openSimilarFaceMetric('VERT_CREASE'))
 for(const n of [-1,1.01,'0.1',NaN]){h.areaThreshold.value=n;assert.ok(!h.applySimilarArea())}
 h.areaThreshold.value=.125;h.areaCompare.value='NOTEQUAL';assert.ok(!h.applySimilarArea());h.areaCompare.value='EQUAL'
 h.meshPickHistory.value=[];assert.ok(!h.applySimilarArea());assert.equal(h.calls.length,0)
 h.areaDialog.value=false;h.meshPickHistory.value=[0];assert.ok(h.openSimilarFaceMetric('VERT_CREASE'));assert.ok(h.applySimilarArea())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_VERT_CREASE',mode:'v',ids:[0],threshold:.125,compare:'EQUAL',extend:true});await settle()
 assert.match(h.err.value,/无法验证/)
})

test('native similar vertex groups uses seed only and no active-group/threshold parameters, preserves history',async t=>{
 const h=harness(t);h.mesh.value={...source,matrix:null};assert.ok(h.selectSimilarVertexGroups())
 const selection={kind:'SIMILAR_VERT_GROUPS',mode:'v',ids:[0],history:[0]}
 assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
 h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相同正权重顶点组.*未写入存档/)
})
test('vertex groups query rejects wrong domain, missing seed and mismatched history receipt',async t=>{
 const h=harness(t);h.mode.value='e';assert.ok(!h.selectSimilarVertexGroups());h.mode.value='v';h.sel.value=[];assert.ok(!h.selectSimilarVertexGroups())
 h.sel.value=[0];h.meshPickHistory.value=[0];assert.ok(h.selectSimilarVertexGroups())
 h.calls[0].resolve({...receipt,kind:'SIMILAR_VERT_GROUPS',mode:'v',ids:[0,1],history:[],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0]);assert.match(h.err.value,/无法验证/)
})

test('native Freestyle edge query requires actual build capability, no compare/threshold, keeps direct history',async t=>{
 const h=harness(t);h.mode.value='e';assert.ok(!h.canSelectNativeEdgeFreestyle.value);assert.ok(!h.selectSimilarEdgeFreestyle())
 h.state.value={revision:7,nativeFreestyleEdgeAvailable:false};assert.ok(!h.selectSimilarEdgeFreestyle())
 h.state.value={revision:7,nativeFreestyleEdgeAvailable:true};assert.ok(h.canSelectNativeEdgeFreestyle.value);assert.ok(h.selectSimilarEdgeFreestyle())
 const selection={kind:'SIMILAR_EDGE_FREESTYLE',mode:'e',ids:[0],history:[0]}
 assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
 h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相同Freestyle边标记.*未写入存档/)
})

test('native Freestyle face query requires actual build capability, no compare/threshold, keeps direct history',async t=>{
 const h=harness(t);h.mode.value='f';h.mesh.value={...source,count:[5,3,2],faces:[[0,1,2],[1,2,3]],matrix:null};assert.ok(!h.canSelectNativeFaceFreestyle.value);assert.ok(!h.selectSimilarFaceFreestyle())
 h.state.value={revision:7,nativeFreestyleFaceAvailable:false};assert.ok(!h.selectSimilarFaceFreestyle())
 h.state.value={revision:7,nativeFreestyleFaceAvailable:true};assert.ok(h.canSelectNativeFaceFreestyle.value);assert.ok(h.selectSimilarFaceFreestyle())
 const selection={kind:'SIMILAR_FACE_FREESTYLE',mode:'f',ids:[0],history:[0]}
 assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
 h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[0]);assert.match(h.status.value,/原生相同Freestyle面标记.*未写入存档/)
})

test('native Face Regions is face-only, needs two seeds, keeps ordered history without exposing threshold or writing an edit',async t=>{
 const h=harness(t);h.mode.value='f';h.mesh.value={...source,count:[5,3,2],faces:[[0,1,2],[1,2,3]],matrix:null}
 assert.equal(h.selectSimilarFaceRegions(),false)
 h.sel.value=[1,0];h.meshPickHistory.value=[1,0];h.mode.value='e';assert.equal(h.selectSimilarFaceRegions(),false)
 h.mode.value='f';assert.equal(h.selectSimilarFaceRegions(),true)
 const selection={kind:'SIMILAR_FACE_REGIONS',mode:'f',ids:[1,0],history:[1,0]}
 assert.deepEqual(JSON.parse(h.calls[0].options.body).selection,selection)
 h.calls[0].resolve({...receipt,...selection,ids:[0,1],extend:true});await settle()
 assert.deepEqual(h.sel.value,[0,1]);assert.deepEqual(h.meshPickHistory.value,[1,0]);assert.match(h.status.value,/原生相似面区域.*未写入存档/)
})
