import test from 'node:test'
import assert from 'node:assert/strict'
import {splitNonplanarEligibility,splitNonplanarCommand,validSplitNonplanarReceipt} from '../../../src/modules/mesh-37/split-nonplanar-ui.mjs'

function mesh(name,v,e,f){return {name,vertices:v,edges:e,faces:f,count:[v.length,e.length,f.length],hidden:{v:[],e:[],f:[]},modifierInfo:[],splitNonplanarBlock:null}}
function edges(faces){const m=new Map();for(const f of faces)for(const [i,a]of f.entries()){const b=f[(i+1)%f.length],k=[a,b].sort((a,b)=>a-b).join(',');m.set(k,[a,b])}return [...m.values()]}
function validate(old,newFaces,selected,products,split){
 const e=edges(newFaces),baseEdges=new Map(old.edges.map((x,i)=>[x.slice().sort((a,b)=>a-b).join(','),i]));
 const es=e.map(x=>baseEdges.get(x.slice().sort((a,b)=>a-b).join(','))??null)
 const sourceFaces=selected.slice().sort((a,b)=>a-b)
 const scopeState={enabled:true,mode:'f',mesh:old,object:old.name,ids:selected,revision:0,epoch:1,workspace:'layout'}
 const scope=splitNonplanarEligibility(scopeState).scope
 assert.ok(scope)
 const command=splitNonplanarCommand(scope,scopeState,{angle:'5'})
 assert.equal(command.data.angle,5)
 const faces=sourceFaces.flatMap(i=>products[i]).sort((a,b)=>a-b)
 const r={revision:1,mesh:mesh(old.name,old.vertices,e,newFaces),selected:faces,splitNonplanar:{sourceFaces,angle:5,splitSourceFaces:split,
  faces,edges:es.flatMap((i,j)=>i===null?[j]:[]),vertexSources:[...old.vertices.keys()],edgeSources:es,sourceProducts:products}}
 assert.ok(validSplitNonplanarReceipt(r,scope,command.data))
 return {scope,command,r}
}
test('actual native-probe topology: adjacent selected+unselected face, concave pentagon, multiple products per source',()=>{
 const vs=[[0,0,0],[1,0,0],[2,0,.5],[0,1,0],[1,1,.7],[2,1,0]],fs=[[0,1,4,3],[1,2,5,4]]
 const old=mesh('Adjacent',vs,edges(fs),fs)
 const a=validate(old,[[0,1,4],[1,2,5,4],[3,0,4]],[0],[[0,2],[1]],[0])
 validate(old,[[0,1,4],[1,2,5],[4,1,5],[3,0,4]],[0,1],[[0,3],[1,2]],[0,1])
 const conc=[[0,0,0],[3,0,.2],[3,3,-.2],[1.5,1.2,.65],[0,3,0]],f=[[0,1,2,3,4]]
 validate(mesh('Concave',conc,edges(f),f),[[1,2,3],[0,1,3],[4,0,3]],[0],[[0,1,2]],[0])
 for(const tamper of [
  r=>r.splitNonplanar.sourceProducts=[[0,1],[2]],r=>r.splitNonplanar.vertexSources.reverse(),
  r=>r.splitNonplanar.edgeSources[0]=null,r=>r.mesh.faces[1].reverse(),
  r=>r.splitNonplanar.sourceProducts=[[0,2],[0]],r=>r.splitNonplanar.edges=[],
 ]){
  const r=structuredClone(a.r);tamper(r)
  assert.equal(validSplitNonplanarReceipt(r,a.scope,a.command.data),false)
 }
})
