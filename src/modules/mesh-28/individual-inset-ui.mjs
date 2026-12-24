import {
 isolatedQuadEligibility,sameIndividualExtrudeScope,individualExtrudeDelta,validIsolatedQuadProduct
} from '../mesh-27/individual-extrude-ui.mjs'

const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((n,i)=>n===b[i])
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm=p=>Math.hypot(...p)
const unit=p=>{const length=norm(p);return p.map(x=>x/length)}
const fail=reason=>({scope:null,reason})
const box=ps=>[0,1,2].map(j=>[Math.min(...ps.map(p=>p[j])),Math.max(...ps.map(p=>p[j]))])
const disjoint=(a,b,margin)=>a.some(([lo,hi],i)=>hi+margin<b[i][0]||b[i][1]+margin<lo)

// Match the backend's conservative, complete strip proof. Every vertex
// and every edge belongs to 2 or 3 connected coplanar convex quads; only
// an adjacent pair is editable with this new scope.
function adjacentStrip(v,e,f,ids,eps,edgeIndex,edgeFaces){
 const n=f.length
 if(![2,3].includes(n)||v.length!==2*n+2||e.length!==3*n+1||ids.length!==2||
    f.some(p=>p.length!==4)||edgeFaces.some(i=>i!==1&&i!==2)||new Set(f.flat()).size!==v.length)return false
 const normals=[]
 for(const p of f){
   const q=p.map(i=>v[i]),a=sub(q[1],q[0]),b=sub(q[2],q[0]),c=sub(q[3],q[0])
   const raw=cross(a,b).map((x,j)=>x+cross(b,c)[j])
   if(norm(raw)<=eps*eps)return false
   const normal=unit(raw)
   if(q.some(x=>Math.abs(dot(normal,sub(x,q[0])))>eps))return false
   for(let j=0;j<4;j++){
     const edge=sub(q[(j+1)%4],q[j])
     if(norm(edge)<=eps||q.some((x,k)=>k!==j&&k!==(j+1)%4&&dot(sub(x,q[j]),cross(normal,unit(edge)))<=eps))return false
   }
   normals.push(normal)
 }
 if(normals.some(x=>dot(x,normals[0])<.99999)||v.some(x=>Math.abs(dot(sub(x,v[f[0][0]]),normals[0]))>eps))return false
 let pairs=0,chosen=false
 for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){
   const fa=f[a],fb=f[b],shared=fa.filter(x=>fb.includes(x))
   if(!shared.length){
     if(!disjoint(box(fa.map(i=>v[i])),box(fb.map(i=>v[i])),2*eps))return false
     continue
   }
   if(shared.length!==2)return false
   const k=fa.findIndex((u,i)=>shared.includes(u)&&shared.includes(fa[(i+1)%4]))
   if(k<0)return false
   const u=fa[k],w=fa[(k+1)%4],q=fb.indexOf(w)
   if(fb[(q+1)%4]!==u||edgeFaces[edgeIndex.get(Math.min(u,w)+':'+Math.max(u,w))]!==2)return false
   const inward=cross(normals[a],unit(sub(v[w],v[u])))
   if(fb.some(i=>!shared.includes(i)&&dot(sub(v[i],v[u]),inward)>=-eps))return false
   pairs++
   if(ids.includes(a)&&ids.includes(b))chosen=true
 }
 return chosen&&pairs===n-1
}

export function individualInsetEligibility(s){
 const result=isolatedQuadEligibility(s,{blockKey:'individualInsetBlock',operation:'内插各个面',
   defaultAction:'普通面内插 I',edgeFraction:.25,adjacentScope:adjacentStrip})
 if(!result.scope||result.scope.adjacent)return result
 const scope=result.scope,boxes=[]
 // Inset never extends beyond the original outer rim within this scope.
 // Hence only the original boxes are used here, never a generated preview.
 for(const c of scope.components){
   const bound=box(c.ids.map(i=>scope.mesh.vertices[i]))
   if([...boxes,...scope.unrelated].some(other=>!disjoint(bound,other,2*scope.eps)))
     return fail('所选面与其他几何的包围盒无法可靠分离；请改变选区。')
   boxes.push(bound)
 }
 return result
}

export function sameIndividualInsetScope(a,b){return sameIndividualExtrudeScope(a,b)}
export function individualInsetDelta(scope){return individualExtrudeDelta(scope)}
export function individualInsetDefaults(scope){
 const d=Math.min(.25,scope.maxDistance/2)
 const midpoint=scope.minDistance+(scope.maxDistance-scope.minDistance)/2
 return {thickness:String(d>scope.minDistance?d:midpoint>scope.minDistance?midpoint:scope.maxDistance),
   even:true,interpolate:true}
}
export function individualInsetReason(scope,draft){
 const value=draft?.thickness
 if(!scope||typeof value!=='string'||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value))
   return '请输入有效的局部内插厚度。'
 const thickness=Number(value)
 if(!Number.isFinite(thickness)||thickness<=scope.minDistance||thickness>scope.maxDistance)
   return '局部厚度必须为正、超过精度下限，且不超过所选最短边的 1/4 与 1000 的较小值。'
 if(typeof draft.even!=='boolean'||typeof draft.interpolate!=='boolean')return '操作选项无效，请重新打开。'
 if(individualInsetDelta(scope).some((n,i)=>scope.count[i]+n>30000))return '预计超过网格上限。'
 return null
}
export function individualInsetParameters(scope,draft){
 return individualInsetReason(scope,draft)?null:{
   mode:'f',ids:[...scope.sourceFaces],thickness:Number(draft.thickness),even:draft.even,interpolate:draft.interpolate}
}
export function individualInsetCommand(scope,state,draft){
 if(!sameIndividualInsetScope(scope,individualInsetEligibility(state).scope))return null
 const data=individualInsetParameters(scope,draft)
 return data?{op:'inset_individual_faces',object:scope.object,revision:scope.revision,data}:null
}

export function validIndividualInsetReceipt(reply,scope,data){
 const m=reply?.mesh,r=reply?.individualInset
 if(!m||!r||!scope||!data||reply.revision!==scope.revision+1||m.name!==scope.object||data.mode!=='f'||
   !same(data.ids,scope.sourceFaces)||!same(r.sourceFaces,scope.sourceFaces)||r.thickness!==data.thickness||
   r.even!==data.even||r.interpolate!==data.interpolate||
   !individualInsetParameters(scope,{...data,thickness:String(data.thickness)}))return false
 // Recognize original/native correspondence, not a JS geometry change.
 // Even Offset measures perpendicular distances from both incident edges;
 // otherwise native Blender moves by thickness along the angle bisector.
 return validIsolatedQuadProduct(reply,scope,r,(point,original,c,j)=>{
   const vs=scope.mesh.vertices,d=sub(point,original)
   const insideBefore=cross(c.normal,unit(sub(original,vs[c.ids[(j+3)%4]])))
   const insideAfter=cross(c.normal,unit(sub(vs[c.ids[(j+1)%4]],original)))
   const margin=8*scope.eps+data.thickness*2e-6
   if(Math.abs(dot(d,c.normal))>margin)return false
   // Also require the complete cap to be strictly inside the source quad.
   if(c.ids.some((i,k)=>dot(sub(point,vs[i]),cross(c.normal,unit(sub(vs[c.ids[(k+1)%4]],vs[i]))))<=scope.eps))
     return false
   if(data.even)return [insideBefore,insideAfter].every(normal=>Math.abs(dot(d,normal)-data.thickness)<=margin)
   const bisector=unit(insideBefore.map((n,i)=>n+insideAfter[i]))
   return norm(sub(d,bisector.map(n=>n*data.thickness)))<=margin
 })
}
