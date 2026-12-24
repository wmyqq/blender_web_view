const fail=reason=>({scope:null,reason})
const id=x=>Number.isSafeInteger(x)&&x>=0
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e4)
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm=x=>Math.hypot(...x)
const unit=x=>x.map(v=>v/norm(x))
const key=JSON.stringify
const pair=(a,b)=>a<b?a+':'+b:b+':'+a
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i])
const order=a=>[...a].sort((a,b)=>a-b)
const cycle=p=>p.map((_,i)=>p.slice(i).concat(p.slice(0,i)).join(',')).sort()[0]
const clamp=x=>Math.max(-1,Math.min(1,x))
const angle=(a,b,c,d)=>Math.acos(clamp(dot(unit(cross(sub(b,a),sub(c,a))),unit(cross(sub(c,a),sub(d,a))))))*180/Math.PI
const box=ps=>[0,1,2].map(i=>[Math.min(...ps.map(p=>p[i])),Math.max(...ps.map(p=>p[i]))])
const separate=(a,b,eps)=>a.some(([lo,hi],i)=>hi+2*eps<b[i][0]||b[i][1]+2*eps<lo)
export function splitNonplanarEligibility(s){
 if(!s||s.enabled!==true||s.mode!=='f'||!id(s.epoch)||!id(s.revision)||!s.object||!s.workspace)return fail('请在单一可写网格的面编辑模式操作。')
 const m=s.mesh
 if(m?.splitNonplanarBlock!==null)return fail(m?.splitNonplanarBlock||'后端尚未确认支持拆分非平面。')
 const {vertices:v,edges:e,faces:f,count}=m,ids=s.ids
 if(m.name!==s.object||!Array.isArray(v)||!Array.isArray(e)||!Array.isArray(f)||!same(count,[v.length,e.length,f.length])||
    v.length<8||v.length>128||e.length<8||e.length>256||f.length<2||f.length>128||
    !v.every(finite)||new Set(v.map(p=>key(p))).size!==v.length||m.modifierInfo?.length||
    ['v','e','f'].some(k=>!Array.isArray(m.hidden?.[k])||m.hidden[k].length)||
    !Array.isArray(ids)||ids.length<1||ids.length>16||new Set(ids).size!==ids.length||!ids.every(i=>id(i)&&i<f.length))
   return fail('选择1–16个原始四边面，小型、无隐藏/修改器网格。')
 const incident=v.map(()=>[]),edgeMap=new Map(),refs=e.map(()=>0)
 for(const [i,p] of e.entries()){
   if(!Array.isArray(p)||p.length!==2||!p.every(i=>id(i)&&i<v.length)||p[0]===p[1]||edgeMap.has(pair(...p)))return fail('原始边异常。')
   edgeMap.set(pair(...p),i);p.forEach(x=>incident[x].push(i))
 }
 for(const p of f){
   if(!Array.isArray(p)||p.length<3||!p.every(i=>id(i)&&i<v.length)||new Set(p).size!==p.length)return fail('原始面异常。')
   for(const [j,i] of p.entries()){const k=edgeMap.get(pair(i,p[(j+1)%p.length]));if(k===undefined)return fail('原始边面对应异常。');refs[k]++}
 }
 const eps=Math.max(1e-7,Math.max(...v.map(p=>norm(sub(p,v[0]))))*2e-6,Math.max(...v.flatMap(p=>p.map(Math.abs)))*3e-7)
 const verts=new Set(),edges=new Set(),components=[]
 for(const i of order(ids)){
   const p=f[i]
   if(p.length!==4||p.some(x=>verts.has(x)||incident[x].length!==2)||p.some((x,j)=>refs[edgeMap.get(pair(x,p[(j+1)%4]))]!==1))return fail('首版仅支持完全独立开放四边面。')
   const q=p.map(i=>v[i]),[a,b,c,d]=q,raw=cross(sub(b,a),sub(c,a)).map((x,i)=>x+cross(sub(c,a),sub(d,a))[i])
   if(norm(raw)<=eps*eps)return fail('退化面。')
   const n=unit(raw)
   if(q.some((p,j)=>{const e=sub(q[(j+1)%4],p);return norm(e)<=eps||q.some((x,k)=>k!==j&&k!==(j+1)%4&&dot(sub(x,p),cross(n,unit(e)))<=eps)}))return fail('须严格凸四边面。')
   const angles=[angle(a,b,c,d),angle(b,c,d,a)]
   if(!angles.every(x=>Number.isFinite(x)&&x<=60))return fail('扭曲超过首版范围60°。')
   p.forEach((x,j)=>{verts.add(x);edges.add(edgeMap.get(pair(x,p[(j+1)%4])))})
   components.push({face:i,angles:Object.freeze(angles),box:box(q)})
 }
 const unrelated=[...v.filter((_,i)=>!verts.has(i)).map(p=>box([p])),...e.filter((_,i)=>!edges.has(i)).map(p=>box(p.map(i=>v[i]))),...f.filter((_,i)=>!ids.includes(i)).map(p=>box(p.map(i=>v[i])))]
 for(const c of components){if(unrelated.some(b=>!separate(c.box,b,eps)))return fail('原始范围不能严格分离。');unrelated.push(c.box)}
 return {scope:Object.freeze({object:s.object,revision:s.revision,epoch:s.epoch,workspace:s.workspace,mesh:m,ids:Object.freeze([...ids]),sourceFaces:Object.freeze(order(ids)),components:Object.freeze(components),count:Object.freeze([...count])}),reason:null}
}
export function sameSplitNonplanarScope(a,b){return !!a&&!!b&&a.object===b.object&&a.revision===b.revision&&a.epoch===b.epoch&&a.workspace===b.workspace&&a.mesh===b.mesh&&same(a.ids,b.ids)}
export function splitNonplanarDefaults(){return {angle:'5'}}
function plan(scope,draft){
 const t=draft?.angle
 if(!scope||typeof t!=='string'||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(t)||Number(t)<.1||Number(t)>60||!Number.isFinite(Number(t)))return {reason:'输入0.1–60°有限角度。'}
 const angle=Number(t),split=[]
 for(const {face,angles} of scope.components){
   if(Math.min(...angles)>angle+.002)split.push(face)
   else if(Math.max(...angles)>=angle-.002)return {reason:'角度阈值靠近两种原生对角选择，无法可靠判定。'}
 }
 return split.length?{angle,split}:{reason:'没有面超过角度阈值，未写入。'}
}
export function splitNonplanarReason(scope,draft){return plan(scope,draft).reason??null}
export function splitNonplanarParameters(scope,draft){const p=plan(scope,draft);return p.reason?null:{mode:'f',ids:[...scope.sourceFaces],angle:p.angle}}
export function splitNonplanarCommand(scope,state,draft){if(!sameSplitNonplanarScope(scope,splitNonplanarEligibility(state).scope))return null;const data=splitNonplanarParameters(scope,draft);return data?{op:'split_nonplanar_faces',object:scope.object,revision:scope.revision,data}:null}
export function validSplitNonplanarReceipt(reply,scope,data){
 const m=reply?.mesh,r=reply?.splitNonplanar,p=plan(scope,{angle:String(data?.angle)})
 if(!m||!r||p.reason||reply.revision!==scope.revision+1||m.name!==scope.object||data.mode!=='f'||
    !same(data.ids,scope.sourceFaces)||!same(r.sourceFaces,data.ids)||r.angle!==data.angle||!same(r.splitSourceFaces,p.split)||
    !same(m.count,[scope.count[0],scope.count[1]+p.split.length,scope.count[2]+p.split.length])||
    !Array.isArray(m.vertices)||!Array.isArray(m.edges)||!Array.isArray(m.faces)||!same(m.count,[m.vertices.length,m.edges.length,m.faces.length])||
    !same(reply.selected,r.faces)||!m.vertices.every(finite)||['v','e','f'].some(k=>!Array.isArray(m.hidden?.[k])||m.hidden[k].length))return false
 const old=scope.mesh,toNew=new Map(m.vertices.map((v,i)=>[key(v),i]))
 if(toNew.size!==old.vertices.length||old.vertices.some(v=>!toNew.has(key(v))))return false
 const vm=old.vertices.map(v=>toNew.get(key(v))),em=new Map(),fm=new Map()
 for(const [i,e] of m.edges.entries()){if(!Array.isArray(e)||e.length!==2||!e.every(v=>id(v)&&v<vm.length)||em.has(pair(...e)))return false;em.set(pair(...e),i)}
 for(const [i,f] of m.faces.entries()){if(!Array.isArray(f)||f.length<3||new Set(f).size!==f.length||!f.every(v=>id(v)&&v<vm.length)||fm.has(cycle(f))||f.some((v,k)=>!em.has(pair(v,f[(k+1)%f.length]))))return false;fm.set(cycle(f),i)}
 const oldEdges=new Set(old.edges.map(e=>em.get(pair(...e.map(v=>vm[v])))))
 if(oldEdges.has(undefined)||oldEdges.size!==old.edges.length)return false
 const seen=new Set(),diagonals=[],selected=[]
 for(const [i,f] of old.faces.entries()){
   const q=f.map(v=>vm[v]);let product=[]
   if(p.split.includes(i)){
     for(const [a,b,c,d] of [q,q.slice(1).concat(q[0])]){
       const t=[fm.get(cycle([a,b,c])),fm.get(cycle([c,d,a]))],e=em.get(pair(a,c))
       if(!t.includes(undefined)&&e!==undefined&&!oldEdges.has(e)){if(product.length)return false;product=t;diagonals.push(e)}
     }
     if(product.length!==2)return false
   }else{const j=fm.get(cycle(q));if(j===undefined)return false;product=[j]}
   for(const j of product){if(seen.has(j))return false;seen.add(j);if(data.ids.includes(i))selected.push(j)}
 }
 return seen.size===m.faces.length&&new Set(diagonals).size===p.split.length&&same(order(diagonals),r.edges)&&same(order(selected),r.faces)
}
