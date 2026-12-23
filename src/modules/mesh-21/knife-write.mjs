/** Browser request guard; native worker separately verifies the original topology. */
import {KNIFE_MIN_FACTOR} from './knife-projection.mjs'
const id=n=>Number.isSafeInteger(n)&&n>=0
const xyz=n=>Array.isArray(n)&&n.length===3&&n.every(id)
const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&
  Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k))
function validPoint(x){
  return exact(x,['v'])&&id(x.v)||exact(x,['e','from','t'])&&id(x.e)&&id(x.from)&&
    typeof x.t==='number'&&x.t>=KNIFE_MIN_FACTOR&&x.t<=1-KNIFE_MIN_FACTOR
}
export function knifeContextBlock(scene,object,wireOperand){
  if(wireOperand)return '当前有只显示线框的布尔对象，不能核验遮挡。'
  if(!Array.isArray(scene?.objects)||!Array.isArray(scene?.context))return '尚未取得可见遮挡网格。'
  const known=new Set(scene.context.filter(o=>o.kind==='MESH'&&Array.isArray(o.tri)).map(o=>o.name))
  if(scene.objects.some(o=>o.name!==object&&!o.hidden&&
    (o.kind==='MESH'?!known.has(o.name):!['CAMERA','LIGHT','EMPTY'].includes(o.kind))))
    return '有可见场景对象未提供可核验的遮挡网格，未开始切割。'
  return null
}
export function captureKnifeScope(s){
  if(s?.enabled!==true||!id(s.epoch)||!id(s.revision)||typeof s.object!=='string'||s.object.length<1||
     !xyz(s.mesh?.count)||s.mesh.name!==s.object||s.mesh.knifeBlock!==null||
     !Array.isArray(s.mesh.vertices)||!Array.isArray(s.mesh.edges)||!Array.isArray(s.mesh.faces)||
     [s.mesh.vertices.length,s.mesh.edges.length,s.mesh.faces.length].some((n,i)=>n!==s.mesh.count[i]))
    return null
  return Object.freeze({object:s.object,epoch:s.epoch,revision:s.revision,mesh:s.mesh,count:Object.freeze([...s.mesh.count])})
}
const same=(a,b)=>a&&b&&a.object===b.object&&a.epoch===b.epoch&&a.revision===b.revision&&a.mesh===b.mesh
export function knifeCommand(scope,live,data){
  const current=captureKnifeScope(live)
  if(!same(scope,current)||!exact(data,['face','points'])||!id(data.face)||data.face>=scope.count[2]||
     !Array.isArray(data.points)||data.points.length!==2||!data.points.every(validPoint))return null
  const face=scope.mesh.faces[data.face]
  if(!Array.isArray(face)||face.length<4||face.length>32)return null
  for(const p of data.points){
    if(p.v!==undefined){if(p.v>=scope.count[0]||!face.includes(p.v))return null;continue}
    const edge=scope.mesh.edges[p.e]
    if(p.e>=scope.count[1]||!Array.isArray(edge)||edge.length!==2||!edge.includes(p.from)||
      !edge.every(v=>id(v)&&v<scope.count[0])||edge[0]===edge[1]||
      !face.some((v,i)=>edge.includes(v)&&edge.includes(face[(i+1)%face.length])&&v!==face[(i+1)%face.length]))
      return null
  }
  return {op:'knife_segment',object:scope.object,revision:scope.revision,data}
}
export function validKnifeReceipt(reply,scope,data){
  const m=reply?.mesh,r=reply?.knifeResult
  if(!scope||!data?.points||!m||!r||m.name!==scope.object||reply.revision!==scope.revision+1||
     !xyz(m.count)||!Array.isArray(m.edges)||!Array.isArray(m.faces)||!Array.isArray(m.vertices)||
     [m.vertices.length,m.edges.length,m.faces.length].some((n,i)=>n!==m.count[i]))return false
  const extra=data.points.filter(p=>p.e!==undefined).length
  if(m.count.some((n,i)=>n!==scope.count[i]+[extra,extra+1,1][i]))return false
  const pair=(a,limit)=>Array.isArray(a)&&a.length===2&&a[0]!==a[1]&&a.every(x=>id(x)&&x<limit)
  if(!id(r.edge)||r.edge>=m.count[1]||reply.selected?.length!==1||reply.selected[0]!==r.edge||
     !pair(r.vertices,m.count[0])||!pair(r.faces,m.count[2]))return false
  const edge=m.edges[r.edge]
  return pair(edge,m.count[0])&&edge.every(i=>r.vertices.includes(i))&&r.faces.every(f=>{
    const cycle=m.faces[f]
    return Array.isArray(cycle)&&cycle.some((v,i)=>edge.includes(v)&&edge.includes(cycle[(i+1)%cycle.length])&&v!==cycle[(i+1)%cycle.length])
  })
}
