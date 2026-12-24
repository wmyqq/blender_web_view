const len=p=>Math.hypot(...p),sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>a.map(v=>v/len(a))
const key=(a,b)=>a<b?a+':'+b:b+':'+a
function convex(mesh,vertices,center,eps){
 const {faces,edges}=mesh,n=vertices.length
 if(faces.length>128||edges.length>192)return false
 const used=new Set(),degree=new Map(edges.map(([a,b])=>[key(a,b),0])),closed=faces.length>1
 if(degree.size!==edges.length||closed&&n-edges.length+faces.length!==2)return false
 for(const f of faces){
   if(f.length<3||f.length>64||new Set(f).size!==f.length||f.some(i=>!Number.isInteger(i)||i<0||i>=n))return false
   for(let i=0;i<f.length;i++){
     used.add(f[i]);const k=key(f[i],f[(i+1)%f.length])
     if(!degree.has(k))return false
     degree.set(k,degree.get(k)+1)
   }
   const p=f.map(i=>vertices[i]),normal0=cross(sub(p[1],p[0]),sub(p[2],p[1]))
   if(len(normal0)<=eps*eps)return false
   const normal=unit(normal0)
   if(p.some(q=>Math.abs(dot(sub(q,p[0]),normal))>eps))return false
   for(let i=0;i<p.length;i++){
      const j=(i+1)%p.length,d=sub(p[j],p[i])
      if(len(d)<=eps)return false
      const inward=cross(normal,unit(d))
      if(p.some((q,k)=>k!==i&&k!==j&&dot(sub(q,p[i]),inward)<=eps))return false
      if(!closed&&dot(sub(center,p[i]),inward)<=eps)return false
   }
   const centerSide=dot(sub(center,p[0]),normal)
   if(closed?(centerSide>=-eps||vertices.some(q=>dot(sub(q,p[0]),normal)>eps)):(Math.abs(centerSide)>eps||f.length!==n))return false
 }
 return used.size===n&&[...degree.values()].every(v=>v===(closed?2:1))&&vertices.every((p,i)=>vertices.slice(0,i).every(q=>len(sub(p,q))>eps))
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<=10000)
const equal=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i])
export function sphereScope(live){
 const {enabled,mesh,object,revision,epoch,workspace,mode,ids,pivot,cursor}=live??{}
 const n=mesh?.vertices?.length
 if(!enabled||mode!=='v'||mesh?.name!==object||!Number.isSafeInteger(revision)||!Number.isSafeInteger(epoch)||
    n<3||n>64||!Array.isArray(ids)||ids.length!==n||new Set(ids).size!==n||ids.some(i=>!Number.isInteger(i)||i<0||i>=n)||
    !mesh.vertices.every(finite)||mesh.objectHidden||mesh.modifiers?.length||
    Object.values(mesh.hidden??{}).some(a=>a.length)||!Array.isArray(mesh.faces)||!mesh.faces.length||!Array.isArray(mesh.edges))return null
 if(!['MEDIAN_POINT','CURSOR'].includes(pivot))return null
 let center=mesh.vertices.reduce((ss,p)=>ss.map((v,i)=>v+p[i]/n),[0,0,0])
 const matrix=mesh.matrix
 if(!Array.isArray(matrix)||matrix.length!==16||matrix.some(x=>!Number.isFinite(x)))return null
 const axes=[0,1,2].map(i=>[matrix[i],matrix[i+4],matrix[i+8]]),scale=len(axes[0])
 if(scale<=1e-6||scale>1000||dot(axes[0],cross(axes[1],axes[2]))<=0||axes.some(a=>Math.abs(len(a)-scale)>scale*1e-6)||
   axes.some((a,i)=>axes.slice(i+1).some(b=>Math.abs(dot(a,b))>scale*scale*1e-6)))return null
 if(pivot==='CURSOR'){
   if(!finite(cursor))return null
   const d=sub(cursor,[matrix[3],matrix[7],matrix[11]])
   center=axes.map(a=>dot(a,d)/(scale*scale))
 }
 if(!finite(center))return null
 const radii=mesh.vertices.map(p=>len(sub(p,center))),eps=Math.max(...radii)*1e-6+1e-7
 if(Math.min(...radii)<=16*eps||Math.max(...radii)-Math.min(...radii)<=eps||!convex(mesh,mesh.vertices,center,eps))return null
 return {mesh,object,revision,epoch,workspace,ids:[...ids],pivot,cursor:pivot==='CURSOR'?[...cursor]:null,center,radii,eps}
}
export function sameSphereScope(a,b){
 return !!(a&&b&&a.mesh===b.mesh&&a.object===b.object&&a.revision===b.revision&&a.epoch===b.epoch&&
   a.workspace===b.workspace&&a.pivot===b.pivot&&same(a.cursor,b.cursor)&&equal(a.ids,b.ids))
}
export const sphereDefaults=()=>({factor:'1'})
export function sphereFactor(draft){
 if(typeof draft?.factor!=='string'||!/^\+?(?:\d+(?:\.\d*)?|\.\d+)$/.test(draft.factor.trim()))return null
 const n=Number(draft.factor)
 return Number.isFinite(n)&&n>0&&n<=1?n:null
}
export function sphereDraftValid(scope,draft){
 const factor=sphereFactor(draft)
 if(factor===null||!scope)return false
 const average=scope.radii.reduce((s,x)=>s+x,0)/scope.radii.length
 const target=scope.mesh.vertices.map((p,i)=>p.map((v,j)=>v+(v-scope.center[j])*(average/scope.radii[i]-1)*factor))
 return convex(scope.mesh,target,scope.center,scope.eps)&&target.some((v,i)=>len(sub(v,scope.mesh.vertices[i]))>scope.eps)
}
export function sphereCommand(scope,live,draft){
 const factor=sphereFactor(draft)
 return sameSphereScope(scope,sphereScope(live))&&sphereDraftValid(scope,draft)?{op:'to_sphere',object:scope.object,data:{mode:'v',ids:[...scope.ids],factor,pivot:scope.pivot,cursor:scope.cursor}}:null
}
export function validSphereReceipt(r,scope,data){
 const m=r?.mesh,p=r?.toSphere
 if(!scope||!m||!p||r.revision!==scope.revision+1||m.name!==scope.object||!equal(r.selected,scope.ids)||
   !equal(p.ids,scope.ids)||p.factor!==data.factor||p.pivot!==data.pivot||!finite(p.center)||
   len(sub(p.center,scope.center))>scope.eps*8||!same(m.edges,scope.mesh.edges)||!same(m.faces,scope.mesh.faces)||!same(m.hidden,scope.mesh.hidden)||
   !Array.isArray(p.vertices)||p.vertices.length!==scope.ids.length||!Array.isArray(m.vertices)||m.vertices.length!==p.vertices.length||
   p.vertices.some((q,i)=>!finite(q)||!finite(m.vertices[i])||len(sub(q,m.vertices[i]))>1e-7))return false
 const average=scope.radii.reduce((a,b)=>a+b,0)/scope.radii.length
 return p.vertices.every((v,i)=>{
   if(!finite(v))return false
   const original=scope.mesh.vertices[i],radial=sub(original,scope.center)
   const expected=original.map((x,j)=>x+radial[j]*(average/scope.radii[i]-1)*data.factor)
   return len(sub(v,expected))<=scope.eps*8
 })&&convex(scope.mesh,p.vertices,scope.center,scope.eps)&&p.vertices.some((p,i)=>len(sub(p,scope.mesh.vertices[i]))>scope.eps/2)
}
