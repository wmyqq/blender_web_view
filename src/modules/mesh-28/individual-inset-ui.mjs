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

export function individualInsetEligibility(s){
 const result=isolatedQuadEligibility(s,{blockKey:'individualInsetBlock',operation:'内插各个面',
   defaultAction:'普通面内插 I',edgeFraction:.25})
 if(!result.scope)return result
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
