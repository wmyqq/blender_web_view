import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createScreenSelectionProjection} from '../../../src/modules/lasso-select/projected-selection.mjs'
import {makeLassoBudget,prepareLassoPolygon,selectLasso,lassoContains,updateLassoSelection} from '../../../src/modules/lasso-select/lasso-select.mjs'
import {lassoMode,createLassoGesture} from '../../../src/modules/lasso-select/lasso-gesture.mjs'
import {createCircleVisibility} from '../../../src/modules/circle-select/circle-select.mjs'
import {nearestLoopSurface,nearestLoopHit} from '../../../src/loop-depth-pick.mjs'
const camera=new T.OrthographicCamera(-2,2,2,-2,.01,100);camera.position.z=10;camera.lookAt(0,0,0);camera.updateMatrixWorld()
const matrix=new T.Matrix4(),width=400,height=400
const quad=y=>[[-1,y,-1],[1,y,-1],[1,y,1],[-1,y,1]]
const mesh={vertices:[...quad(0),...quad(2)],faces:[[0,1,2,3],[4,5,6,7]],
  edges:[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4]],tri:[[0,1,2,0],[0,2,3,0],[4,5,6,1],[4,6,7,1]]}
const source=raw=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(raw.vertices.flatMap(([x,y,z])=>[x,z,-y]),3));g.setIndex(raw.tri.flatMap(t=>t.slice(0,3)))
  const o=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));o.updateMatrixWorld();return o
}
const solid=source(mesh)
const visibility=createCircleVisibility({camera,solid,triPicker:mesh.tri,width,height,nearestSurface:nearestLoopSurface,nearestFace:nearestLoopHit})
const project=(mode,xray,over={})=>createScreenSelectionProjection({mesh,camera,matrixWorld:matrix,width,height,mode,xray,visibility,...over})
const rect=(l,t,r,b)=>[{x:l,y:t},{x:r,y:t},{x:r,y:b},{x:l,y:b}]
const budget=()=>makeLassoBudget({ms:1000,work:1e7})
const select=(p,path,args={})=>selectLasso(p,path,{budget:budget(),...args})
test('strict true concave polygon, no bbox false positives; reject bowtie/self-touch/too many/degenerate/scope-out',()=>{
  const concave=[{x:50,y:50},{x:350,y:50},{x:350,y:140},{x:140,y:140},{x:140,y:350},{x:50,y:350}]
  const p=prepareLassoPolygon(concave,width,height,budget());assert(p.ok)
  assert(lassoContains(p.points,{x:100,y:300}));assert(!lassoContains(p.points,{x:300,y:300}))
  assert(!lassoContains(p.points,{x:140,y:220}));assert(!lassoContains(p.points,{x:50,y:100}))
  assert.deepEqual(select(project('v',true),concave).ids,[0,2,3,4,6,7])
  for(const path of [Array.from({length:129},()=>({x:1,y:1})),[{x:0,y:0},{x:40,y:40},{x:0,y:50},{x:45,y:0},{x:45,y:50}],
    [{x:0,y:0},{x:0,y:2},{x:0,y:5}],rect(0,0,401,10)])
    assert.equal(prepareLassoPolygon(path,width,height,budget()).ok,false)
})
test('Xray vertex/face center vs solid actual source-face ID/context proof, no hidden/polygon outside selection',()=>{
  assert.deepEqual(select(project('v',true),rect(80,280,120,320)).ids,[0,4])
  assert.deepEqual(select(project('v',false),rect(80,280,120,320)).ids,[0])
  assert.deepEqual(select(project('f',true),rect(170,170,230,230)).ids,[0,1])
  assert.deepEqual(select(project('f',true),rect(110,110,140,145)).ids,[])
  assert.deepEqual(select(project('f',false),rect(110,110,140,145)).ids,[0])
  const blocker=source({vertices:quad(-1).map(([x,y,z])=>[x*1.5,y,z*1.5]),tri:[[0,1,2,0],[0,2,3,0]]})
  const occlusion=createCircleVisibility({camera,solid,occluders:[blocker],triPicker:mesh.tri,width,height,nearestSurface:nearestLoopSurface,nearestFace:nearestLoopHit})
  assert.deepEqual(select(project('f',false,{visibility:occlusion}),rect(170,170,230,230)).ids,[])
  assert.deepEqual(select(project('v',false,{visibility:occlusion}),rect(80,280,120,320)).ids,[])
  assert.deepEqual(select(project('f',true,{mesh:{...mesh,hidden:{f:[0]}}}),rect(170,170,230,230)).ids,[1])
  const clipped={vertices:[[-1,-9.995,-1],[1,-9,-1],[0,-9,1]],edges:[[0,1],[1,2],[2,0]],faces:[[0,1,2]],tri:[[0,1,2,0]]}
  const unknown=select(project('f',false,{mesh:clipped}),rect(100,100,300,300))
  assert.equal(unknown.reason,'clipped-face');assert.deepEqual(unknown.ids,[])
})
test('native edge full changed IDs priority, partial fallback when no full changes; clipped crossing and context occlusion',()=>{
  const m={vertices:[[-.5,0,0],[.5,0,0],[-1.8,0,.5],[1.8,0,.5]],edges:[[0,1],[2,3]],faces:[],tri:[]}
  const p=project('e',true,{mesh:m}),path=rect(130,130,270,230)
  assert.deepEqual(select(p,path).ids,[0])
  assert.deepEqual(select(p,path,{selected:[0]}).ids,[1])
  assert.deepEqual(select(p,path,{mode:'SUB',selected:[0,1]}).ids,[0])
  assert.deepEqual(select(p,path,{mode:'SUB',selected:[1]}).ids,[1])
  assert.deepEqual(select(project('e',false),rect(180,290,220,310)).ids,[0])
  const crossing={...m,vertices:[[-9,0,0],[9,0,0]],edges:[[0,1]]}
  assert.deepEqual(select(project('e',true,{mesh:crossing}),rect(195,195,205,205)).ids,[0])
})
test('SET is explicit only on Xray by default; ADD/SUB and replacement atomic; budget/shape failure cannot clear selection',()=>{
  assert.deepEqual(select(project('f',false),rect(110,110,140,145),{mode:'SET',selected:[1]}).reason,'unsupported-set')
  const ok=select(project('f',true),rect(170,170,230,230),{mode:'SET',selected:[9]})
  assert.deepEqual(updateLassoSelection([9],[9],ok,'SET'),{selected:[0,1],history:[]})
  const empty=select(project('f',true),rect(10,10,20,20),{mode:'SET',selected:[1]})
  assert.deepEqual(updateLassoSelection([1],[1],empty,'SET'),{selected:[],history:[]})
  assert.equal(updateLassoSelection([1],[1],selectLasso(project('f',true),rect(1,1,399,399),
    {mode:'SET',selected:[1],budget:makeLassoBudget({work:2,ms:1000})}),'SET'),null)
  let calls=0;const p=selectLasso(project('f',false),rect(80,80,320,320),{
    budget:makeLassoBudget({ms:1,now:()=>calls++<30?0:100,work:100000})})
  assert.equal(p.reason,'budget');assert.deepEqual(p.ids,[])
})
test('native gesture mapping, release only, Esc/stale/unsupported and lost button do not alter selection',()=>{
  const e={button:2,pointerType:'mouse',ctrlKey:true,shiftKey:false,pointerId:1,buttons:2}
  assert.equal(lassoMode(e,'shortcut'),'ADD');assert.equal(lassoMode({...e,shiftKey:true},'shortcut'),'SUB')
  assert.equal(lassoMode({...e,button:0,ctrlKey:false},'tool'),'SET')
  assert.equal(lassoMode({...e,button:0,shiftKey:true},'tool'),null)
  assert.equal(lassoMode({...e,button:0,ctrlKey:false,shiftKey:true},'tool'),null)
  assert.equal(select(project('v',false),rect(80,280,120,320),{mode:'SET',allowApproximateSet:true}).reason,'unsupported-set')
  let live={epoch:1,revision:3,object:'原网格',mode:'v',xray:true,viewKey:'front'},selected=[7],history=[7],commits=0,notes=[]
  const c=createLassoGesture({getScope:()=>live,makeProjection:s=>project('v',s.xray),getSelection:()=>({selected,history}),
    onResult:r=>{commits++;({selected,history}=r);assert(!c.isActive());assert.equal(c.check(),false)},onFinish:r=>notes.push(r)})
  const path=rect(80,280,120,320)
  assert(c.start(e,'shortcut',path[0]));for(const p of path.slice(1))c.move(e,p)
  assert.deepEqual(selected,[7]);assert(c.release(e,path[0]));assert.deepEqual(selected,[7,0,4]);assert.equal(commits,1)
  assert(c.start(e,'shortcut',path[0]));c.move(e,path[1]);c.cancel();assert.equal(commits,1)
  assert(c.start(e,'shortcut',path[0]));live={...live,revision:4};assert(!c.release(e,path[0]));assert.equal(commits,1)
  live={...live,xray:false}
  assert(!c.start({...e,button:0,ctrlKey:false},'tool',path[0]));assert.equal(notes.at(-1).reason,'unsupported-set')
  assert(c.start(e,'shortcut',path[0]));c.move({...e,buttons:0},path[1]);assert(!c.isActive());assert.equal(notes.at(-1).reason,'lost-button')
})

test('persistent CLICK_DRAG Lasso owns no ordinary click; X-Ray accepts left SET/ADD/SUB and commits only at release',()=>{
  const e={button:0,pointerType:'mouse',ctrlKey:false,shiftKey:false,pointerId:1,buttons:1}
  assert.equal(lassoMode(e,'persistent'),'SET')
  assert.equal(lassoMode({...e,shiftKey:true},'persistent'),'ADD')
  assert.equal(lassoMode({...e,ctrlKey:true},'persistent'),'SUB')
  assert.equal(lassoMode({...e,shiftKey:true,ctrlKey:true},'persistent'),null)
  let live={epoch:1,revision:3,object:'原网格',mode:'v',xray:true,viewKey:'front'},selected=[7],history=[7],commits=0,paths=[]
  const c=createLassoGesture({getScope:()=>live,makeProjection:s=>project('v',s.xray),getSelection:()=>({selected,history}),
    onResult:r=>{commits++;({selected,history}=r)},onPath:p=>paths.push(p)})
  const path=rect(80,280,120,320)
  assert(c.start(e,'persistent',path[0]));assert.deepEqual(paths,[])
  assert(c.acceptClick(e));assert(!c.isActive());assert.equal(commits,0);assert.deepEqual(selected,[7])
  assert(c.start(e,'persistent',path[0]));for(const p of path.slice(1))c.move(e,p)
  assert(paths.at(-1).length>=3);assert.equal(commits,0)
  assert(c.release(e,path[0]));assert.deepEqual(selected,[0,4]);assert.equal(commits,1)
  const sub={...e,ctrlKey:true}
  assert(c.start(sub,'persistent',path[0]));for(const p of path.slice(1))c.move(sub,p)
  assert(c.release(sub,path[0]));assert.deepEqual(selected,[]);assert.equal(commits,2)
  live={...live,xray:false}
  assert(!c.start({...e,shiftKey:true},'persistent',path[0]));assert.equal(commits,2)
})

test('native X-Ray combine modes: XOR toggles hits, AND only affects projected eligible elements; hidden and clipped protected',()=>{
  const path=rect(80,280,120,320)
  const raw={...mesh,vertices:[...mesh.vertices,[9,0,0]],hidden:{v:[4]}}
  const p=project('v',true,{mesh:raw})
  const xor=select(p,path,{mode:'XOR',selected:[0,1,8]})
  assert.deepEqual(xor.ids,[0])
  assert.deepEqual(updateLassoSelection([0,1,8],[0,8],xor,'XOR'),{selected:[1,8],history:[8]})
  const and=select(p,path,{mode:'AND',selected:[0,1,8]})
  assert.deepEqual(updateLassoSelection([0,1,8],[0,1,8],and,'AND'),{selected:[0,8],history:[0,8]})
  assert(!and.eligible.includes(4));assert(!and.eligible.includes(8))
  const face=select(project('f',true),rect(170,170,230,230),{mode:'XOR',selected:[0]})
  assert.deepEqual(updateLassoSelection([0],[0],face,'XOR'),{selected:[1],history:[]})
  for(const p of [project('e',true),project('v',false)])assert.equal(select(p,path,{mode:'AND'}).ok,false)
  const e={pointerType:'mouse',button:0,shiftKey:true,ctrlKey:true}
  assert.equal(lassoMode(e,'persistent',false,'XOR',true),'AND')
  assert.equal(lassoMode(e,'persistent',false,'SET',false),null)
  assert.equal(lassoMode({...e,button:2},'shortcut',false,'AND',true),'SUB')
})
