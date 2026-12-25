// Native Blender chooses the cuts. This module captures the live scope and
// validates native source/child lineage; it never predicts a diagonal.
const fail=reason=>({scope:null,reason})
const id=n=>Number.isSafeInteger(n)&&n>=0
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&Array.from(a).every((v,i)=>v===b[i])
const xyz=p=>Array.isArray(p)&&p.length===3&&Array.from(p).every(x=>Number.isFinite(x)&&Math.abs(x)<=10000)
const order=a=>[...a].sort((a,b)=>a-b)
const pair=(a,b)=>a<b?a+':'+b:b+':'+a
const dir=(a,b)=>a+':'+b
function cycle(f){let j=0;for(let i=1;i<f.length;i++)if(f[i]<f[j])j=i;return f.slice(j).concat(f.slice(0,j)).join(',')}
function topo(m){
 const v=m?.vertices,e=m?.edges,f=m?.faces
 if(!Array.isArray(v)||!Array.isArray(e)||!Array.isArray(f)||!same(m.count,[v.length,e.length,f.length])||
  Math.max(v.length,e.length,f.length)>30000||!Array.from(v).every(xyz))return null
 const index=new Map(),refs=e.map(()=>[]),seenFaces=new Set()
 for(const [i,ed] of e.entries()){
  if(!Array.isArray(ed)||ed.length!==2||ed[0]===ed[1]||!Array.from(ed).every(n=>id(n)&&n<v.length)||index.has(pair(...ed)))return null
  index.set(pair(...ed),i)
 }
 let loops=0
 for(const [i,ring] of f.entries()){
  if(!Array.isArray(ring)||ring.length<3||new Set(ring).size!==ring.length||
    !Array.from(ring).every(n=>id(n)&&n<v.length)||seenFaces.has(order(ring).join(',')))return null
  seenFaces.add(order(ring).join(','));loops+=ring.length;if(loops>120000)return null
  for(const [j,a] of ring.entries()){
   const b=ring[(j+1)%ring.length],k=index.get(pair(a,b))
   if(k===undefined)return null
   refs[k].push([i,a,b])
  }
 }
 if(refs.some(r=>r.length>2||r.length===2&&(r[0][1]!==r[1][2]||r[0][2]!==r[1][1])))return null
 return {v,e,f,index,refs,loops}
}
export function splitNonplanarEligibility(s){
 if(!s||s.enabled!==true||s.mode!=='f'||!id(s.epoch)||!id(s.revision)||!s.object||!s.workspace)return fail('请在单一可写网格的面编辑模式操作。')
 const m=s.mesh
 if(m?.splitNonplanarBlock!==null)return fail(m?.splitNonplanarBlock||'后端尚未确认支持拆分非平面。')
 if(m.name!==s.object||m.modifierInfo?.length||['v','e','f'].some(k=>!Array.isArray(m.hidden?.[k])||m.hidden[k].length))
   return fail('显示全部隐藏元素并移除修改器后再操作。')
 const source=topo(m),ids=s.ids
 if(!source||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||!Array.from(ids).every(i=>id(i)&&i<source.f.length))
   return fail('原始网格或选择索引无法严格核验。')
 const extra=ids.reduce((n,i)=>n+source.f[i].length-3,0)
 if(!extra)return fail('选区没有可拆分的多边面。')
 if(Math.max(source.e.length+extra,source.f.length+extra)>30000||source.loops+2*extra>120000)
   return fail('可能超出原生编辑上限。')
 return {reason:null,scope:Object.freeze({object:s.object,revision:s.revision,epoch:s.epoch,workspace:s.workspace,mesh:m,
  ids:Object.freeze([...ids]),sourceFaces:Object.freeze(order(ids)),count:Object.freeze([...m.count]),source})}
}
export function sameSplitNonplanarScope(a,b){return !!a&&!!b&&a.object===b.object&&a.revision===b.revision&&a.epoch===b.epoch&&a.workspace===b.workspace&&a.mesh===b.mesh&&same(a.ids,b.ids)}
export function splitNonplanarDefaults(){return {angle:'5'}}
export function splitNonplanarReason(scope,draft){
 const t=draft?.angle
 if(!scope||typeof t!=='string'||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(t.trim())||
  !Number.isFinite(Number(t))||Number(t)<0||Number(t)>180)return '输入 0–180° 有限角度。'
 return null
}
export function splitNonplanarParameters(scope,draft){return splitNonplanarReason(scope,draft)?null:{mode:'f',ids:[...scope.sourceFaces],angle:Number(draft.angle)}}
export function splitNonplanarCommand(scope,state,draft){if(!sameSplitNonplanarScope(scope,splitNonplanarEligibility(state).scope))return null;const data=splitNonplanarParameters(scope,draft);return data?{op:'split_nonplanar_faces',object:scope.object,revision:scope.revision,data}:null}
export function validSplitNonplanarReceipt(reply,scope,data){
 const m=reply?.mesh,r=reply?.splitNonplanar
 if(!scope||!data||!m||!r||typeof data.angle!=='number'||splitNonplanarReason(scope,{angle:String(data.angle)})||reply.revision!==scope.revision+1||
    m.name!==scope.object||data.mode!=='f'||!same(data.ids,scope.sourceFaces)||!same(r.sourceFaces,data.ids)||r.angle!==data.angle||
    m.modifierInfo?.length||['v','e','f'].some(k=>!Array.isArray(m.hidden?.[k])||m.hidden[k].length))return false
 const old=scope.source,after=topo(m),vs=r.vertexSources,es=r.edgeSources,groups=r.sourceProducts
 if(!after||!Array.isArray(vs)||vs.length!==old.v.length||vs.length!==after.v.length||
   new Set(vs).size!==vs.length||!Array.from(vs).every(i=>id(i)&&i<old.v.length)||
   !after.v.every((p,i)=>same(p,old.v[vs[i]]))||!Array.isArray(es)||es.length!==after.e.length||
   !Array.isArray(groups)||groups.length!==old.f.length)return false
 const toResult=new Map(vs.map((source,i)=>[source,i]))
 const sourceByFace=Array(after.f.length).fill(-1),chosen=new Set(data.ids),split=[],selected=[]
 for(const [i,children] of groups.entries()){
  if(!Array.isArray(children)||!children.length||!same(children,order(children)))return false
  if(children.length>1){if(!chosen.has(i))return false;split.push(i)}
  else if(!id(children[0])||children[0]>=after.f.length||cycle(after.f[children[0]].map(v=>vs[v]))!==cycle(old.f[i]))return false
  for(const j of children){
   if(!id(j)||j>=after.f.length||sourceByFace[j]!==-1)return false
   sourceByFace[j]=i;if(chosen.has(i))selected.push(j)
  }
 }
 if(sourceByFace.includes(-1)||!split.length||!same(r.splitSourceFaces,split)||!same(r.faces,order(selected))||!same(reply.selected,r.faces))return false
 const oldEdges=new Set(),newEdges=new Set()
 const refsKey=rows=>rows.map(x=>x.join(':')).sort()
 for(const [j,ed] of after.e.entries()){
  const i=es[j],key=pair(...ed.map(v=>vs[v]))
  if(i===null){if(old.index.has(key))return false;newEdges.add(j)}
  else{
   if(!id(i)||i>=old.e.length||oldEdges.has(i)||old.index.get(key)!==i||
     !same(refsKey(after.refs[j].map(([f,a,b])=>[sourceByFace[f],vs[a],vs[b]])),refsKey(old.refs[i])))return false
   oldEdges.add(i)
  }
 }
 if(oldEdges.size!==old.e.length||newEdges.size!==after.f.length-old.f.length||!same(r.edges,order(newEdges)))return false
 const internalEdges=new Set()
 for(const [i,children] of groups.entries()){
  const outer=old.f[i],vertices=new Set(outer),boundary=new Map(),segments=new Map(),owners=new Map()
  for(const [j,a] of outer.entries()){const b=outer[(j+1)%outer.length];boundary.set(pair(a,b),dir(a,b))}
  const connections=new Map(children.map(j=>[j,new Set()]));let internal=0
  for(const j of children){
   const ring=after.f[j].map(v=>vs[v])
   if(!ring.every(v=>vertices.has(v)))return false
   for(const [k,a] of ring.entries()){
    const b=ring[(k+1)%ring.length],key=pair(a,b),d=dir(a,b)
    segments.set(d,(segments.get(d)||0)+1)
    if(!owners.has(key))owners.set(key,{ab:[a,b],faces:[]})
    owners.get(key).faces.push(j)
   }
  }
  for(const [key,{ab:[a,b],faces:fs}] of owners){
   if(boundary.has(key)){
    const d=boundary.get(key),opposite=d===dir(a,b)?dir(b,a):dir(a,b)
    if(fs.length!==1||segments.get(d)!==1||segments.has(opposite))return false
   }else{
    const e=after.index.get(pair(toResult.get(a),toResult.get(b)))
    if(fs.length!==2||fs[0]===fs[1]||segments.get(dir(a,b))!==1||segments.get(dir(b,a))!==1||
        !newEdges.has(e)||internalEdges.has(e)||after.refs[e].length!==2||after.refs[e].some(([f])=>sourceByFace[f]!==i))return false
    internalEdges.add(e);internal++
    connections.get(fs[0]).add(fs[1]);connections.get(fs[1]).add(fs[0])
   }
  }
  if([...boundary.keys()].some(k=>!owners.has(k))||internal!==children.length-1)return false
  const reached=new Set([children[0]]),todo=[children[0]]
  while(todo.length)for(const j of connections.get(todo.pop()))if(!reached.has(j)){reached.add(j);todo.push(j)}
  if(reached.size!==children.length)return false
 }
 return internalEdges.size===newEdges.size
}
