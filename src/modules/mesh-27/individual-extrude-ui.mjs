const fail=reason=>({scope:null,reason})
const id=n=>Number.isSafeInteger(n)&&n>=0
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((n,i)=>n===b[i])
const xyz=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=10000)
const key=p=>JSON.stringify(p)
const pair=(a,b)=>a<b?a+':'+b:b+':'+a
const ascending=a=>[...a].sort((x,y)=>x-y)
const validIds=(a,n,max)=>Array.isArray(a)&&a.length===n&&a.every((v,i)=>id(v)&&v<max&&(i===0||v>a[i-1]))
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm=p=>Math.hypot(...p)
const cycle=f=>f.map((_,i)=>f.slice(i).concat(f.slice(0,i)).join(',')).sort()[0]
const box=ps=>[0,1,2].map(j=>[Math.min(...ps.map(p=>p[j])),Math.max(...ps.map(p=>p[j]))])
const translated=(p,n,d)=>p.map((x,i)=>x+n[i]*d)
const disjoint=(a,b,margin)=>a.some(([lo,hi],i)=>hi+margin<b[i][0]||b[i][1]+margin<lo)

// Shared by original isolated-quad extrusion and independent inset. This
// captures the validated boundary only and never creates output geometry.
export function isolatedQuadEligibility(s,{blockKey,operation,defaultAction,edgeFraction=1,adjacentScope=null}){
 if(!s||s.enabled!==true||s.mode!=='f'||!id(s.epoch)||!id(s.revision)||typeof s.object!=='string'||!s.object||
    typeof s.workspace!=='string'||!s.workspace)return fail('请在单个可写原始网格的面选择编辑模式操作。')
 const m=s.mesh
 if(m?.[blockKey]!==null)return fail(typeof m?.[blockKey]==='string'?m[blockKey]:'尚未确认后端支持'+operation+'。')
 const v=m.vertices,e=m.edges,f=m.faces,ids=s.ids
 if(m.name!==s.object||!Array.isArray(v)||!Array.isArray(e)||!Array.isArray(f)||!same(m.count,[v.length,e.length,f.length])||
    !Array.isArray(ids)||ids.length<2||ids.length>16||new Set(ids).size!==ids.length||!ids.every(i=>id(i)&&i<f.length))
  return fail('选择2–16个原始面；单面继续使用'+defaultAction+'。')
 if(v.length<(adjacentScope?6:8)||v.length>128||e.length<(adjacentScope?7:8)||e.length>256||f.length<2||f.length>128||!v.every(xyz)||
    new Set(v.map(key)).size!==v.length||f.some(p=>!Array.isArray(p)||p.length<3||new Set(p).size!==p.length||!p.every(i=>id(i)&&i<v.length))||
    f.reduce((n,p)=>n+p.length,0)>1024)
  return fail('原始小型网格、坐标或面索引超出可核对范围。')
 if(['v','e','f'].some(k=>!Array.isArray(m.hidden?.[k])||m.hidden[k].length)||m.modifierInfo?.length)
  return fail('仅支持无隐藏元素、无修改器的原始网格。')
 const span=Math.max(...v.map(p=>norm(sub(p,v[0])))),maxAbs=Math.max(...v.flatMap(p=>p.map(Math.abs)))
 const eps=Math.max(1e-7,span*2e-6,maxAbs*3e-7),minDistance=16*eps
 const incident=v.map(()=>[]),faceAt=v.map(()=>[]),edgeIndex=new Map(),edgeFaces=e.map(()=>0)
 for(const [i,p] of e.entries()){
  if(!Array.isArray(p)||p.length!==2||p[0]===p[1]||!p.every(x=>id(x)&&x<v.length)||edgeIndex.has(pair(...p)))return fail('原边索引无法核对。')
  edgeIndex.set(pair(...p),i)
  for(const x of p)incident[x].push(i)
 }
 for(const [i,p] of f.entries())for(const [j,x] of p.entries()){
  faceAt[x].push(i)
  const k=edgeIndex.get(pair(x,p[(j+1)%p.length]));if(k===undefined)return fail('原始面和边对应关系异常。')
  edgeFaces[k]++
 }
 const adjacent=!!adjacentScope?.(v,e,f,ids,eps,edgeIndex,edgeFaces)
 const selected=new Set(ids),used=new Set(),usedEdges=new Set(),components=[]
 let maxDistance=1000
 for(const i of ascending(ids)){
  const p=f[i]
  if(p.length!==4)return fail('首版只支持独立、凸、平面的原始四边面。')
  const coords=p.map(x=>v[x]),a=sub(coords[1],coords[0]),b=sub(coords[2],coords[0]),c=sub(coords[3],coords[0])
  const n=cross(a,b).map((x,j)=>x+cross(b,c)[j])
  const len=norm(n);if(!(len>eps*eps))return fail('所选面退化。')
  const unit=n.map(x=>x/len)
  if(coords.some(q=>Math.abs(dot(unit,sub(q,coords[0])))>eps)||
     coords.some((q,j)=>{
       const edge=sub(coords[(j+1)%4],q),len=norm(edge)
       return len<=eps||coords.some((p,k)=>k!==j&&k!==(j+1)%4&&dot(sub(p,q),cross(unit,edge.map(x=>x/len)))<=eps)
     }))
    return fail('所选面必须凸且共面。')
  for(const [j,x] of p.entries()){
   const next=p[(j+1)%4],k=edgeIndex.get(pair(x,next))
   if(!adjacent&&(used.has(x)||faceAt[x].length!==1||faceAt[x][0]!==i||incident[x].length!==2||edgeFaces[k]!==1))
    return fail('所选面必须各自为开放的独立四边面，不得共享点或边，也不得连接其他几何。')
   used.add(x);usedEdges.add(k)
   maxDistance=Math.min(maxDistance,norm(sub(v[next],v[x]))*edgeFraction)
  }
  components.push(Object.freeze({face:i,ids:Object.freeze([...p]),normal:Object.freeze(unit)}))
 }
 if(!(maxDistance>minDistance))return fail('允许的局部'+operation+'距离太小，无法可靠核对。')
 // The conservative browser box filter is only a precheck; actual original
 // float32 geometry/face identity and post-validation remain native.
 const unrelated=[...f.filter((_,i)=>!selected.has(i)).map(p=>box(p.map(x=>v[x]))),
    ...e.filter((_,i)=>!usedEdges.has(i)).map(p=>box(p.map(x=>v[x]))),...v.filter((_,i)=>!used.has(i)).map(p=>box([p]))]
 return {reason:null,scope:Object.freeze({object:s.object,epoch:s.epoch,revision:s.revision,workspace:s.workspace,
  mesh:m,ids:Object.freeze([...ids]),sourceFaces:Object.freeze(ascending(ids)),count:Object.freeze([...m.count]),
  components:Object.freeze(components),unrelated:Object.freeze(unrelated),eps,minDistance,maxDistance,adjacent})}
}
export function individualExtrudeEligibility(s){
 return isolatedQuadEligibility(s,{blockKey:'individualExtrudeBlock',operation:'挤出各个面',defaultAction:'普通挤出 E'})
}
export function sameIndividualExtrudeScope(a,b){
 return !!a&&!!b&&a.object===b.object&&a.epoch===b.epoch&&a.revision===b.revision&&a.workspace===b.workspace&&
    a.mesh===b.mesh&&same(a.ids,b.ids)&&same(a.sourceFaces,b.sourceFaces)&&a.minDistance===b.minDistance&&a.maxDistance===b.maxDistance&&a.adjacent===b.adjacent
}
export function individualExtrudeDefaults(s){
 const d=Math.min(.25,s.maxDistance/2)
 return {distance:String(d>s.minDistance?d:s.minDistance+(s.maxDistance-s.minDistance)/2)}
}
export function individualExtrudeReason(scope,draft){
 const value=draft?.distance
 if(!scope||typeof value!=='string'||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value))return '请输入有效的有符号局部距离。'
 const distance=Number(value)
 if(!Number.isFinite(distance)||Math.abs(distance)<=scope.minDistance||Math.abs(distance)>scope.maxDistance)return '局部距离为非零且超出精度下限、不超过所选最短边和1000。'
 if(individualExtrudeDelta(scope).some((n,i)=>scope.count[i]+n>30000))return '预测超过网格上限。'
 const sweeps=[]
 for(const c of scope.components){
  const pts=c.ids.map(i=>scope.mesh.vertices[i]),cap=pts.map(p=>translated(p,c.normal,distance))
  if(!cap.every(xyz))return '挤出后局部坐标超出支持范围。'
  const swept=box(pts.concat(cap))
  if([...scope.unrelated,...sweeps].some(other=>!disjoint(swept,other,2*scope.eps)))return '无法通过保守扫掠盒分离检查；尝试较短距离或改变选择，仍由 Blender 最终核验。'
  sweeps.push(swept)
 }
 return null
}
export function individualExtrudeParameters(scope,draft){
 return individualExtrudeReason(scope,draft)?null:{mode:'f',ids:[...scope.sourceFaces],distance:Number(draft.distance)}
}
export function individualExtrudeDelta(scope){return [4,8,4].map(n=>n*scope.sourceFaces.length)}
export function individualExtrudeCommand(scope,state,draft){
 if(!sameIndividualExtrudeScope(scope,individualExtrudeEligibility(state).scope))return null
 const data=individualExtrudeParameters(scope,draft)
 return data?{op:'extrude_individual_faces',object:scope.object,revision:scope.revision,data}:null
}
// Check actual native new IDs, cap+side face associations and unchanged old
// geometry by coordinate/topology correspondence; never assume original indices
// or face prefixes survive. This is response verification, not a mesh generator.
export function validIndividualExtrudeReceipt(reply,scope,data){
 const m=reply?.mesh,r=reply?.individualExtrude
 if(!m||!r||!scope||!data||reply.revision!==scope.revision+1||m.name!==scope.object||data.mode!=='f'||
   !same(data.ids,scope.sourceFaces)||!same(r.sourceFaces,scope.sourceFaces)||r.distance!==data.distance||
   !individualExtrudeParameters(scope,{distance:String(data.distance)}))return false
 return validIsolatedQuadProduct(reply,scope,r,(point,original,c)=>
   norm(sub(point,translated(original,c.normal,data.distance)))<=8*scope.eps+Math.abs(data.distance)*2e-6)
}
// Both operators keep the four outer edges, add rails, and replace each
// original face with a cap and four oriented quads. The caller checks the
// native operation's corner coordinates against its own geometric contract.
export function validIsolatedQuadProduct(reply,scope,r,verifyCorner){
 const m=reply.mesh,n=scope.sourceFaces.length,d=individualExtrudeDelta(scope),a=[m.vertices,m.edges,m.faces]
 if(a.some((x,i)=>!Array.isArray(x)||x.length!==scope.count[i]+d[i]||m.count?.[i]!==x.length)||
   !validIds(r.vertices,4*n,a[0].length)||!validIds(r.edges,4*n,a[1].length)||!validIds(r.faces,n,a[2].length)||
   !validIds(r.sideFaces,4*n,a[2].length)||!same(reply.selected,r.faces)||
   ['v','e','f'].some(k=>!Array.isArray(m.hidden?.[k])||m.hidden[k].length)||!m.vertices.every(xyz))return false
 const old=scope.mesh,oldMap=new Map(old.vertices.map((p,i)=>[key(p),i])),resultKeys=new Set(m.vertices.map(key))
 if(resultKeys.size!==m.vertices.length||!old.vertices.every(p=>resultKeys.has(key(p))))return false
 const newVerts=new Set(r.vertices),toOld=new Map(),toNew=new Map()
 for(const [i,p] of m.vertices.entries()){
  const oldId=oldMap.get(key(p))
  if(newVerts.has(i)){if(oldId!==undefined)return false}
  else {if(oldId===undefined||toNew.has(oldId))return false;toOld.set(i,oldId);toNew.set(oldId,i)}
 }
 const oldEdges=new Set(old.edges.map(p=>pair(...p))),survived=new Set(),foundEdges=new Map(),nativeCaps=[],rails=new Map()
 const selectedOld=new Set(scope.components.flatMap(c=>c.ids)),railByOld=new Map()
 for(const [i,p] of m.edges.entries()){
  if(!Array.isArray(p)||p.length!==2||p[0]===p[1]||!p.every(x=>id(x)&&x<m.vertices.length)||foundEdges.has(pair(...p)))return false
  foundEdges.set(pair(...p),i)
  const [x,y]=p, nx=newVerts.has(x),ny=newVerts.has(y)
  if(nx&&ny)nativeCaps.push(i)
  else if(!nx&&!ny){const k=pair(toOld.get(x),toOld.get(y));if(!oldEdges.has(k)||survived.has(k))return false;survived.add(k)}
  else {
   const nv=nx?x:y,ov=toOld.get(nx?y:x)
   if(!selectedOld.has(ov)||rails.has(nv)||(!scope.adjacent&&railByOld.has(ov)))return false
   rails.set(nv,ov);railByOld.set(ov,[...(railByOld.get(ov)||[]),nv])
  }
 }
 if(!same(nativeCaps,r.edges)||survived.size!==oldEdges.size||rails.size!==n*4||(!scope.adjacent&&railByOld.size!==n*4))return false
 const capFaces=new Map(),sideExpected=new Set(),mappedInner=new Set()
 for(const c of scope.components){
  const cap=[]
  for(const [j,ov] of c.ids.entries()){
   const matches=(railByOld.get(ov)||[]).filter(nv=>verifyCorner(m.vertices[nv],old.vertices[ov],c,j))
   if(matches.length!==1||mappedInner.has(matches[0]))return false
   mappedInner.add(matches[0]);cap.push(matches[0])
  }
  const ck=cycle(cap);if(capFaces.has(ck))return false
  capFaces.set(ck,c.face)
  for(const [j,ov] of c.ids.entries()){
   const nv=cap[j],next=(j+1)%4
   sideExpected.add(cycle([toNew.get(ov),toNew.get(c.ids[next]),cap[next],nv]))
  }
 }
 const sourceSet=new Set(scope.sourceFaces),untouched=new Set(old.faces.filter((_,i)=>!sourceSet.has(i)).map(cycle))
 const capIDs=new Set(r.faces),sideIDs=new Set(r.sideFaces),seenCap=new Set(),seenSide=new Set(),seenOld=new Set(),usedCapEdges=new Set()
 if(r.faces.some(i=>sideIDs.has(i)))return false
 for(const [i,p] of m.faces.entries()){
  if(!Array.isArray(p)||p.length<3||new Set(p).size!==p.length||!p.every(x=>id(x)&&x<m.vertices.length))return false
  const edgeIds=p.map((v,j)=>foundEdges.get(pair(v,p[(j+1)%p.length])))
  if(edgeIds.some(x=>x===undefined))return false
  if(capIDs.has(i)){
   const ck=cycle(p)
   if(p.length!==4||!p.every(v=>newVerts.has(v))||!capFaces.has(ck)||seenCap.has(ck))return false
   seenCap.add(ck);for(const e of edgeIds)usedCapEdges.add(e)
  }else if(sideIDs.has(i)){
   const sk=cycle(p)
   if(p.length!==4||!sideExpected.has(sk)||seenSide.has(sk))return false
   seenSide.add(sk)
  }else{
   if(!p.every(v=>toOld.has(v)))return false
   const k=cycle(p.map(v=>toOld.get(v)))
   if(!untouched.has(k)||seenOld.has(k))return false
   seenOld.add(k)
  }
 }
 return mappedInner.size===4*n&&seenCap.size===n&&seenSide.size===4*n&&seenOld.size===untouched.size&&usedCapEdges.size===4*n&&r.edges.every(i=>usedCapEdges.has(i))
}
