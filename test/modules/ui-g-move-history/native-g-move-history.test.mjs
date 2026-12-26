import {test} from 'node:test'
import assert from 'node:assert/strict'
import {captureGMoveHistory,verifiedGMoveHistory,canApplyGMoveHistory} from '../../../src/native-g-move-history.js'
const f=Math.fround
function meshOf(points=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]]){
 const edges=[[0,3],[0,1],[1,2],[2,3]],faces=[[0,1,2,3]]
 return {name:'Original',editable:true,meshWriteBlock:null,modifiers:[],modifierInfo:[],count:[4,4,1],
  vertices:points.map(p=>p.slice()),edges,faces,matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],hidden:{v:[],e:[],f:[]},
  elementIndexOverlay:{block:null,vertices:points.map(p=>p.slice()),edges:edges.map(e=>e.slice()),faces:[[faces[0].slice(),[0,0,0]]]}}
}
function context(mesh,mode='v',ids=[0,1],history=[0,1]){
 return {epoch:1,revision:2,object:'Original',mode,display:'edit',workspace:'layout',localTarget:null,previewing:false,inCamera:false,
  mesh,activeObject:'Original',objectIds:['Original'],ids,history}
}
const origin=(c,vertices)=>({kind:'EDIT_G',mesh:c.mesh,mode:c.mode,ids:c.ids.slice(),vertices})
const data=(c,delta)=>({mode:c.mode,ids:c.ids.slice(),delta})
function resultFor(c,d,affected){
 const points=c.mesh.elementIndexOverlay.vertices.map((v,i)=>affected.includes(i)?v.map((n,k)=>f(n+f(d.delta[k]))):v)
 return {revision:c.revision+1,mesh:meshOf(points),selected:c.ids.slice()}
}
test('ordinary point G preserves known direct order only after exact native coordinate and same topology verified',()=>{
 const before=context(meshOf()),d=data(before,[0,0,.25]),receipt=captureGMoveHistory(before,origin(before,[0,1]),d)
 assert.ok(receipt)
 const result=resultFor(before,d,[0,1]),history=verifiedGMoveHistory(receipt,before,result,d)
 assert.deepEqual(history,[0,1]);assert.ok(canApplyGMoveHistory(receipt,{...before,mesh:result.mesh,revision:3,history:[]},result,history))
 const partial=context(meshOf(),'v',[0,1],[1]);const d2=data(partial,[.25,0,0]),s=captureGMoveHistory(partial,origin(partial,[0,1]),d2)
 assert.deepEqual(verifiedGMoveHistory(s,partial,resultFor(partial,d2,[0,1]),d2),[1])
})
test('edge domain keeps ordered direct active choice only for the original selected endpoint union',()=>{
 const before=context(meshOf(),'e',[1,0],[1,0]),d=data(before,[.25,0,0])
 const receipt=captureGMoveHistory(before,origin(before,[0,1,3]),d)
 assert.ok(receipt);const result=resultFor(before,d,[0,1,3])
 assert.deepEqual(verifiedGMoveHistory(receipt,before,result,d),[1,0])
 assert.equal(captureGMoveHistory(before,origin(before,[0,1]),d),null)
 assert.equal(verifiedGMoveHistory(receipt,before,resultFor(before,d,[0,1,2,3]),d),null)
})
test('no origin/other mode, unknown/invalid direct history, nonordinary or wrong visible selected source cannot capture',()=>{
 const before=context(meshOf()),d=data(before,[.25,0,0])
 assert.equal(captureGMoveHistory(before,null,d),null) // ordinary move gizmo or other call
 assert.equal(captureGMoveHistory(before,{...origin(before,[0,1]),kind:'OTHER'},d),null)
 assert.equal(captureGMoveHistory({...before,history:[]},origin(before,[0,1]),d),null)
 assert.equal(captureGMoveHistory({...before,history:[1,1]},origin(before,[0,1]),d),null)
 assert.equal(captureGMoveHistory({...before,history:[2]},origin(before,[0,1]),d),null)
 assert.equal(captureGMoveHistory({...before,mode:'f'},origin(before,[0,1]),d),null)
 const mod=context({...meshOf(),modifiers:['MIRROR'],modifierInfo:[{}]});assert.equal(captureGMoveHistory(mod,origin(mod,[0,1]),data(mod,[.25,0,0])),null)
 const wrong=context(meshOf());wrong.mesh.vertices[2][0]=1.25;assert.equal(captureGMoveHistory(wrong,origin(wrong,[0,1]),data(wrong,[.25,0,0])),null)
 assert.equal(captureGMoveHistory({...before,objectIds:['Original','Other']},origin(before,[0,1]),d),null)
})
test('stale document/revision/object/domain/selection/history, changed topology or unverified coordinates clear on existing fallback path',()=>{
 const before=context(meshOf()),d=data(before,[.25,0,0]),receipt=captureGMoveHistory(before,origin(before,[0,1]),d),good=resultFor(before,d,[0,1])
 for(const change of [{epoch:2},{revision:3},{workspace:'modeling'},{object:'Other'},{mode:'e'},{display:'object'},{ids:[1,0]},{history:[1]},{mesh:meshOf()}])
  assert.equal(verifiedGMoveHistory(receipt,{...before,...change},good,d),null)
 assert.equal(verifiedGMoveHistory(receipt,before,{...good,revision:4},d),null)
 assert.equal(verifiedGMoveHistory(receipt,before,{...good,selected:[1,0]},d),null)
 const reordered=structuredClone(good);reordered.mesh.edges[0]=[3,0];reordered.mesh.elementIndexOverlay.edges[0]=[3,0]
 assert.equal(verifiedGMoveHistory(receipt,before,reordered,d),null)
 const shiftedOther=resultFor(before,d,[0,1,2]);assert.equal(verifiedGMoveHistory(receipt,before,shiftedOther,d),null)
 const hidden=structuredClone(good);hidden.mesh.hidden.v=[2];assert.equal(verifiedGMoveHistory(receipt,before,hidden,d),null)
 const wrongMatrix=structuredClone(good);wrongMatrix.mesh.matrix[3]=1;assert.equal(verifiedGMoveHistory(receipt,before,wrongMatrix,d),null)
 assert.equal(verifiedGMoveHistory(receipt,before,good,{...d,delta:[.5,0,0]}),null)
 assert.equal(canApplyGMoveHistory(receipt,{...before,mesh:good.mesh,revision:3,history:[1]},good,[0,1]),false)
 assert.equal(canApplyGMoveHistory(receipt,{...before,mesh:good.mesh,revision:3,history:[],ids:[1]},good,[0,1]),false)
})

test('ordinary face G restores only witnessed existing face history after same original polygon and moved vertex union',()=>{
 const before=context(meshOf(),'f',[0],[0]),d=data(before,[0,0,.25])
 const receipt=captureGMoveHistory(before,origin(before,[0,1,2,3]),d)
 assert.ok(receipt);const result=resultFor(before,d,[0,1,2,3])
 assert.deepEqual(verifiedGMoveHistory(receipt,before,result,d),[0])
 assert.ok(canApplyGMoveHistory(receipt,{...before,mesh:result.mesh,revision:3,history:[]},result,[0]))
 assert.equal(captureGMoveHistory(before,origin(before,[0,1]),d),null)
 const changed=structuredClone(result);changed.mesh.faces[0]=[0,3,2,1];changed.mesh.elementIndexOverlay.faces[0][0]=[0,3,2,1]
 assert.equal(verifiedGMoveHistory(receipt,before,changed,d),null)
})
