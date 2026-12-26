import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {cageDepthAt,pickDepthReason} from '../../../src/edit-pick-depth.mjs'
import {contextDepthSurfaces} from '../../../src/modules/mat-12/context-surface.mjs'
const src=await readFile(new URL('../../../src/viewport.js',import.meta.url),'utf8')
const code=src.slice(src.indexOf('  function hits(e,preview=false,readOnly=false)'),src.indexOf('  function rectFor(e)'))
const screen=src.slice(src.indexOf('  const screen='),src.indexOf('\n',src.indexOf('  const screen=')))
const convertSource=src.slice(src.indexOf('const convert ='),src.indexOf('\n',src.indexOf('const convert =')))
const convert=new Function('T',convertSource+'\nreturn convert')(T)
const base={name:'Wires',editable:true,vertices:[[-3,0,0],[-1,0,0],[1,0,0],[3,0,0]],edges:[[0,1],[2,3]],faces:[],tri:[],hidden:{v:[],e:[],f:[]},modifierInfo:[]}
const mouse=(x,y,options={})=>({clientX:x,clientY:y,pointerType:'mouse',button:0,buttons:0,...options})
function harness(input=base,domain='v'){
 const mesh=structuredClone(input),calls=[],rect={left:37,top:44,width:500,height:500},flags={hover:true,cover:false,active:true,windowFocused:true}
 const doc={activeElement:null,hasFocus:()=>flags.windowFocused,elementFromPoint:()=>flags.cover?{}:canvas}
 const canvas={ownerDocument:doc,getBoundingClientRect:()=>rect,matches:p=>p===':hover'&&flags.hover}
 doc.activeElement=canvas
 const camera=new T.OrthographicCamera(-5,5,5,-5,.1,100);camera.position.z=10;camera.lookAt(0,0,0);camera.updateMatrixWorld(true)
 const g=new T.Group(),surroundings=new T.Group()
 const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(mesh.vertices.flatMap(v=>convert(v).toArray()),3))
 geometry.setIndex(mesh.tri.flatMap(t=>t.slice(0,3)))
 const solid=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));g.add(solid);g.updateMatrixWorld(true)
 const args={T,mesh,meshBase:mesh,mode:domain,tool:'select',display:'edit',xray:false,sceneView:null,busy:false,moving:false,
  previewing:false,localPose:null,shading:'SOLID',grab:null,boxDrag:null,navGesture:null,pointer:null,modalClick:null,cursorClick:null,lassoPointer:null,loopSlide:null,
  circle:{isActive:()=>false},knife:{isActive:()=>false},canvas,renderer:{domElement:canvas},camera,ndc:new T.Vector2(),rc:new T.Raycaster(),g,solid,surroundings,triPicker:mesh.tri,
  hidden:{v:new Set(mesh.hidden?.v),e:new Set(mesh.hidden?.e),f:new Set(mesh.hidden?.f)},seg:new T.Line3(),edgePickPoint:new T.Vector3(),
  cageDepthAt,pickDepthReason,contextDepthSurfaces,apparentSpan:()=>10,sizeRatio:()=>1,
  handlers:{select:(...a)=>calls.push(['select',...a]),edgeSelect:(...a)=>calls.push(['edgeSelect',...a]),object:(...a)=>calls.push(['object',...a]),add:(...a)=>calls.push(['add',...a]),cut:(...a)=>calls.push(['cut',...a])}}
 const mutable=['mesh','meshBase','mode','tool','display','xray','sceneView','busy','moving','previewing','localPose','shading','grab','boxDrag','navGesture','pointer','modalClick','cursorClick','lassoPointer']
 const set=mutable.map(n=>'case '+JSON.stringify(n)+': '+n+'=value;break;').join('')
 const api=new Function(...Object.keys(args),convertSource+'\n'+screen+'\n'+code+'\nreturn {hits,rememberLinkedPointer,clearLinkedPointer,hoveredLinkedElement,set:(key,value)=>{switch(key){'+set+'}}}')(...Object.values(args))
 const hover=(x,y,options={})=>{api.rememberLinkedPointer(mouse(rect.left+x,rect.top+y,options));return api.hoveredLinkedElement(mesh,mesh,domain)}
 const at=(x,y)=>mouse(rect.left+x,rect.top+y)
 const query=()=>api.hoveredLinkedElement(mesh,mesh,domain)
 return {api,hover,query,at,mesh,calls,rect,flags,doc,canvas,g,surroundings,hidden:args.hidden,solid,camera}
}
test('actual read-only hit path returns same visible original point/edge as click but never invokes any selection/tool handlers',()=>{
 const p=harness()
 assert.equal(p.query(),null)
 assert.equal(p.hover(100,250),0);assert.deepEqual(p.calls,[])
 p.api.hits(p.at(100,250));assert.deepEqual(p.calls,[['select',0,undefined]])
 p.calls.length=0
 assert.equal(p.hover(250,100),null)
 assert.equal(p.hover(100,250,{pointerType:'touch'}),null)
 assert.equal(p.hover(100,250,{buttons:1}),null)
 assert.equal(p.hover(100,250),0);p.api.clearLinkedPointer();assert.equal(p.query(),null)
 assert.deepEqual(p.calls,[])
 const e=harness(base,'e')
 assert.equal(e.hover(150,250),0);assert.deepEqual(e.calls,[])
 e.api.hits(e.at(150,250));assert.equal(e.calls[0][1],0)
 e.calls.length=0;e.hidden.e.add(0);assert.equal(e.hover(150,250),null);assert.deepEqual(e.calls,[])
})
test('actual raycast depth rejects hidden point/endpoint, external opaque surface and self-occluded candidate, with no synthetic click',()=>{
 const h=harness();h.hidden.v.add(0);assert.equal(h.hover(100,250),null);h.hidden.v.delete(0)
 const cover=new T.Mesh(new T.PlaneGeometry(.5,.5),new T.MeshBasicMaterial({side:T.DoubleSide}))
 cover.position.set(-3,0,.5);h.surroundings.add(cover);h.surroundings.updateMatrixWorld(true)
 assert.equal(h.hover(100,250),null)
 cover.visible=false;assert.equal(h.hover(100,250),0)
 const e=harness(base,'e');e.hidden.v.add(0);assert.equal(e.hover(150,250),null)
 // The front quad covers a wire vertex behind it; the quad vertices are far
 // from the cursor. This invokes the same real candidate-pixel cage raycast.
 const occluded={...base,vertices:[...base.vertices,[-3.8,-.8,-.8],[-2.2,-.8,-.8],[-2.2,-.8,.8],[-3.8,-.8,.8]],
  edges:[...base.edges,[4,5],[5,6],[6,7],[7,4]],faces:[[4,5,6,7]],tri:[[4,5,6,0],[4,6,7,0]]}
 const self=harness(occluded);assert.equal(self.hover(100,250),null)
 assert.deepEqual([h.calls,e.calls,self.calls],[[],[],[]])
})
test('ambiguous visible overlapping points/edges are refused instead of guessing nearest or emulating GPU cycle',()=>{
 const ambiguous={...base,vertices:[[-3,0,0],[-1,0,0],[-2.92,0,0],[-.92,0,0]]}
 const p=harness(ambiguous);assert.equal(p.hover(100,250),null)
 assert.deepEqual(p.calls,[])
 p.api.hits(p.at(100,250));assert.deepEqual(p.calls,[['select',0,undefined]])
 const e=harness(ambiguous,'e');assert.equal(e.hover(150,250),null);assert.deepEqual(e.calls,[])
})
test('actual accessor requires current source cage, focus, pointer position and all viewport gesture/read-only guards',()=>{
 const h=harness();assert.equal(h.hover(100,250),0)
 assert.equal(h.api.hoveredLinkedElement({...h.mesh},{...h.mesh},'v'),null)
 assert.equal(h.api.hoveredLinkedElement(h.mesh,h.mesh,'e'),null)
 h.flags.hover=false;assert.equal(h.query(),null);h.flags.hover=true
 h.doc.activeElement={};assert.equal(h.query(),null);h.doc.activeElement=h.canvas
 h.flags.cover=true;assert.equal(h.query(),null);h.flags.cover=false
 h.flags.windowFocused=false;assert.equal(h.query(),null);h.flags.windowFocused=true
 for(const [k,v] of [['tool','loop'],['display','object'],['xray',true],['sceneView',{}],['busy',true],['moving',true],
  ['previewing',true],['localPose',{}],['shading','WIREFRAME'],['grab',{}],['boxDrag',{}],['navGesture',{}],['pointer',{}],
  ['modalClick',1],['cursorClick',{}],['lassoPointer',{}],['mesh',{...h.mesh}]]){
  h.api.set(k,v);assert.equal(h.query(),null,k)
  h.api.set(k,k==='tool'?'select':k==='display'?'edit':k==='shading'?'SOLID':k==='mesh'?h.mesh:['xray','busy','moving','previewing'].includes(k)?false:null)
 }
 assert.equal(h.query(),0)
 h.mesh.modifierInfo=[{kind:'MIRROR'}];assert.equal(h.query(),null);h.mesh.modifierInfo=[]
 h.mesh.evaluated={};assert.equal(h.query(),null);h.mesh.evaluated=null
 assert.equal(h.hover(600,250),null)
 assert.deepEqual(h.calls,[])
 for(const key of ['pointerleave','pointercancel','blur','pointerdown'])assert.ok(src.includes("canvas.addEventListener('"+key+"',clearLinkedPointer,true)"))
 for(const key of ['blur','resize'])assert.ok(src.includes("linkedWindow?.addEventListener('"+key+"',clearLinkedPointer)"))
})

test('actual read-only face ray uses original tri face IDs, one face diagonal is not ambiguity, external or coplanar distinct face refuses',()=>{
 const m={name:'Faces',editable:true,vertices:[[-2,0,-1],[0,0,-1],[0,0,1],[-2,0,1],[2,0,-1],[2,0,1]],
  edges:[[0,1],[1,2],[2,3],[3,0],[1,4],[4,5],[5,2]],faces:[[0,1,2,3],[1,4,5,2]],
  tri:[[0,1,2,0],[0,2,3,0],[1,4,5,1],[1,5,2,1]],hidden:{v:[],e:[],f:[]},modifierInfo:[],seamEdges:[1]}
 const h=harness(m,'f')
 assert.equal(h.hover(200,250),0);assert.equal(h.hover(300,250),1)
 assert.equal(h.hover(250,250),null) // exact shared boundary: distinct equal-depth face IDs
 const cover=new T.Mesh(new T.PlaneGeometry(.5,.5),new T.MeshBasicMaterial({side:T.DoubleSide}))
 cover.position.set(-1,0,.5);h.surroundings.add(cover);h.surroundings.updateMatrixWorld(true)
 assert.equal(h.hover(200,250),null);cover.visible=false;assert.equal(h.hover(200,250),0)
 h.hidden.f.add(0);assert.equal(h.hover(200,250),null)
 assert.deepEqual(h.calls,[])
 const coplanar={...m,tri:[...m.tri,[0,1,2,2],[0,2,3,2]],faces:[...m.faces,[0,1,2,3]]}
 const p=harness(coplanar,'f');assert.equal(p.hover(200,250),null);assert.deepEqual(p.calls,[])
})
