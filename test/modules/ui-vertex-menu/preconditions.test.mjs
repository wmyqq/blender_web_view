import test from 'node:test'
import assert from 'node:assert/strict'
import {vertexMenuAllowed} from '../../../src/modules/ui-vertex-menu/vertex-menu.mjs'
const mesh={vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[2,0,0],[2,1,0],[5,0,0],[6,0,0],[7,1,0],[5,1,0]],
 edges:[[0,1],[1,2],[2,3],[3,0],[1,4],[4,5],[5,2],[6,7],[7,8],[8,9],[9,6]],faces:[[0,1,2,3],[1,4,5,2],[6,7,8,9]],hidden:{v:[],e:[],f:[]}}
const enabled={bevel:false,connect:true,slide:true,smooth:true}
const rows=(ids,m=mesh)=>vertexMenuAllowed({mode:'v',ids,mesh:m},enabled)
test('bounded native simple edge creation vs distinct path, existing edges and disconnected visible surface preconditions',()=>{
 assert.deepEqual(rows([0,2]),['NEW_EDGE_FACE','CONNECT_PATH','SMOOTH']) // diagonal across one face
 assert.deepEqual(rows([0,5]),['NEW_EDGE_FACE','CONNECT_PATH','SMOOTH']) // two visible adjacent faces
 assert.deepEqual(rows([0,8]),['NEW_EDGE_FACE','SMOOTH']) // disconnected faces, not a connect path
 assert.deepEqual(rows([0,1]),['SMOOTH'])
 assert.deepEqual(rows([0,1,2]),['SMOOTH']) // don't mimic native multi-point contextual fill
 const loose={vertices:[[0,0,0],[2,0,0]],edges:[],faces:[],hidden:{v:[],e:[],f:[]}}
 assert.deepEqual(rows([0,1],loose),['NEW_EDGE_FACE'])
 assert.deepEqual(rows([0,1],{...loose,vertices:[[0,0,0],[0,0,0]]}),[])
 assert.deepEqual(rows([0,8],{...mesh,hidden:{v:[8],e:[],f:[]}}),[])
})
test('slide/smooth known hidden neighborhoods, invalid face sides, clipped Mirror, malformed scope and path barriers fail closed',()=>{
 assert.deepEqual(rows([0]),['SLIDE','SMOOTH'])
 assert.deepEqual(rows([0],{...mesh,hidden:{v:[1],e:[],f:[]}}),[])
 assert.deepEqual(rows([0],{...mesh,hidden:{v:[],e:[0],f:[]}}),[])
 assert.deepEqual(rows([0],{...mesh,hidden:{v:[],e:[],f:[0]}}),['SMOOTH']) // smooth worker uses edge neighbors, not adjacent face flags
 assert.deepEqual(rows([0],{...mesh,modifierInfo:[{kind:'MIRROR',mirror:{clipping:true}}]}),['SLIDE'])
 assert.deepEqual(rows([0,5],{...mesh,hidden:{v:[],e:[1],f:[]}}),['NEW_EDGE_FACE','SMOOTH']) // hidden bridge blocks path; source endpoints are not incident to it
 assert.deepEqual(vertexMenuAllowed({mode:'f',ids:[0],mesh},enabled),[])
 assert.deepEqual(rows([0,0]),[]);assert.deepEqual(rows([0,99]),[])
 assert.deepEqual(rows([0],{...mesh,edges:[null]}),[])
})
