import {test} from 'node:test'
import assert from 'node:assert/strict'
import {certifiedGMarkerPositions,certifiedGFaceDotPositions} from '../../../src/native-g-draft-markers.js'
const vertices=[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],edges=[[0,1],[1,2],[2,3],[3,0]]
const mesh={editable:true,meshWriteBlock:null,modifiers:[],modifierInfo:[],vertices,edges,hidden:{v:[],e:[],f:[]},
 elementIndexOverlay:{block:null,vertices,edges,faces:[]}}
const markerV={mode:'v',elementIds:[0,1],vertexIds:[0,1]}
const markerE={mode:'e',elementIds:[0,3],vertexIds:[0,1,3,0]}
const delta=[.25,0,0]
const pointsV=[[.25,0,0],[1.25,0,0],[1,1,0],[0,1,0]]
const pointsE=[[.25,0,0],[1.25,0,0],[1,1,0],[.25,1,0]]
const run=(mode,sel,ids,marker,marked,points,m=mesh,d=delta)=>certifiedGMarkerPositions(m,mode,sel,new Set(ids),marker,marked,d,i=>points[i])
test('native-colored point marker keeps current real point identities and positions on ordinary G',()=>{
 const meta=structuredClone(markerV),before=structuredClone(mesh)
 assert.deepEqual(run('v',[0,1],[0,1],meta,null,pointsV),[pointsV[0],pointsV[1]])
 assert.deepEqual(meta,markerV);assert.deepEqual(mesh,before)
 assert.deepEqual(run('v',[0,1],[0,1],meta,null,vertices,mesh,[0,0,0]),[vertices[0],vertices[1]])
 assert.equal(run('v',[0,1],[0,1],meta,null,vertices),null)
})
test('selected edge inner marker keeps exact repeated endpoint mapping; native marked edge has only its existing overlay',()=>{
 assert.deepEqual(run('e',[0,3],[0,1,3],markerE,null,pointsE),[pointsE[0],pointsE[1],pointsE[3],pointsE[0]])
 const subset={mode:'e',elementIds:[0],vertexIds:[0,1]}
 assert.deepEqual(run('e',[0,3],[0,1,3],subset,new Set([3]),pointsE),[pointsE[0],pointsE[1]])
 assert.deepEqual(run('e',[0,3],[0,1,3],{mode:'e',elementIds:[],vertexIds:[]},new Set([0,3]),pointsE),[])
 assert.equal(run('e',[0,3],[0,1,3],markerE,new Set([3]),pointsE),null)
 const stale=structuredClone(pointsE);stale[3]=vertices[3]
 assert.equal(run('e',[0,3],[0,1,3],subset,new Set([3]),stale),null)
})
test('stale marker identity, changed scope, hidden/unsupported geometry, unverified domains and invalid positions do not fake G marker',()=>{
 assert.equal(run('v',[0,1],[0,1],{...markerV,vertexIds:[1,0]},null,pointsV),null)
 assert.equal(run('v',[0,1],[0,1,2],markerV,null,pointsV),null)
 assert.equal(run('v',[0,0],[0],markerV,null,pointsV),null)
 assert.equal(run('v',[0,1],[0,1],markerV,null,pointsV,{...mesh,hidden:{v:[0],e:[],f:[]}}),null)
 assert.equal(run('v',[0,1],[0,1],markerV,null,pointsV,{...mesh,modifiers:['MIRROR'],modifierInfo:[{}]}),null)
 assert.equal(run('v',[0,1],[0,1],markerV,null,pointsV,{...mesh,meshWriteBlock:'blocked'}),null)
 assert.equal(run('f',[0],[0,1,2],markerV,null,pointsV),null)
 assert.equal(run('v',[0,1],[0,1],markerV,null,pointsV,mesh,[Infinity,0,0]),null)
 assert.equal(run('e',[0,3],[0,1,3],markerE,null,pointsE,{...mesh,hidden:{v:[],e:[3],f:[]}}),null)
})

const faceVertices=[[-1.5,0,-.5],[-.5,0,-.5],[.5,0,-.5],[1.5,0,-.5],[-1.5,0,.5],[-.5,0,.5],[.5,0,.5],[1.5,0,.5]]
const faceEdges=[[0,4],[0,1],[1,5],[4,5],[1,2],[2,6],[5,6],[2,3],[3,7],[6,7]]
const faces=[[0,1,5,4],[1,2,6,5],[2,3,7,6]],faceTri=[[0,1,5,0],[0,5,4,0],[1,2,6,1],[1,6,5,1],[2,3,7,2],[2,7,6,2]]
const faceMesh={...mesh,vertices:faceVertices,edges:faceEdges,faces,tri:faceTri,elementIndexOverlay:{block:null,
 vertices:faceVertices,edges:faceEdges,faces:faces.map((ids,i)=>[ids,[i-1,0,0]])}}
const faceMove=[0,1,2,4,5,6],faceDelta=[0,0,.25],faceDrawn=faceVertices.map((p,i)=>faceMove.includes(i)?[p[0],p[1],p[2]+.25]:p)
const faceMarker={mode:'f',elementIds:[0,0,1,1],vertexIds:faceTri.slice(0,4).flatMap(t=>t.slice(0,3))}
test('face ordinary G preserves real triangle identities and selected fill, exact native moved union',()=>{
 assert.deepEqual(run('f',[0,1],faceMove,faceMarker,null,faceDrawn,faceMesh,faceDelta),faceMarker.vertexIds.map(i=>faceDrawn[i]))
 assert.equal(run('f',[0,1],faceMove,{...faceMarker,vertexIds:faceMarker.vertexIds.slice().reverse()},null,faceDrawn,faceMesh,faceDelta),null)
 assert.equal(run('f',[0,1],faceMove.slice(1),faceMarker,null,faceDrawn,faceMesh,faceDelta),null)
 const wrong=structuredClone(faceMesh);wrong.tri[0][0]=3
 assert.equal(run('f',[0,1],faceMove,faceMarker,null,faceDrawn,wrong,faceDelta),null)
 const stale=structuredClone(faceDrawn);stale[4]=faceVertices[4]
 assert.equal(run('f',[0,1],faceMove,faceMarker,null,stale,faceMesh,faceDelta),null)
})
test('Xray face dots include selected and changed neighbouring face, exact source median and drawn point, hidden filtered',()=>{
 const dot=(m=faceMesh,drawn=faceDrawn)=>certifiedGFaceDotPositions(m,[0,1],new Set(faceMove),faceDelta,i=>drawn[i])
 assert.deepEqual(dot(),[[-1,0,.25],[0,0,.25],[1,0,.125]])
 const wrong=structuredClone(faceMesh);wrong.elementIndexOverlay.faces[2][1]=[1,0,.4];assert.equal(dot(wrong),null)
 const stale=structuredClone(faceDrawn);stale[3][0]=2;assert.equal(dot(faceMesh,stale),null)
 const hidden=structuredClone(faceMesh);hidden.hidden.f=[2];hidden.elementIndexOverlay.faces[2]=null;
 assert.deepEqual(dot(hidden),[[-1,0,.25],[0,0,.25],null])
 const malformed=structuredClone(faceMesh);malformed.elementIndexOverlay.faces[0]=[null,[0,0,0]];assert.equal(dot(malformed),null)
})
