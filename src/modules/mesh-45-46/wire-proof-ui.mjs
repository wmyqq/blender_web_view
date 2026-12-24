// Native receipt verification only. Never create or mutate a browser mesh.
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const order=a=>[...a].sort((a,b)=>a-b)
const ids=(a,n,length=null)=>Array.isArray(a)&&(length===null||a.length===length)&&new Set(a).size===a.length&&a.every(i=>Number.isSafeInteger(i)&&i>=0&&i<n)
const edgeKey=e=>order(e).join(':')
const point=p=>Array.isArray(p)&&p.length===3&&p.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=10000)
const samePoint=(raw,snapshot)=>point(raw)&&point(snapshot)&&raw.every((x,i)=>Math.abs(x-snapshot[i])<=5.1e-8)
const token=p=>typeof p==='string'&&/^[0-9a-f]{64}$/.test(p)
const seq=n=>Number.isSafeInteger(n)&&n>0
const config={
 subdivide:{mode:'e',block:'subdivideWireBlock',candidates:'subdivideWireCandidates',kind:'SUBDIVIDE_WIRE',op:'subdivide_wire',receipt:'subdivideWire',body:'subdivide'},
 extrude:{mode:'v',block:'extrudeVertexBlock',candidates:'extrudeVertexCandidates',kind:'EXTRUDE_VERTEX',op:'extrude_vertex_wire',receipt:'extrudeVertex',body:'extrudeVertex'}
}
export function captureWireScope(kind,live){
 const k=config[kind],{enabled,mesh,object,revision,epoch,generation,workspace,mode,ids:selection}=live??{}
 if(!k||enabled!==true||mode!==k.mode||mesh?.name!==object||mesh[k.block]!==null||
  !Number.isSafeInteger(revision)||revision<0||!Number.isSafeInteger(epoch)||epoch<0||!Number.isSafeInteger(generation)||generation<0||
  !Array.isArray(mesh.vertices)||mesh.vertices.length<1||mesh.vertices.length>64||!mesh.vertices.every(point)||
  !Array.isArray(mesh.edges)||mesh.edges.length>=mesh.vertices.length||mesh.edges.some(e=>!ids(e,mesh.vertices.length,2))||
  new Set(mesh.edges.map(edgeKey)).size!==mesh.edges.length||!eq(mesh.faces,[])||!eq(mesh.count,[mesh.vertices.length,mesh.edges.length,0])||
  ['v','e','f'].some(d=>mesh.hidden?.[d]?.length))return null
 const nv=mesh.vertices.length,ne=mesh.edges.length,n=mode==='v'?nv:ne
 if(!ids(mesh[k.candidates],n)||!ids(selection,n)||!selection.length||!selection.every(i=>mesh[k.candidates].includes(i)))return null
 if(kind==='subdivide'&&(selection.length>16||selection.some(i=>mesh.edges[i].some(v=>mesh.edges.filter(e=>e.includes(v)).length!==1))))return null
 if(kind==='extrude'&&(selection.length!==1||mesh.edges.filter(e=>e.includes(selection[0])).length>1))return null
 const eps=Math.max(1e-7,Math.max(...mesh.vertices.flat().map(Math.abs))*3e-7,
  Math.max(...mesh.vertices.map(p=>Math.hypot(...p.map((x,i)=>x-mesh.vertices[0][i]))))*2e-6)
 return {kind,mesh,object,revision,epoch,generation,workspace,mode,ids:[...selection],eps}
}
export function sameWireBase(a,b){return !!a&&!!b&&['kind','mesh','object','revision','epoch','generation','workspace','mode'].every(k=>a[k]===b[k])&&eq(a.ids,b.ids)}
export function wireParams(kind,live,scope){
 if(kind==='subdivide')return {cuts:1,smoothness:0}
 const axis=live?.axis,value=live?.distance
 if(!['X','Y','Z'].includes(axis)||!(typeof value==='number'||typeof value==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim())))return null
 const distance=Number(value)
 return Number.isFinite(distance)&&Math.abs(distance)>=Math.max(1e-5,scope.eps*64)&&Math.abs(distance)<=1000?{axis,distance}:null
}
export function wireEligibility(kind,live){
 const scope=captureWireScope(kind,live),params=scope&&wireParams(kind,live,scope)
 return params?{...scope,params}:null
}
export function sameWireScope(a,b){return sameWireBase(a,b)&&eq(a.params,b.params)}
export function wirePreviewCommand(scope,live,sequence){
 if(!scope||!seq(sequence)||!sameWireScope(scope,wireEligibility(scope.kind,live)))return null
 return {object:scope.object,revision:scope.revision,sequence,[config[scope.kind].body]:{mode:scope.mode,ids:order(scope.ids),...scope.params}}
}
const closeEnough=(a,b,eps)=>point(a)&&point(b)&&Math.hypot(...a.map((v,i)=>v-b[i]))<=eps
function resultCore(r,s){
 if(!r||!s||r.kind!==config[s.kind].kind||!eq(r.sourceIds,order(s.ids))||!Object.entries(s.params).every(([k,v])=>r[k]===v))return false
 const old=s.mesh,delta=s.kind==='extrude'?1:s.ids.length,nv=old.vertices.length+delta,ne=old.edges.length+delta
 if(!eq(r.before,old.count)||!eq(r.after,[nv,ne,0])||
  !Array.isArray(r.vertices)||r.vertices.length!==nv||!r.vertices.every(point)||new Set(r.vertices.map(p=>JSON.stringify(p))).size!==nv||
  !Array.isArray(r.edges)||r.edges.length!==ne||r.edges.some(e=>!ids(e,nv,2))||new Set(r.edges.map(edgeKey)).size!==ne||
  !Array.isArray(r.outerMap)||r.outerMap.length!==old.vertices.length||r.outerMap.some((row,i)=>!Array.isArray(row)||row.length!==2||row[0]!==i)||
  !ids(r.outerMap.map(row=>row[1]),nv,old.vertices.length)||!r.outerMap.every(([i,j])=>samePoint(r.vertices[j],old.vertices[i]))||
  !r.selectedDomains||!ids(r.selectedDomains.v,nv)||!ids(r.selectedDomains.e,ne)||!eq(r.selectedDomains.f,[]))return false
 const preserved=r.outerMap.map(x=>x[1]),remaining=new Set(Array.from({length:nv},(_,i)=>i).filter(i=>!preserved.includes(i)))
 let expected,selected
 if(s.kind==='extrude'){
  const newVertex=r.newVertex,source=s.ids[0]
  if(!remaining.has(newVertex)||remaining.size!==1||!ids(r.newEdge,nv,2)||edgeKey(r.newEdge)!==edgeKey([preserved[source],newVertex])||
    !eq(r.newCo,r.vertices[newVertex]))return false
  const target=old.vertices[source].map((x,i)=>x+(i==='XYZ'.indexOf(s.params.axis)?s.params.distance:0))
  if(!closeEnough(r.newCo,target,s.eps*2+1e-7)||!eq(r.selectedDomains.v,[newVertex])||!eq(r.selectedDomains.e,[]))return false
  expected=old.edges.map(e=>edgeKey(e.map(i=>preserved[i]))).concat(edgeKey(r.newEdge));selected=r.selectedDomains.v
 }else{
  if(!Array.isArray(r.splits)||r.splits.length!==s.ids.length)return false
  expected=old.edges.flatMap((e,i)=>s.ids.includes(i)?[]:[edgeKey(e.map(v=>preserved[v]))])
  const added=[]
  for(const [j,row]of r.splits.entries()){
   const i=order(s.ids)[j]
   if(!row||row.source!==i||!remaining.has(row.vertex)||!eq(row.co,r.vertices[row.vertex])||
    !Array.isArray(row.edges)||row.edges.length!==2||row.edges.some(e=>!ids(e,nv,2)))return false
   remaining.delete(row.vertex)
   const [a,b]=old.edges[i],mid=old.vertices[a].map((x,k)=>(x+old.vertices[b][k])*.5)
   if(!closeEnough(row.co,mid,s.eps*2+1e-7)||!eq(row.edges.map(edgeKey).sort(),
     [edgeKey([preserved[a],row.vertex]),edgeKey([preserved[b],row.vertex])].sort()))return false
   added.push(...row.edges)
  }
  if(remaining.size)return false
  const addedKeys=added.map(edgeKey),wantV=order(new Set(added.flat())),wantE=r.edges.flatMap((e,i)=>addedKeys.includes(edgeKey(e))?[i]:[])
  if(!eq(order(r.selectedDomains.v),wantV)||!eq(order(r.selectedDomains.e),wantE))return false
  expected.push(...addedKeys);selected=r.selectedDomains.e
 }
 return eq(r.selected,selected)&&eq(expected.sort(),r.edges.map(edgeKey).sort())
}
export function validWirePreview(r,s,sequence){
 return !!r&&!!s&&r.object===s.object&&r.revision===s.revision&&seq(sequence)&&r.sequence===sequence&&token(r.proof)&&resultCore(r,s)
}
export function wireCommand(s,live,p,sequence,confirmed){
 return confirmed===true&&!!s&&sameWireScope(s,wireEligibility(s.kind,live))&&validWirePreview(p,s,sequence)?
  {op:config[s.kind].op,object:s.object,data:{mode:s.mode,ids:order(s.ids),...s.params,confirm:true,sequence,proof:p.proof}}:null
}
export function wireCancel(s,p,sequence){
 return validWirePreview(p,s,sequence)?{object:s.object,revision:s.revision,sequence,proof:p.proof}:null
}
export function validWireReceipt(reply,s,p,sequence){
 const r=reply?.[config[s?.kind]?.receipt],m=reply?.mesh
 if(!validWirePreview(p,s,sequence)||!resultCore(r,s)||reply.revision!==s.revision+1||m?.name!==s.object||
  !eq(m.count,r.after)||!eq(reply.selected,r.selected)||!Array.isArray(m.vertices)||m.vertices.length!==r.vertices.length||
  !m.vertices.every((x,i)=>samePoint(r.vertices[i],x))||!Array.isArray(m.edges)||m.edges.length!==r.edges.length||
  m.edges.some((e,i)=>!ids(e,m.vertices.length,2)||edgeKey(e)!==edgeKey(r.edges[i]))||!eq(m.faces,[])||['v','e','f'].some(k=>m.hidden?.[k]?.length))return false
 const fields=['kind','sourceIds','before','after','vertices','edges','outerMap','selected','selectedDomains',
  ...(s.kind==='extrude'?['axis','distance','newVertex','newCo','newEdge']:['cuts','smoothness','splits'])]
 return fields.every(k=>eq(r[k],p[k]))
}
export function wireOverlay(p){
 const edges=p.kind==='SUBDIVIDE_WIRE'?p.splits.flatMap(row=>row.edges):[p.newEdge]
 const points=p.kind==='SUBDIVIDE_WIRE'?p.splits.map(row=>row.co):[p.newCo]
 return {object:p.object,moves:points.map(q=>[q,q]),resultEdges:edges.map(e=>e.map(i=>p.vertices[i]))}
}
