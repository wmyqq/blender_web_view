import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {nativeFaceCenterPositions,nativeFaceCenterVisible,bindNativeFaceDotShader} from '../../../src/native-face-centers.js'
const vertices=[[-1.5,0,-.5],[-.5,0,-.5],[.5,0,-.5],[1.5,0,-.5],[-1.5,0,.5],[-.5,0,.5],[.5,0,.5],[1.5,0,.5]]
const faces=[[0,1,5,4],[1,2,6,5],[2,3,7,6]]
const mesh={editable:true,vertices,faces,hidden:{v:[],e:[],f:[]},elementIndexOverlay:{block:null,vertices,faces:faces.map((ids,i)=>[ids,[i-1,0,0]])}}
test('static center uses exact native original face indices; hidden and missing centers omitted',()=>{
 assert.deepEqual(nativeFaceCenterPositions(mesh),[[-1,0,0],[0,0,0],[1,0,0]])
 const hidden=structuredClone(mesh);hidden.hidden.f=[1];hidden.elementIndexOverlay.faces[1]=null
 assert.deepEqual(nativeFaceCenterPositions(hidden),[[-1,0,0],null,[1,0,0]])
 const stale=structuredClone(mesh);stale.elementIndexOverlay.faces[0][0]=[0,4,5,1]
 assert.deepEqual(nativeFaceCenterPositions(stale),[null,[0,0,0],[1,0,0]])
 assert.equal(nativeFaceCenterPositions({...mesh,elementIndexOverlay:null}),null)
})
test('same-cage certified current draft uses native median of actual Float32 positions, not stale face center',()=>{
 const moved=new Set([0,1,2,4,5,6])
 const draft={...mesh,vertices:mesh.vertices.map((p,i)=>moved.has(i)?[p[0],p[1],p[2]+.25]:p)}
 assert.deepEqual(nativeFaceCenterPositions(draft,mesh),[[-1,0,.25],[0,0,.25],[1,0,.125]])
 const bad={...draft,vertices:draft.vertices.map((p,i)=>i===3?[1.5000001,0,-.5]:p)}
 assert.deepEqual(nativeFaceCenterPositions(bad,mesh),[[-1,0,.25],[0,0,.25],null])
 assert.equal(nativeFaceCenterPositions({...draft,faces:faces.slice().reverse()},mesh),null)
})
test('native Face Center setting default-off, Xray forced, independent of selection and no unverified center',()=>{
 for(const edit of [false,true])for(const mode of ['v','e','f'])for(const xray of [false,true])for(const wireframe of [false,true])for(const setting of [false,true])for(const hasCenters of [false,true]){
  assert.equal(nativeFaceCenterVisible({edit,mode,xray,wireframe,setting,hasCenters}),edit&&mode==='f'&&hasCenters&&(xray||setting&&!wireframe))
 }
})
test('native face dot round 3px fragment and view-specific depth bias keep existing point material',()=>{
 const material=new T.PointsMaterial({size:3,sizeAttenuation:false,depthTest:true,depthWrite:false})
 bindNativeFaceDotShader(material)
 const shader={vertexShader:T.ShaderLib.points.vertexShader,fragmentShader:T.ShaderLib.points.fragmentShader}
 material.onBeforeCompile(shader)
 assert.match(shader.vertexShader,/isPerspectiveMatrix\(projectionMatrix\) \? 0.00035 : 0.000001/)
 assert.match(shader.fragmentShader,/dot\(p,p\) > 0.25\) discard/)
 assert.equal(material.size,3)
 assert.equal(material.depthTest,true)
 assert.equal(material.depthWrite,false)
})
