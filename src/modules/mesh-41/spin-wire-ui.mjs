import {Matrix4,Vector3,Quaternion} from 'three'
const eq=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const sort=a=>[...a].sort((x,y)=>x-y)
const vec=a=>Array.isArray(a)&&a.length===3&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)
const cycle=f=>{let m=0;for(let i=1;i<f.length;i++)if(f[i]<f[m])m=i;return f.slice(m).concat(f.slice(0,m)).join(',')}
const pair=(a,b)=>a<b?a+','+b:b+','+a
const fail=reason=>({scope:null,reason})
const index=(v,n)=>Number.isSafeInteger(v)&&v>=0&&v<n
function topology(m){
 const v=m?.vertices,e=m?.edges,f=m?.faces
 if(!Array.isArray(v)||!Array.isArray(e)||!Array.isArray(f)||!v.every(vec)||!eq(m.count,[v.length,e.length,f.length]))return null
 const ed=new Map(),fd=new Map(),refs=e.map(()=>[]),starts=[];let loops=0
 for(let i=0;i<e.length;i++){const row=e[i];if(!Array.isArray(row)||row.length!==2||row.some(j=>!index(j,v.length))||row[0]===row[1]||ed.has(pair(...row)))return null;ed.set(pair(...row),i)}
 for(let i=0;i<f.length;i++){const row=f[i];if(!Array.isArray(row)||row.length<3||row.some(j=>!index(j,v.length))||new Set(row).size!==row.length||fd.has(cycle(row)))return null
  fd.set(cycle(row),i);starts.push(loops);loops+=row.length
  for(let j=0;j<row.length;j++){const id=ed.get(pair(row[j],row[(j+1)%row.length]));if(id===undefined)return null;refs[id].push(i)}
 }
 return {v,e,f,ed,fd,refs,starts,loops}
}
export function spinWireEligibility(s){
 const m=s?.mesh,ids=s?.ids
 if(!s?.enabled||!['v','e'].includes(s.mode)||!s.object||!s.workspace||!Number.isSafeInteger(s.epoch)||!Number.isSafeInteger(s.revision))return fail('请在单网格点或边编辑模式操作。')
 if(m?.spinWireBlock!==null)return fail(m?.spinWireBlock||'尚未确认旋绕后端支持。')
 const t=topology(m)
 if(!t||m.name!==s.object||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(i=>!index(i,s.mode==='v'?t.v.length:t.e.length))||Object.values(m.hidden??{}).some(a=>a.length))return fail('须明确选择可见的原始点或边。')
 const chosen=new Set(ids),sourceVertices=sort(s.mode==='v'?chosen:new Set(ids.flatMap(i=>t.e[i])))
 const sv=new Set(sourceVertices),sourceEdges=s.mode==='e'?sort(ids):t.e.flatMap(([a,b],i)=>sv.has(a)&&sv.has(b)?[i]:[])
 return {reason:null,scope:Object.freeze({...s,ids:Object.freeze([...ids]),sourceIds:Object.freeze(sort(ids)),
  sourceVertices:Object.freeze(sourceVertices),sourceEdges:Object.freeze(sourceEdges),topology:t,count:Object.freeze([...m.count])})}
}
export function sameSpinWireScope(a,b){return !!a&&!!b&&['mesh','object','revision','epoch','workspace','mode'].every(k=>a[k]===b[k])&&eq(a.ids,b.ids)}
export const spinWireDefaults=()=>({axis:'Z',center:['0','0','0'],angle:'90',steps:'4',flipNormals:false,autoMerge:false})
const number=s=>typeof s==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)?Number(s):NaN
export function spinWireParameters(scope,d){
 if(!scope||!d||!['X','Y','Z'].includes(d.axis)||!Array.isArray(d.center)||d.center.length!==3||typeof d.flipNormals!=='boolean'||(d.autoMerge!==undefined&&typeof d.autoMerge!=='boolean'))return null
 const center=d.center.map(number),angle=number(d.angle),steps=number(d.steps)
 if(!vec(center)||!Number.isFinite(angle)||Math.abs(angle)>360||angle===0||!Number.isInteger(steps)||steps<1||steps>30000)return null
 const n=scope.sourceVertices.length,q=scope.sourceEdges.length,[V,E,F]=scope.count
 const bound=[V+n*steps,E+(n+q)*steps,F+q*steps]
 if(bound.some(x=>x>30000)||scope.topology.loops+4*q*steps>120000)return null
 const data={mode:scope.mode,ids:[...scope.sourceIds],axis:d.axis,center,angle,steps,flipNormals:d.flipNormals,autoMerge:d.autoMerge??false}
 return {data,bound}
}
export function spinWireReason(scope,d){return spinWireParameters(scope,d)?null:'选择原始点或边；局部中心与角度必须有限，角度非零且绝对值≤360°，步数正整数，结果满足编辑网格上限。'}
export function spinWireCommand(scope,live,d){
 if(!sameSpinWireScope(scope,spinWireEligibility(live).scope))return null
 const p=spinWireParameters(scope,d);return p?{op:'spin_wire',object:scope.object,data:p.data}:null
}
export function validSpinWireReceipt(reply,s,d){
 const r=reply?.spinWire,m=reply?.mesh
 if(!r||!m||!s||!d||reply.revision!==s.revision+1||m.name!==s.object||
  r.mode!==s.mode||!eq(r.sourceIds,s.sourceIds)||r.axis!==d.axis||!eq(r.center,d.center)||r.angle!==d.angle||r.steps!==d.steps||
  r.flipNormals!==d.flipNormals||r.autoMerge!==(d.autoMerge??false)||typeof r.mergedSeam!=='boolean'||r.mergedSeam&&!r.autoMerge||
  !eq(reply.selected,r.selected)||!eq(r.before,s.count)||!eq(r.sourceVertices,s.sourceVertices)||!eq(r.sourceEdges,s.sourceEdges)||
  Object.values(m.hidden??{}).some(a=>a.length))return false
 const p=spinWireParameters(s,{axis:d.axis,center:d.center.map(String),angle:String(d.angle),steps:String(d.steps),flipNormals:d.flipNormals,autoMerge:d.autoMerge??false})
 const t=topology(m),o=s.topology;if(!p||!t||!eq(m.count,r.after))return false
 const n=s.sourceVertices.length,q=s.sourceEdges.length,[V,E,F]=s.count,[NV,NE,NF]=r.after
 if(!eq(r.after,r.mergedSeam?[p.bound[0]-n,p.bound[1]-q,p.bound[2]]:p.bound))return false
 const {vertexSources,edgeSources,faceSources,cornerSources,originalVertices:v0,originalEdges:e0,originalFaces:f0,ringVertices,ringEdges}=r
 const array=(a,k,p)=>Array.isArray(a)&&a.length===k&&a.every(p),vIndex=i=>index(i,NV),eIndex=i=>index(i,NE),fIndex=i=>index(i,NF)
 if(!array(v0,V,vIndex)||!array(e0,E,eIndex)||!array(f0,F,fIndex)||!array(vertexSources,NV,i=>index(i,V))||
 !array(edgeSources,NE,i=>i===null||index(i,E))||!array(faceSources,NF,i=>i===null||index(i,F))||
 !array(cornerSources,t.loops,i=>i===null||index(i,o.loops))||
 !array(ringVertices,d.steps+1,row=>array(row,n,vIndex))||
 !array(ringEdges,d.steps+1,row=>array(row,q,eIndex)))return false
 const usedV=new Set(),usedE=new Set(),usedF=new Set(),sourceIndex=new Map(s.sourceVertices.map((v,i)=>[v,i]))
 for(let i=0;i<V;i++){const j=v0[i];if(usedV.has(j)||vertexSources[j]!==i||!eq(t.v[j],o.v[i]))return false;usedV.add(j)}
 for(let i=0;i<E;i++){const j=e0[i],[a,b]=o.e[i];if(usedE.has(j)||edgeSources[j]!==i||t.ed.get(pair(v0[a],v0[b]))!==j)return false;usedE.add(j)}
 function corner(of,ov,nf,nv){
  const old=o.f[of].indexOf(ov),next=t.f[nf].indexOf(nv)
  return old>=0&&next>=0&&cornerSources[t.starts[nf]+next]===o.starts[of]+old
 }
 for(let i=0;i<F;i++){const j=f0[i],f=o.f[i];if(usedF.has(j)||faceSources[j]!==i||t.fd.get(cycle(f.map(v=>v0[v])))!==j||f.some(v=>!corner(i,v,j,v0[v])))return false;usedF.add(j)}
 // Product snapshot matrices are row-major. Native rotates in world space
 // about the transformed local axis even with nonuniform object scale.
 const mat=new Matrix4()
 if(s.mesh.matrix!==undefined){if(!array(s.mesh.matrix,16,Number.isFinite))return false;mat.set(...s.mesh.matrix)}
 if(Math.abs(mat.determinant())<1e-10)return false
 const inv=mat.clone().invert(),C=new Vector3(...d.center).applyMatrix4(mat)
 const axis=new Vector3(...[0,1,2].map(i=>Number(i==='XYZ'.indexOf(d.axis)))).transformDirection(mat)
 const world=s.sourceVertices.map(i=>new Vector3(...o.v[i]).applyMatrix4(mat))
 const invLen=Math.max(...[0,1,2].map(i=>new Vector3().setFromMatrixColumn(inv,i).length()))
 let eps=1e-6;for(let i=0;i<n;i++)eps=Math.max(eps,Math.max(...o.v[s.sourceVertices[i]].map(Math.abs))*3e-7,world[i].distanceTo(C)*invLen*5e-6)
 const made=[]
 for(let k=0;k<=d.steps;k++){
  const row=ringVertices[k],repeat=r.mergedSeam&&k===d.steps,rotation=new Quaternion().setFromAxisAngle(axis,-Math.PI*d.angle/180*k/d.steps)
  for(let i=0;i<n;i++){
   const j=row[i],source=s.sourceVertices[i]
   if(vertexSources[j]!==source)return false
   if(k===0||repeat){if(j!==v0[source])return false}
   else {
    if(usedV.has(j))return false;usedV.add(j)
    const expected=world[i].clone().sub(C).applyQuaternion(rotation).add(C).applyMatrix4(inv)
    if(expected.distanceTo(new Vector3(...t.v[j]))>eps)return false
   }
  }
  const eids=[]
  for(const e of s.sourceEdges){
   const [u,v]=o.e[e].map(i=>sourceIndex.get(i)),j=t.ed.get(pair(row[u],row[v]))
   if(j===undefined||edgeSources[j]!==e)return false
   if(k===0||repeat){if(j!==e0[e])return false}
   else{if(usedE.has(j))return false;usedE.add(j)}
   eids.push(j)
   if(k===0)continue
   const prev=ringVertices[k-1],f=[prev[u],prev[v],row[v],row[u]]
   if(d.flipNormals)f.reverse()
   let face=t.fd.get(cycle(f))
   if(face===undefined&&o.refs[e].length)face=t.fd.get(cycle(f.slice().reverse()))
   if(face===undefined||usedF.has(face))return false;usedF.add(face);made.push(face)
   const donor=faceSources[face]
   if(donor===null){if(o.refs[e].length||t.f[face].some((_,i)=>cornerSources[t.starts[face]+i]!==null))return false}
   else if(!o.refs[e].includes(donor)||t.f[face].some(v=>!corner(donor,vertexSources[v],face,v)))return false
  }
  if(!eq(sort(eids),ringEdges[k]))return false
  if(k>0)for(let i=0;i<n;i++){const e=t.ed.get(pair(ringVertices[k-1][i],row[i]));if(e===undefined||usedE.has(e)||edgeSources[e]!==null)return false;usedE.add(e)}
 }
 return usedV.size===NV&&usedE.size===NE&&usedF.size===NF&&eq(sort(made),r.faces)&&eq(sort(s.mode==='v'?ringVertices.at(-1):ringEdges.at(-1)),r.selected)
}
