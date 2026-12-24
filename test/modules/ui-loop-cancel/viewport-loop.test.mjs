import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {typedSlidePercent} from '../../../src/loopcut.js'
const src=await readFile(new URL('../../../src/viewport.js',import.meta.url),'utf8')
const hits=src.slice(src.indexOf('  function hits(e,preview=false,readOnly=false)'),src.indexOf('  function rectFor(e)'))
const finish=src.slice(src.indexOf('  function finishLoop(center)'),src.indexOf('  function confirmLoop()'))
const mesh={vertices:[[10,10,0],[90,10,0],[90,90,0],[10,90,0]],edges:[[0,1],[1,2],[2,3],[3,0]],faces:[[0,1,2,3]],objectHidden:false}
function fixture(mode,{hiddenEdges=[],hiddenVertices=[]}={}){
 const calls=[]
 const points=mesh.vertices.map(v=>new T.Vector3(...v))
 const args={calls,T,mesh,mode,tool:'loop',sceneView:null,busy:false,moving:false,previewing:false,display:'edit',xray:true,renderer:{domElement:{getBoundingClientRect:()=>({left:0,top:0,width:100,height:100})}},
  ndc:new T.Vector2(),camera:{updateMatrixWorld(){},far:100,near:.01},rc:{setFromCamera(){}},solid:{},g:{matrixWorld:new T.Matrix4()},
  hidden:{v:new Set(hiddenVertices),e:new Set(hiddenEdges),f:new Set()},seg:new T.Line3(),edgePickPoint:new T.Vector3(),
  projectLoopPoints:()=>points,edgePickCandidates:()=>null,loopProjection:null,apparentSpan:()=>5,sizeRatio:()=>1,typedSlidePercent,
  convert:p=>new T.Vector3(...p),screen:p=>p,handlers:{select:id=>calls.push(['selection',id]),cancelCut:()=>calls.push(['cancel']),cut:arg=>calls.push(['cut',arg]),slide:()=>{}}
 }
 const api=new Function(...Object.keys(args),`
 let loopSlide=null,loopRoute=null,loopCount=1;
 function ringPreview(i){calls.push(['ring',i]);loopRoute=i===null?null:{index:i,anchor:0}}
 function beginSlide(){calls.push(['begin-slide']);loopSlide={factor:.7,digits:''}}
 function resetLoop(){loopSlide=null;loopRoute=null;calls.push(['reset'])}
 function moveSlide(){}
 `+hits+finish+`\nreturn {hits,finishLoop,setCount:n=>{loopCount=n},resetLoop,setSlide:v=>{loopSlide=v},getRoute:()=>loopRoute};`)(...Object.values(args))
 // Expose calls as external array rather than copying production hit-test logic.
 return {api,calls,args}
}
const pointer={button:0,clientX:50,clientY:10,pointerType:'mouse'}
test('actual viewport hits uses edge ring from all original selection domains, hidden EDGE ids not hidden vertex/face ids',()=>{
 for(const mode of ['v','e','f']){
  const {api,calls}=fixture(mode,{hiddenVertices:[0]})
  api.hits(pointer,true);assert.deepEqual(calls,[['ring',0]],mode)
  api.hits(pointer);assert.deepEqual(calls.slice(-2),[['ring',0],['begin-slide']])
  api.finishLoop(true);assert.deepEqual(calls.slice(-2),[['reset'],['cut',{i:0,anchor:0,factor:.5}]])
  const hidden=fixture(mode,{hiddenEdges:[0]});hidden.api.hits(pointer,true)
  assert.deepEqual(hidden.calls,[['ring',null]])
 }
})
test('actual viewport right-click before slide cancels, second-stage right-click centers and multi-cut still submits once',()=>{
 const h=fixture('v')
 h.api.hits(pointer,true);h.api.finishLoop(true)
 assert.deepEqual(h.calls,[['ring',0],['reset'],['cancel']])
 assert.equal(h.api.getRoute(),null)
 h.calls.length=0;h.api.setCount(3);h.api.hits(pointer)
 assert.deepEqual(h.calls,[['ring',0],['reset'],['cut',{i:0,anchor:0,factor:.5,cuts:3}]])
})
