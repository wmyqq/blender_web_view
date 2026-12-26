import {test} from 'node:test'
import assert from 'node:assert/strict'
import {certifiedGMarkerPositions} from '../../../src/native-g-draft-markers.js'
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
test('stale marker identity, changed scope, hidden/unsupported geometry, other domains and invalid positions do not fake G marker',()=>{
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
