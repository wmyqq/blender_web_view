const fail=reason=>({scope:null,reason})
const id=n=>Number.isSafeInteger(n)&&n>=0
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((n,i)=>n===b[i])
const xyz=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const key=p=>JSON.stringify(p)
const pair=(a,b)=>a<b?a+':'+b:b+':'+a
const sortedIds=(a,n,max)=>Array.isArray(a)&&a.length===n&&a.every((v,i)=>id(v)&&v<max&&(i===0||v>a[i-1]))
const capCounts=s=>s===1?[3,3,1]:s===2?[7,9,3]:null

export function vertexBevelEligibility(s){
 if(!s||s.enabled!==true||s.mode!=='v'||!id(s.epoch)||!id(s.revision)||typeof s.object!=='string'||!s.object||
    typeof s.workspace!=='string'||!s.workspace)return fail('请在单个可写原始网格的顶点选择编辑模式操作。')
 const m=s.mesh
 if(m?.vertexBevelBlock!==null)return fail(typeof m?.vertexBevelBlock==='string'?m.vertexBevelBlock:'尚未确认后端支持顶点倒角。')
 const vs=m.vertices,es=m.edges,fs=m.faces,ids=s.ids
 if(m.name!==s.object||!Array.isArray(vs)||!Array.isArray(es)||!Array.isArray(fs)||!same(m.count,[vs.length,es.length,fs.length])||
    !Array.isArray(ids)||ids.length!==1||!id(ids[0])||ids[0]>=vs.length||!vs.every(xyz)||new Set(vs.map(key)).size!==vs.length)
  return fail('只支持选择一个可核对的原始顶点。')
 if(vs.length<4||vs.length>128||es.length<6||es.length>256||fs.length<4||fs.length>128||
    fs.some(f=>!Array.isArray(f)||f.length<3||new Set(f).size!==f.length||!f.every(i=>id(i)&&i<vs.length))||
    fs.reduce((n,f)=>n+f.length,0)>1024)return fail('原始闭合网格超出本次倒角支持范围。')
 if(['v','e','f'].some(k=>!Array.isArray(m.hidden?.[k])||m.hidden[k].length)||m.modifierInfo?.length)
  return fail('仅支持无隐藏域、无修改器的原始网格。')
 const vertex=ids[0],p=vs[vertex],rail=[]
 for(const [edge,e] of es.entries()){
  if(!Array.isArray(e)||e.length!==2||e[0]===e[1]||!e.every(i=>id(i)&&i<vs.length))return fail('无法核对原始边索引。')
  if(e.includes(vertex)){const to=e.find(i=>i!==vertex);rail.push({edge,to,length:Math.hypot(...vs[to].map((n,i)=>n-p[i]))})}
 }
 if(rail.length!==3||new Set(rail.map(e=>e.to)).size!==3||rail.some(e=>!(e.length>0)||!Number.isFinite(e.length)))
  return fail('只支持三条不同原始邻边交汇的凸角。')
 const adjacent=fs.filter(f=>Array.isArray(f)&&f.includes(vertex))
 if(adjacent.length!==3||rail.some(e=>adjacent.filter(f=>f.some((v,i)=>v===vertex&&[f[(i+1)%f.length],f[(i+f.length-1)%f.length]].includes(e.to))).length!==2))
  return fail('只支持三个原始面围成的闭合三价角。')
 const maxOffset=Math.min(...rail.map(e=>e.length))/4
 // Snapshot coordinates are rounded to seven decimals. This is a scale-aware
 // approximate native lower bound; Blender itself enforces exact float32 geometry.
 const span=Math.max(...vs.map(v=>Math.hypot(...v.map((x,i)=>x-vs[0][i]))))
 const maximumCoordinate=Math.max(...vs.flatMap(v=>v.map(Math.abs)))
 const minOffset=16*Math.max(1e-7,span*2e-6,maximumCoordinate*3e-7)
 if(!(maxOffset>minOffset))return fail('局部允许的偏移量太小，不能可靠核对。')
 return {reason:null,scope:Object.freeze({object:s.object,epoch:s.epoch,revision:s.revision,workspace:s.workspace,
   mesh:m,vertex,ids:Object.freeze([vertex]),count:Object.freeze([...m.count]),minOffset,maxOffset})}
}
export function sameVertexBevelScope(a,b){
 return !!a&&!!b&&a.object===b.object&&a.epoch===b.epoch&&a.revision===b.revision&&a.workspace===b.workspace&&
   a.mesh===b.mesh&&a.vertex===b.vertex&&a.minOffset===b.minOffset&&a.maxOffset===b.maxOffset
}
export function vertexBevelDefaults(s){
 const preferred=Math.min(.1,s.maxOffset/2)
 return {offset:String(preferred>s.minOffset?preferred:s.minOffset+(s.maxOffset-s.minOffset)/2),segments:1}
}
export function vertexBevelParameters(scope,draft){
 if(!scope||!draft||typeof draft.offset!=='string'||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(draft.offset))return null
 const offset=Number(draft.offset),segments=draft.segments
 if(!Number.isFinite(offset)||offset<=scope.minOffset||offset>scope.maxOffset||!capCounts(segments))return null
 return {mode:'v',ids:[scope.vertex],offset,segments}
}
export function vertexBevelDelta(segments){
 const c=capCounts(segments)
 return c?[c[0]-1,c[1],c[2]]:null
}
export function vertexBevelCommand(scope,state,draft){
 if(!sameVertexBevelScope(scope,vertexBevelEligibility(state).scope))return null
 const data=vertexBevelParameters(scope,draft)
 if(!data||vertexBevelDelta(data.segments).some((n,i)=>scope.count[i]+n>30000))return null
 return {op:'vertex_bevel',object:scope.object,revision:scope.revision,data}
}
// Original IDs may all be renumbered. Verify survivors by exact rounded
// snapshot coordinates (not by positions in an array or guessed new ID ranges).
// Native is authoritative for mesh/attribute preservation and cap quality.
export function validVertexBevelReceipt(reply,scope,data){
 const m=reply?.mesh,r=reply?.vertexBevel
 if(!m||!r||!scope||!data||reply.revision!==scope.revision+1||m.name!==scope.object||
    r.vertex!==scope.vertex||!same(data.ids,scope.ids)||r.segments!==data.segments||r.offset!==data.offset)return false
 const c=capCounts(data.segments),d=vertexBevelDelta(data.segments),arrays=[m.vertices,m.edges,m.faces],listed=[r.vertices,r.edges,r.faces]
 if(!c||!d)return false
 for(let i=0;i<3;i++)if(!Array.isArray(arrays[i])||arrays[i].length!==scope.count[i]+d[i]||
   m.count?.[i]!==arrays[i].length||!sortedIds(listed[i],c[i],arrays[i].length))return false
 if(!same(reply.selected,r.vertices)||!m.vertices.every(xyz)||['v','e','f'].some(k=>!Array.isArray(m.hidden?.[k])||m.hidden[k].length))return false
 const all=new Set(m.vertices.map(key)),oldCorner=key(scope.mesh.vertices[scope.vertex])
 if(all.size!==m.vertices.length||all.has(oldCorner))return false
 const old=new Set(scope.mesh.vertices.filter((_,i)=>i!==scope.vertex).map(key)),caps=new Set(r.vertices)
 if(m.vertices.some((p,i)=>caps.has(i)===old.has(key(p)))||old.size!==m.vertices.length-caps.size)return false
 const actual=new Map(),capEdges=[]
 for(const [i,e] of m.edges.entries()){
  if(!Array.isArray(e)||e.length!==2||e[0]===e[1]||!e.every(v=>id(v)&&v<m.vertices.length)||actual.has(pair(...e)))return false
  actual.set(pair(...e),i);if(e.every(v=>caps.has(v)))capEdges.push(i)
 }
 if(!same(capEdges,r.edges))return false
 const capFaces=[],usedEdges=new Set(),usedVerts=new Set()
 for(const [i,f] of m.faces.entries()){
  if(!Array.isArray(f)||f.length<3||new Set(f).size!==f.length||!f.every(v=>id(v)&&v<m.vertices.length))return false
  if(!f.every(v=>caps.has(v)))continue
  if(f.length!==(data.segments===1?3:4))return false
  capFaces.push(i)
  for(const [j,v] of f.entries()){
   const e=actual.get(pair(v,f[(j+1)%f.length]));if(e===undefined)return false
   usedEdges.add(e);usedVerts.add(v)
  }
 }
 return same(capFaces,r.faces)&&usedEdges.size===r.edges.length&&r.edges.every(i=>usedEdges.has(i))&&
   usedVerts.size===r.vertices.length&&r.vertices.every(i=>usedVerts.has(i))
}
