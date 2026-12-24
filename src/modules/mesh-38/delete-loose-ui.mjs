const fail=reason=>({scope:null,reason})
const id=n=>Number.isSafeInteger(n)&&n>=0
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const xyz=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=10000)
const key=p=>JSON.stringify(p)
const pair=(a,b)=>a<b?a+':'+b:b+':'+a
const sorted=s=>[...s].sort((a,b)=>a-b)
const cycle=f=>f.map((_,i)=>f.slice(i).concat(f.slice(0,i)).join(',')).sort()[0]
const subset=(a,b)=>[...a].every(x=>b.has(x))
export const deleteLooseDefaults=()=>({vertices:true,edges:true,faces:false})
function topology(m){
 const v=m?.vertices,e=m?.edges,f=m?.faces
 if(!Array.isArray(v)||!Array.isArray(e)||!Array.isArray(f)||!same(m.count,[v.length,e.length,f.length])||!v.length||
  v.length>4096||e.length>8192||f.length>4096||!v.every(xyz)||new Set(v.map(key)).size!==v.length)return null
 const edgeIndex=new Map(),inc=v.map(()=>new Set()),refs=e.map(()=>[]),faceEdges=[]
 for(const [i,ed]of e.entries()){
  if(!Array.isArray(ed)||ed.length!==2||ed[0]===ed[1]||!ed.every(n=>id(n)&&n<v.length)||edgeIndex.has(pair(...ed)))return null
  edgeIndex.set(pair(...ed),i);for(const q of ed)inc[q].add(i)
 }
 let loops=0;const facesSeen=new Set()
 for(const [i,p]of f.entries()){
  if(!Array.isArray(p)||p.length<3||new Set(p).size!==p.length||!p.every(n=>id(n)&&n<v.length)||facesSeen.has(sorted(p).join(',')))return null
  facesSeen.add(sorted(p).join(','));loops+=p.length;if(loops>16384)return null
  const ee=[]
  for(const [j,a]of p.entries()){const b=p[(j+1)%p.length],k=edgeIndex.get(pair(a,b));if(k===undefined)return null;refs[k].push([a,b]);ee.push(k)}
  faceEdges.push(ee)
 }
 if(refs.some(r=>r.length>2||r.length===2&&(r[0][0]!==r[1][1]||r[0][1]!==r[1][0])))return null
 return {v,e,f,inc,refs,faceEdges}
}
export function deleteLoosePlan(s,draft){
 const bad=reason=>({reason,removed:null})
 if(!s||!draft||Object.keys(draft).length!==3||!['vertices','edges','faces'].every(k=>typeof draft[k]==='boolean'))return bad('删除选项无效。')
 if(!draft.vertices&&!draft.edges&&!draft.faces)return bad('至少启用一种松散元素类型。')
 const {v,e,f,inc,refs,faceEdges}=s.topo,ids=new Set(s.ids)
 let sv,se,sf
 if(s.mode==='v'){sv=ids;se=new Set(e.flatMap((row,i)=>subset(row,sv)?[i]:[]));sf=new Set(f.flatMap((row,i)=>subset(row,sv)?[i]:[]))}
 else if(s.mode==='e'){se=ids;sv=new Set([...se].flatMap(i=>e[i]));sf=new Set(faceEdges.flatMap((row,i)=>subset(row,se)?[i]:[]))}
 else {sf=ids;sv=new Set([...sf].flatMap(i=>f[i]));se=new Set([...sf].flatMap(i=>faceEdges[i]))}
 const rv=new Set(draft.vertices?[...sv].filter(i=>inc[i].size===0):[])
 const re=new Set(draft.edges?[...se].filter(i=>refs[i].length===0):[]),rf=new Set()
 if(draft.faces)for(const i of sf){const ee=new Set(faceEdges[i]);if([...ee].every(j=>refs[j].length===1)){
  if(f[i].some(q=>!subset(inc[q],ee)))return bad('孤立面必须完全分离；不能共享顶点或连接线。')
  rf.add(i);for(const j of ee)re.add(j)
 }}
 for(const j of re)for(const q of e[j])if(subset(inc[q],re))rv.add(q)
 if(!subset(rv,sv)||!subset(re,se)||!subset(rf,sf))return bad('预计删除超出显式选区。')
 if(!rv.size&&!re.size&&!rf.size)return bad('当前选项没有符合条件的松散元素。')
 if(rv.size===v.length)return bad('首版不将网格清空，请使用普通删除。')
 if(f.some((p,i)=>!rf.has(i)&&p.some(q=>rv.has(q)))||e.some((p,i)=>!re.has(i)&&p.some(q=>rv.has(q))))return bad('预计影响保留网格。')
 return {reason:null,removed:{vertices:sorted(rv),edges:sorted(re),faces:sorted(rf)}}
}
export function deleteLooseEligibility(s){
 if(!s||s.enabled!==true||!['v','e','f'].includes(s.mode)||!id(s.epoch)||!id(s.revision)||typeof s.object!=='string'||!s.object||typeof s.workspace!=='string'||!s.workspace)return fail('请在可写原始网格编辑模式选择元素。')
 const m=s.mesh
 if(m?.deleteLooseBlock!==null)return fail(typeof m?.deleteLooseBlock==='string'?m.deleteLooseBlock:'尚未确认后端支持删除松散。')
 if(m.name!==s.object||['v','e','f'].some(k=>!Array.isArray(m.hidden?.[k])||m.hidden[k].length)||m.modifierInfo?.length)return fail('显示全部隐藏元素且移除修改器后再删除松散。')
 const topo=topology(m),ids=s.ids
 if(!topo||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||!ids.every(i=>id(i)&&i<topo[s.mode].length))return fail('原始网格或选择索引无法严格核验。')
 const scope=Object.freeze({object:s.object,epoch:s.epoch,revision:s.revision,workspace:s.workspace,mode:s.mode,mesh:m,ids:Object.freeze([...ids]),count:Object.freeze([...m.count]),topo})
 if(![deleteLooseDefaults(),{vertices:true,edges:false,faces:false},{vertices:false,edges:true,faces:false},{vertices:false,edges:false,faces:true},{vertices:true,edges:true,faces:true}].some(d=>!deleteLoosePlan(scope,d).reason))return fail('选择范围没有可安全删除的松散元素。')
 return {reason:null,scope}
}
export function sameDeleteLooseScope(a,b){
 return !!a&&!!b&&a.object===b.object&&a.epoch===b.epoch&&a.revision===b.revision&&a.workspace===b.workspace&&a.mode===b.mode&&a.mesh===b.mesh&&same(a.ids,b.ids)
}
export function deleteLooseCommand(scope,state,draft){
 if(!sameDeleteLooseScope(scope,deleteLooseEligibility(state).scope)||deleteLoosePlan(scope,draft).reason)return null
 return {op:'delete_loose',object:scope.object,revision:scope.revision,data:{mode:scope.mode,ids:sorted(scope.ids),...draft}}
}
export function validDeleteLooseReceipt(reply,scope,data){
 const m=reply?.mesh,r=reply?.deleteLoose
 if(!m||!r||!scope||!data||reply.revision!==scope.revision+1||m.name!==scope.object||data.mode!==scope.mode||r.mode!==scope.mode||
  !same(data.ids,sorted(scope.ids))||!same(r.sourceIds,data.ids)||!same(r.before,scope.count)||!same(reply.selected,[]))return false
 const plan=deleteLoosePlan(scope,{vertices:data.vertices,edges:data.edges,faces:data.faces})
 if(plan.reason)return false
 const keys=['vertices','edges','faces'];if(!keys.every(k=>same(r.removed?.[k],plan.removed[k])))return false
 const count=scope.count.map((n,i)=>n-plan.removed[keys[i]].length);if(!same(r.after,count)||!same(m.count,count))return false
 const after=topology(m);if(!after||m.modifierInfo?.length||['v','e','f'].some(k=>!Array.isArray(m.hidden?.[k])||m.hidden[k].length))return false
 const old=scope.topo,vm=new Map(),lookup=new Map(after.v.map((p,i)=>[key(p),i]))
 const gone=keys.map(k=>new Set(plan.removed[k]))
 for(const [i,p]of old.v.entries()){const j=lookup.get(key(p));if(gone[0].has(i)){if(j!==undefined)return false}else{if(j===undefined)return false;vm.set(i,j)}}
 const enew=new Set(after.e.map(e=>pair(...e))),fnew=new Set(after.f.map(cycle))
 for(const [i,e]of old.e.entries())if(!gone[1].has(i)&&!enew.has(pair(...e.map(q=>vm.get(q)))))return false
 for(const [i,f]of old.f.entries())if(!gone[2].has(i)&&!fnew.has(cycle(f.map(q=>vm.get(q)))))return false
 return true
}
