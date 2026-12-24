const eq=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const sort=a=>[...a].sort((x,y)=>x-y)
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm=a=>Math.hypot(...a)
const mul=(a,s)=>a.map(v=>v*s)
const vec=a=>Array.isArray(a)&&a.length===3&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)
const cycle=a=>a.map((_,i)=>a.slice(i).concat(a.slice(0,i)).join(',')).sort()[0]
const pair=(a,b)=>sort([a,b]).join(',')
const fail=reason=>({scope:null,reason})
const positive=Array.from({length:16},(_,i)=>i)
export function spinWireEligibility(s){
 const m=s?.mesh,ids=s?.ids
 if(!s?.enabled||!['v','e'].includes(s.mode)||!s.object||!s.workspace||!Number.isSafeInteger(s.epoch)||!Number.isSafeInteger(s.revision))return fail('请在单网格点或边编辑模式操作。')
 if(m?.spinWireBlock!==null)return fail(m?.spinWireBlock||'尚未确认旋绕后端支持。')
 const v=m.vertices,e=m.edges,n=v?.length
 if(m.name!==s.object||!Number.isInteger(n)||n<2||n>16||e?.length!==n-1||m.faces?.length!==0||!eq(m.count,[n,n-1,0])||
 !v.every(vec)||!Array.isArray(ids)||!eq(sort(ids),positive.slice(0,s.mode==='v'?n:n-1)))return fail('须全选完整单方向开放线链。')
 if(!e.every(x=>Array.isArray(x)&&x.length===2&&x.every(i=>Number.isSafeInteger(i)&&i>=0&&i<n)&&x[0]!==x[1]))return fail('原始线链边索引无效。')
 const forward=new Map(e),back=new Set(e.map(x=>x[1]))
 const starts=positive.slice(0,n).filter(i=>!back.has(i))
 if(forward.size!==n-1||back.size!==n-1||starts.length!==1)return fail('轮廓必须连续同向且无分叉。')
 const order=[starts[0]]
 while(forward.has(order.at(-1))){const next=forward.get(order.at(-1));if(order.includes(next))return fail('轮廓不能闭合。');order.push(next)}
 if(order.length!==n)return fail('轮廓必须相连。')
 const eps=Math.max(1e-7,Math.max(...v.map(p=>norm(sub(p,v[0]))))*2e-6,Math.max(...v.flatMap(p=>p.map(Math.abs)))*3e-7)
 return {reason:null,scope:Object.freeze({...s,ids:Object.freeze([...ids]),sourceIds:Object.freeze(sort(ids)),order:Object.freeze(order),eps,count:Object.freeze([...m.count])})}
}
export function sameSpinWireScope(a,b){return !!a&&!!b&&['mesh','object','revision','epoch','workspace','mode'].every(k=>a[k]===b[k])&&eq(a.ids,b.ids)}
export const spinWireDefaults=()=>({axis:'Z',center:['0','0','0'],angle:'90',steps:'4',flipNormals:false})
const number=s=>typeof s==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)?Number(s):NaN
export function spinWireParameters(scope,d){
 if(!scope||!d||!['X','Y','Z'].includes(d.axis)||!Array.isArray(d.center)||d.center.length!==3||typeof d.flipNormals!=='boolean')return null
 const center=d.center.map(number),angle=number(d.angle),steps=number(d.steps)
 if(!vec(center)||!Number.isFinite(angle)||Math.abs(angle)>315||!Number.isInteger(steps)||steps<1||steps>16||Math.abs(angle)/steps<1||Math.abs(angle)/steps>90)return null
 const a=[0,1,2].map(i=>Number(i==='XYZ'.indexOf(d.axis))),local=scope.mesh.vertices.map(v=>sub(v,center))
 const axial=local.map(p=>dot(p,a)),radial=local.map((p,i)=>sub(p,mul(a,axial[i]))),radii=radial.map(norm)
 const eps=Math.max(scope.eps,Math.max(...radii)*2e-6,Math.max(...center.map(Math.abs))*3e-7)
 if(radii.some(r=>r<=eps*16))return null
 const dir=mul(radial[scope.order[0]],1/radii[scope.order[0]])
 if(radial.some((p,i)=>norm(sub(p,mul(dir,radii[i])))>eps||dot(p,dir)<=0))return null
 const mono=values=>{const diff=scope.order.slice(1).map((i,j)=>values[i]-values[scope.order[j]]);return diff.every(x=>x>16*eps)||diff.every(x=>x< -16*eps)}
 if(!mono(axial)&&!mono(radii))return null
 const data={mode:scope.mode,ids:[...scope.sourceIds],axis:d.axis,center,angle,steps,flipNormals:d.flipNormals}
 return {data,eps,axial,radial,a}
}
export function spinWireReason(scope,d){return spinWireParameters(scope,d)?null:'参数不安全：角度≤315°、每步1–90°、1–16步；轴与局部中心需让完整线链处于同一径向半平面，半径非零且轴向或半径严格单调。'}
export function spinWireCommand(scope,live,d){
 if(!sameSpinWireScope(scope,spinWireEligibility(live).scope))return null
 const p=spinWireParameters(scope,d);return p?{op:'spin_wire',object:scope.object,data:p.data}:null
}
export function validSpinWireReceipt(reply,s,d){
 const r=reply?.spinWire,m=reply?.mesh,n=s?.count?.[0]
 if(!r||!m||!s||!d||reply.revision!==s.revision+1||m.name!==s.object||
 r.mode!==s.mode||!eq(r.sourceIds,s.sourceIds)||r.axis!==d.axis||!eq(r.center,d.center)||r.angle!==d.angle||r.steps!==d.steps||r.flipNormals!==d.flipNormals||
 !eq(reply.selected,r.selected)||!eq(m.count,[n*(d.steps+1),(n-1)*(d.steps+1)+n*d.steps,(n-1)*d.steps]))return false
 const p=spinWireParameters(s,{axis:d.axis,center:d.center.map(String),angle:String(d.angle),steps:String(d.steps),flipNormals:d.flipNormals})
 if(!p||m.vertices?.length!==m.count[0]||m.edges?.length!==m.count[1]||m.faces?.length!==m.count[2]||!m.vertices.every(vec))return false
 const vids=x=>Number.isSafeInteger(x)&&x>=0&&x<m.vertices.length
 if(!m.edges.every(e=>Array.isArray(e)&&e.length===2&&e.every(vids))||!m.faces.every(f=>Array.isArray(f)&&f.length===4&&f.every(vids))||
 !Array.isArray(r.ringVertices)||r.ringVertices.length!==d.steps+1||!r.ringVertices.every(row=>Array.isArray(row)&&row.length===n&&row.every(vids))||
 new Set(r.ringVertices.flat()).size!==m.vertices.length||!Array.isArray(r.ringEdges)||r.ringEdges.length!==d.steps+1)return false
 const ed=new Map(m.edges.map((e,i)=>[pair(...e),i])),fd=new Map(m.faces.map((f,i)=>[cycle(f),i])),usedE=new Set(),usedF=new Set()
 for(let k=0;k<=d.steps;k++){
  const row=r.ringVertices[k],theta=-Math.PI*d.angle/180*k/d.steps
  for(let i=0;i<n;i++){
   const radial=p.radial[i],pred=d.center.map((c,j)=>c+p.a[j]*p.axial[i]+radial[j]*Math.cos(theta)+cross(p.a,radial)[j]*Math.sin(theta))
   if(k===0?!eq(m.vertices[row[i]],s.mesh.vertices[i]):norm(sub(m.vertices[row[i]],pred))>p.eps)return false
  }
  const eids=[]
  for(const [u,v]of s.mesh.edges){
   const e=ed.get(pair(row[u],row[v]));if(e===undefined)return false;eids.push(e);usedE.add(e)
   if(k>0){const prev=r.ringVertices[k-1],q=[prev[u],prev[v],row[v],row[u]];if(d.flipNormals)q.reverse()
    const f=fd.get(cycle(q));if(f===undefined)return false;usedF.add(f)}
  }
  if(!eq(sort(eids),r.ringEdges[k]))return false
  if(k>0)for(let i=0;i<n;i++){const e=ed.get(pair(r.ringVertices[k-1][i],row[i]));if(e===undefined)return false;usedE.add(e)}
 }
 return usedE.size===m.count[1]&&usedF.size===m.count[2]&&eq(sort(usedF),r.faces)&&eq(sort(s.mode==='v'?r.ringVertices.at(-1):r.ringEdges.at(-1)),r.selected)
}
