import test from 'node:test'
import assert from 'node:assert/strict'
import {vertexMenuAllowed,connectVertexPairsPreflight} from '../../../src/modules/ui-vertex-menu/vertex-menu.mjs'
const mesh={vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[2,0,0],[2,1,0],[5,0,0],[6,0,0],[7,1,0],[5,1,0]],
 edges:[[0,1],[1,2],[2,3],[3,0],[1,4],[4,5],[5,2],[6,7],[7,8],[8,9],[9,6]],faces:[[0,1,2,3],[1,4,5,2],[6,7,8,9]],edgeFaceCounts:[1,2,1,1,1,1,1,1,1,1,1],hidden:{v:[],e:[],f:[]}}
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

test('Slide never offers a dialog with all original-cage rails nonmanifold; one viable wire is enough',()=>{
 // Six distinct triangles through vertex 0, each of its four radial
 // edges incident to exactly three faces. Counts are native diagnostics.
 const radial={vertices:[[0,0,0],[1,0,0],[0,1,0],[0,0,1],[-1,-1,-1]],
  edges:[[0,1],[0,2],[0,3],[0,4],[1,2],[1,3],[1,4],[2,3],[2,4],[3,4]],
  faces:[[0,1,2],[0,1,3],[0,1,4],[0,2,3],[0,2,4],[0,3,4]],
  edgeFaceCounts:[3,3,3,3,1,1,1,1,1,1],hidden:{v:[],e:[],f:[]}}
 assert.deepEqual(rows([0],radial),['SMOOTH'])
 const wire={...radial,vertices:[...radial.vertices,[2,2,2]],edges:[...radial.edges,[0,5]],edgeFaceCounts:[...radial.edgeFaceCounts,0]}
 assert.deepEqual(rows([0],wire),['SLIDE','SMOOTH'])
 assert.deepEqual(rows([0],{...wire,vertices:[...radial.vertices,[0,0,0]]}),['SMOOTH'])
 assert.deepEqual(rows([0],{...wire,hidden:{v:[],e:[10],f:[]}}),[])
 assert.deepEqual(rows([0],{...wire,edgeFaceCounts:undefined}),['SMOOTH'])
 assert.deepEqual(rows([0],{...wire,edgeFaceCounts:[...radial.edgeFaceCounts,null]}),['SMOOTH'])
})
test('Smooth mirrors native clipping-plane activation, inactive and axes-none do not block; unknown remains conservative',()=>{
 const active={kind:'MIRROR',showViewport:true,mirror:{clipping:true,axes:[true,false,false]}}
 const withModifier=m=>rows([0],{...mesh,modifierInfo:[m]})
 assert.deepEqual(withModifier(active),['SLIDE'])
 assert.deepEqual(withModifier({...active,showViewport:false}),['SLIDE','SMOOTH'])
 assert.deepEqual(withModifier({...active,mirror:{clipping:true,axes:[false,false,false]}}),['SLIDE','SMOOTH'])
 assert.deepEqual(withModifier({...active,mirror:{clipping:true,axes:[false,false,0]}}),['SLIDE'])
 assert.deepEqual(withModifier({...active,mirror:{clipping:false,axes:[true,false,false]}}),['SLIDE','SMOOTH'])
})

test('MESH83 Connect Vertex Pairs preflight only exposes independent visible opposite quad corners',()=>{
 const mesh={vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[3,0,0],[4,0,0],[4,1,0],[3,1,0]],
  edges:[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4]],faces:[[0,1,2,3],[4,5,6,7]],hidden:{v:[],e:[],f:[]}}
 assert.equal(connectVertexPairsPreflight(mesh,[0,2,4,6]),true)
 assert.equal(connectVertexPairsPreflight(mesh,[0,1,4,6]),false)
 assert.equal(connectVertexPairsPreflight(mesh,[0,2,4,6,0]),false)
 assert.equal(connectVertexPairsPreflight(mesh,[0,2,4,6],),true)
 assert.equal(connectVertexPairsPreflight({...mesh,hidden:{v:[2],e:[],f:[]}},[0,2,4,6]),false)
 assert.equal(connectVertexPairsPreflight({...mesh,faces:[[0,1,2,3],[4,5,6]]},[0,2,4,6]),false)
 assert.equal(connectVertexPairsPreflight({...mesh,edges:mesh.edges.slice(0,7)},[0,2,4,6]),false)
})
