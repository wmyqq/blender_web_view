/** Bounded native wire-collapse receipt and scope helper.
 * Browser checks certificates, never performs or predicts a mesh collapse.
 */
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((n,i)=>n===b[i])
// worker display_bits rounds local coordinates to 7 decimal places. Only
// raw native ↔ snapshot comparisons admit that bounded projection error.
// Raw preview ↔ native write certificates remain exact.
const snapshotPoint=(raw,snapshot)=>point(raw)&&point(snapshot)&&raw.every((x,i)=>Math.abs(x-snapshot[i])<=5.1e-8)
const proofToken=p=>typeof p==='string'&&/^[0-9a-f]{64}$/.test(p)
const point=p=>Array.isArray(p)&&p.length===3&&p.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=10000.1)
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const sorted=values=>[...values].sort((a,b)=>a-b)
const indices=(items,n)=>Array.isArray(items)&&new Set(items).size===items.length&&items.every(i=>Number.isSafeInteger(i)&&i>=0&&i<n)
const edgeKey=e=>sorted(e).join(':')
const box=(vertices,ids)=>[0,1,2].map(a=>[Math.min(...ids.map(i=>vertices[i][a])),Math.max(...ids.map(i=>vertices[i][a]))])
const separated=(a,b,eps)=>a.some(([lo,hi],i)=>hi+eps*8<b[i][0]||b[i][1]+eps*8<lo)
const inside=(p,b,eps)=>point(p)&&p.every((x,i)=>x>=b[i][0]-eps&&x<=b[i][1]+eps)
export function collapseEligibility(live){
 const {enabled,mesh,object,revision,epoch,workspace,generation,ids,mode}=live
 if(!enabled||mode!=='v'||!mesh||mesh.name!==object||mesh.collapseWireBlock!==null||
  !Number.isSafeInteger(revision)||revision<0||!Number.isSafeInteger(generation)||generation<0||!Number.isSafeInteger(epoch)||epoch<0||!Array.isArray(mesh.vertices)||mesh.vertices.length<2||mesh.vertices.length>64||
  !indices(ids,mesh.vertices.length)||ids.length<2||!mesh.vertices.every(point)||
  !Array.isArray(mesh.edges)||!mesh.edges.length||mesh.edges.length>=mesh.vertices.length||
  !Array.isArray(mesh.faces)||mesh.faces.length||['v','e','f'].some(k=>mesh.hidden?.[k]?.length))return null
 const pts=mesh.vertices,n=pts.length,adj=Array.from({length:n},()=>[])
 const eps=Math.max(1e-7,Math.max(...pts.flat().map(Math.abs))*3e-7,Math.max(...pts.map(p=>dist(pts[0],p)))*2e-6)
 if(pts.some((p,i)=>pts.slice(i+1).some(q=>dist(p,q)<=eps*32)))return null
 for(const e of mesh.edges){
  if(!indices(e,n)||e.length!==2||adj[e[0]].includes(e[1]))return null
  adj[e[0]].push(e[1]);adj[e[1]].push(e[0])
 }
 if(adj.some(a=>a.length>2))return null
 const remain=new Set(Array.from({length:n},(_,i)=>i)),all=[]
 while(remain.size){
  const seed=Math.min(...remain),stack=[seed],part=new Set([seed])
  while(stack.length)for(const k of adj[stack.pop()])if(!part.has(k)){part.add(k);stack.push(k)}
  const c=sorted(part);if(c.length>1&&(c.filter(i=>adj[i].length===1).length!==2||c.reduce((sum,i)=>sum+adj[i].length,0)!==2*(c.length-1)))return null
  for(const i of c)remain.delete(i)
  all.push(c)
 }
 const chosen=all.filter(c=>c.some(i=>ids.includes(i)))
 if(!chosen.length||chosen.length>16||chosen.some(c=>c.length<2||c.some(i=>!ids.includes(i))))return null
 const boxes=chosen.map(c=>box(pts,c))
 if(chosen.some((c,i)=>all.some(other=>c!==other&&!separated(boxes[i],box(pts,other),eps))))return null
 const protectedIds=Array.from({length:n},(_,i)=>i).filter(i=>!ids.includes(i))
 const protectedEdges=mesh.edges.filter(e=>e.every(i=>protectedIds.includes(i)))
 return {mesh,object,revision,epoch,workspace,generation,ids:[...ids],components:chosen,boxes,eps,protectedIds,protectedEdges,
  before:[n,mesh.edges.length,0],after:[protectedIds.length+chosen.length,protectedEdges.length,0]}
}
export function sameCollapseScope(a,b){
 return !!a&&!!b&&['mesh','object','revision','epoch','workspace','generation'].every(k=>a[k]===b[k])&&same(a.ids,b.ids)
}
export function collapsePreviewCommand(scope,live,sequence){
 return sameCollapseScope(scope,collapseEligibility(live))&&Number.isSafeInteger(sequence)&&sequence>0?
  {object:scope.object,revision:scope.revision,sequence,collapse:{mode:'v',ids:sorted(scope.ids)}}:null
}
function validCore(r,scope){
 if(!scope||r?.kind!=='COLLAPSE'||!same(r.sourceIds,sorted(scope.ids))||!same(r.before,scope.before)||!same(r.after,scope.after)||
  !Array.isArray(r.components)||r.components.length!==scope.components.length||
  !Array.isArray(r.moves)||r.moves.length!==scope.ids.length||!indices(r.selected,scope.after[0]))return false
 const verts=[]
 let count=0
 for(let i=0;i<r.components.length;i++){
  const row=r.components[i]
  if(!row||!same(row.source,scope.components[i])||!inside(row.co,scope.boxes[i],scope.eps)||
   !Number.isSafeInteger(row.vertex)||row.vertex<0||row.vertex>=scope.after[0])return false
  verts.push(row.vertex)
  for(const original of row.source){
   const move=r.moves[count++]
   if(!Array.isArray(move)||move.length!==2||!snapshotPoint(move[0],scope.mesh.vertices[original])||!same(move[1],row.co))return false
  }
 }
 return new Set(verts).size===verts.length&&same(sorted(verts),r.selected)
}
export function validCollapsePreview(reply,scope,sequence){
 return !!reply&&!!scope&&reply.object===scope.object&&reply.revision===scope.revision&&reply.sequence===sequence&&Number.isSafeInteger(sequence)&&sequence>0&&proofToken(reply.proof)&&validCore(reply,scope)
}
export function collapseCommand(scope,live,preview,sequence,confirmed){
 if(confirmed!==true||!sameCollapseScope(scope,collapseEligibility(live))||!validCollapsePreview(preview,scope,sequence))return null
 return {op:'collapse_wire',object:scope.object,data:{mode:'v',ids:sorted(scope.ids),confirm:true,sequence,proof:preview.proof,
  preview:preview.components.map(r=>({source:[...r.source],co:[...r.co]}))}}
}
export function cancelCollapseCommand(scope,preview,sequence){
 return validCollapsePreview(preview,scope,sequence)?
  {object:scope.object,revision:scope.revision,sequence,proof:preview.proof}:null
}
export function validCollapseReceipt(reply,scope,preview,sequence){
 const r=reply?.collapseWire,m=reply?.mesh
 if(!validCollapsePreview(preview,scope,sequence)||!validCore(r,scope)||reply.revision!==scope.revision+1||
  m?.name!==scope.object||!same(m.count,scope.after)||!same(reply.selected,r.selected)||
  !Array.isArray(m.vertices)||m.vertices.length!==scope.after[0]||!m.vertices.every(point)||
  !Array.isArray(m.edges)||m.edges.length!==scope.after[1]||!m.edges.every(e=>indices(e,m.vertices.length)&&e.length===2)||
  !Array.isArray(m.faces)||m.faces.length||['v','e','f'].some(k=>m.hidden?.[k]?.length))return false
 const mapped=new Map(),taken=new Set(r.selected)
 for(const original of scope.protectedIds){
  const hits=m.vertices.map((p,i)=>same(p,scope.mesh.vertices[original])?i:-1).filter(i=>i>=0)
  if(hits.length!==1||taken.has(hits[0]))return false
  mapped.set(original,hits[0]);taken.add(hits[0])
 }
 if(taken.size!==m.vertices.length)return false
 for(let i=0;i<r.components.length;i++){
  const row=r.components[i]
  if(!same(row.co,preview.components[i].co)||!snapshotPoint(row.co,m.vertices[row.vertex]))return false
 }
 const expected=new Set(scope.protectedEdges.map(e=>edgeKey(e.map(i=>mapped.get(i)))))
 return m.edges.every(e=>expected.delete(edgeKey(e)))&&expected.size===0
}
