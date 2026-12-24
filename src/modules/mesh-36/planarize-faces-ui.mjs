const bad=reason=>({scope:null,reason})
const equal=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const rowsEqual=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>equal(v,b[i]))
const point=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0)
const norm=p=>Math.hypot(...p)
function metrics(coords,ids){
 if(!coords.every(point)||coords.length!==4)return null
 const ring=ids.map(i=>coords[i]),center=[0,1,2].map(j=>ring.reduce((v,p)=>v+p[j],0)/4)
 const v=cross(sub(ring[2],ring[0]),sub(ring[3],ring[1])),len=norm(v)
 if(!Number.isFinite(len)||!len)return null
 const n=v.map(v=>v/len),deviation=Math.max(...ring.map(p=>Math.abs(dot(n,sub(p,center)))))
 const eps=Math.max(1e-7,3e-7*Math.max(...coords.flatMap(p=>p.map(Math.abs))),2e-6*Math.max(...[0,1,2].map(j=>
  Math.max(...coords.map(p=>p[j]))-Math.min(...coords.map(p=>p[j])))))
 if(!Number.isFinite(deviation))return null
 return {n,deviation,eps}
}
export function planarizeFacesEligibility(s){
 if(s?.enabled!==true||s.mode!=='f'||!Number.isSafeInteger(s.epoch)||!Number.isSafeInteger(s.revision)||!s.object||!s.workspace)
  return bad('请在单一可写网格的面选择编辑模式操作。')
 const m=s.mesh
 if(m?.planarizeFacesBlock!==null)return bad(typeof m?.planarizeFacesBlock==='string'?m.planarizeFacesBlock:'后端尚未确认支持面平面化。')
 if(m.name!==s.object||!equal(m.count,[4,4,1])||!equal(s.ids,[0])||
    !Array.isArray(m.vertices)||m.vertices.length!==4||!Array.isArray(m.edges)||m.edges.length!==4||
    !Array.isArray(m.faces)||m.faces.length!==1||!Array.isArray(m.faces[0])||!equal([...m.faces[0]].sort((a,b)=>a-b),[0,1,2,3])||
    !['v','e','f'].every(k=>equal(m.hidden?.[k],[]))||m.modifierInfo?.length)
  return bad('首版仅支持选中单一独立四边面的原始网格。')
 const proof=metrics(m.vertices,m.faces[0])
 if(!proof||proof.deviation<=proof.eps*8)return bad('面已平面化或源坐标无法核验。')
 return {scope:{mesh:m,object:s.object,workspace:s.workspace,epoch:s.epoch,revision:s.revision,ids:[0],proof},reason:null}
}
export function planarizeFacesCommand(s){
 const {scope}=planarizeFacesEligibility(s)
 return scope?{scope,op:'planarize_faces',object:scope.object,data:{mode:'f',ids:[0]}}:null
}
export function validPlanarizeFacesReceipt(r,s,data){
 if(!s||data?.mode!=='f'||!equal(data?.ids,[0]))return false
 const x=r?.planarizeFaces,m=r?.mesh,original=s.mesh
 if(r?.revision!==s.revision+1||m?.name!==s.object||!equal(r.selected,[0])||!equal(x?.ids,[0])||
    x.movedCount!==4||!equal(m.count,[4,4,1])||!rowsEqual(m.edges,original.edges)||!rowsEqual(m.faces,original.faces)||
    !['v','e','f'].every(k=>equal(m.hidden?.[k],original.hidden[k]))||!Array.isArray(m.vertices)||m.vertices.length!==4||
    !Number.isFinite(x.deviationBefore)||!Number.isFinite(x.deviationAfter)||x.deviationAfter<0)return false
 const b=s.proof,a=metrics(m.vertices,m.faces[0])
 if(!a||dot(a.n,b.n)<=1-1e-5||Math.abs(x.deviationBefore-b.deviation)>b.eps||
    Math.abs(x.deviationAfter-a.deviation)>b.eps||a.deviation>Math.max(a.eps,b.eps)*2||a.deviation>=b.deviation/16)return false
 return m.vertices.every((p,i)=>{const delta=sub(p,original.vertices[i]);return norm(delta)>b.eps/2&&
  norm(delta)<=b.deviation+5*b.eps&&norm(cross(delta,b.n))<=5*b.eps})
}
