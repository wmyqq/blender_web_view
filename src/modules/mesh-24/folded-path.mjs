/** Research only. Screen straight, physical path folded. */
import {knifeFoldedFaceShape as knifeFaceShape,knifeFoldedAnchorAt as knifeAnchorAt,knifeEdgeFactor,KNIFE_MIN_FACTOR} from '../mesh-21/knife-projection.mjs'
import {knifePathOutsideVisible} from '../mesh-22/knife-path-proof.mjs'
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const cross2=(a,b)=>a[0]*b[1]-a[1]*b[0]
const xy=p=>p.slice(0,2).map(v=>v/p[3])
const id=n=>Number.isSafeInteger(n)&&n>=0
const key=(a,b)=>a<b?a+':'+b:b+':'+a
const no=reason=>({result:null,reason})
const yes=result=>({result,reason:null})
const len=v=>Math.hypot(...v)
const TOL=2e-7
const cache=new WeakMap()
function topology(view){
  if(cache.has(view))return cache.get(view)
  const byEdge=new Map()
  let corners=0
  for(const [face,cycle] of view.mesh.faces.entries()){
    if(!Array.isArray(cycle)||(corners+=cycle.length)>32768)return null
    for(let i=0;i<cycle.length;i++){
      const a=cycle[i],b=cycle[(i+1)%cycle.length],e=view.edgeIds.get(key(a,b))
      if(!id(e))continue
      if(!byEdge.has(e))byEdge.set(e,[])
      byEdge.get(e).push({face,a,b})
    }
  }
  cache.set(view,byEdge);return byEdge
}
function edgeAnchor(view,face,e,a,b,t){
  if(a>b){[a,b]=[b,a];t=1-t}
  return {face,wire:{e,from:a,t},ends:[a,b],
    local:mix(view.mesh.vertices[a],view.mesh.vertices[b],t),
    clip:mix(view.clip[a],view.clip[b],t)}
}
function terminal(view,p){
  const shape=knifeFaceShape(view,p?.face),w=p?.wire
  if(!shape||!w)return null
  if(Object.keys(w).length===1&&id(w.v)&&shape.ids.includes(w.v))
    return {face:p.face,wire:{v:w.v},ends:[w.v],local:view.mesh.vertices[w.v],clip:view.clip[w.v]}
  if(Object.keys(w).length!==3||!id(w.e)||!id(w.from)||typeof w.t!=='number'||!(w.t>=KNIFE_MIN_FACTOR&&w.t<=1-KNIFE_MIN_FACTOR))return null
  const b=shape.boundary.find(e=>e.e===w.e&&e.ends.includes(w.from))
  return b?edgeAnchor(view,p.face,w.e,w.from,b.ends.find(v=>v!==w.from),w.t):null
}
function midpointInside(shape,a,b){
  const d=sub(b.local,a.local),m=mix(a.local,b.local,.5)
  return dot(d,d)>shape.eps&&shape.boundary.every(e=>dot(cross(e.dir,sub(m,e.from)),shape.unit)>shape.eps)
}
function projectedInterior(view,shape,p){
  const v=shape.ids.map(i=>xy(view.clip[i]))
  let sign=0
  for(let i=0;i<v.length;i++){
    const a=v[i],b=v[(i+1)%v.length],d=sub(b,a)
    const s=cross2(d,sub(p,a))
    if(Math.abs(s)<=1e-10||sign&&Math.sign(s)!==sign)return false
    sign=Math.sign(s)
  }
  return true
}
function outwardOwners(byEdge,e,face,view){
  const owners=byEdge.get(e)??[]
  if(owners.length<1||owners.length>2||owners.filter(r=>r.face===face).length!==1||
      owners.some(r=>view.hidden.f.has(r.face)))return null
  if(owners.length===2&&(owners[0].a!==owners[1].b||owners[0].b!==owners[1].a))return null
  return owners
}

export function traceFoldedPath(view,start,end){
  if(!view?.scene||!view?.clip||!view.mesh)return no('未取得完整投影视图。')
  const a=terminal(view,start),b=terminal(view,end)
  if(!a||!b||a.face===b.face)return no('折面研究需要不同原始面的两个可见边界锚点。')
  const byEdge=topology(view)
  if(!byEdge)return no('原始边拓扑超预算。')
  for(const p of [a,b])if(p.wire.e!==undefined&&!outwardOwners(byEdge,p.wire.e,p.face,view))
    return no('端点边隐藏、非流形或方向不一致。')
  const x=xy(a.clip),y=xy(b.clip),d=sub(y,x),d2=dot(d,d),dlen=Math.sqrt(d2)
  if(dlen<=1e-8)return no('投影切线过短。')
  const screenU=p=>dot(sub(p,x),d)/d2
  const screenV=p=>cross2(d,sub(p,x))/dlen
  const faces=[],points=[a],crossings=[],used=new Set(),directions=[]
  let face=a.face,enter=a,prior=0,previousShape=null
  while(faces.length<8){
    if(faces.includes(face))return no('重复经过原始面。')
    const shape=knifeFaceShape(view,face)
    if(!shape)return no('原始面不可见、被裁剪或不是严格凸平面。')
    if(previousShape&&dot(previousShape.unit,shape.unit)<.5-TOL)
      return no('相邻折面夹角超过60度。')
    const hits=[]
    for(const edge of shape.boundary){
      const [i,j]=edge.ends,p=xy(view.clip[i]),q=xy(view.clip[j]),
        s=screenU(p),t=screenU(q),v=screenV(p),w=screenV(q)
      const nearP=Math.abs(v)<=TOL,nearQ=Math.abs(w)<=TOL
      if(nearP&&nearQ&&Math.min(s,t)<1-TOL&&Math.max(s,t)>TOL)
        return no('屏幕切线和原始投影边重合。')
      if(nearP&&s>TOL&&s<1-TOL||nearQ&&t>TOL&&t<1-TOL)
        return no('屏幕切线经过或接近内部顶点。')
      if(!nearP&&!nearQ&&(v<0)!==(w<0)){
        const linear=v/(v-w),u=s+(t-s)*linear
        if(u>prior+TOL&&u<1-TOL)hits.push({edge,u,linear})
      }
    }
    let exit,next=null,progress
    if(face===b.face){
      if(hits.length)return no('终点面在终点前已有出边。')
      exit=b;progress=1
    }else{
      if(hits.length!==1)return no('屏幕弦没有唯一连续的共享出边。')
      const {edge,u,linear}=hits[0],[i,j]=edge.ends
      const t=knifeEdgeFactor(linear,view.clip[i][3],view.clip[j][3])
      if(used.has(edge.e)||!(t>=KNIFE_MIN_FACTOR&&t<=1-KNIFE_MIN_FACTOR))
        return no('共享切点重复或太靠近边端。')
      const owners=outwardOwners(byEdge,edge.e,face,view)
      if(owners?.length!==2)return no('共享出边不是唯一真实连续边。')
      next=owners.find(r=>r.face!==face)?.face
      const nextShape=knifeFaceShape(view,next)
      const own=new Set(shape.boundary.map(r=>r.e))
      if(!nextShape||nextShape.boundary.filter(e=>own.has(e.e)).length!==1)
        return no('相邻面不可核验或共用多条边。')
      exit=edgeAnchor(view,face,edge.e,i,j,t);progress=u
      const projected=xy(exit.clip)
      if(Math.abs(screenU(projected)-u)>2e-8||Math.abs(screenV(projected))>2e-8)
        return no('透视局部交点无法重投影到屏幕弦。')
      used.add(edge.e)
      crossings.push({point:exit.wire,local:exit.local,clip:exit.clip,screenProgress:u,screenEdgeFactor:i<j?linear:1-linear,
        fromFace:face,toFace:next})
    }
    if(!midpointInside(shape,enter,exit)||!projectedInterior(view,shape,mix(x,y,(prior+progress)/2)))
      return no('原始和投影内段均须严格穿过同一面。')
    // Never exclude the whole visited route. A different visited face
    // remains a possible occluder on this segment.
    const incoming={...enter,face}
    if(!knifePathOutsideVisible(view,incoming,exit,new Set([face])))
      return no('折面区段被遮挡或深度不明确。')
    const dir=sub(exit.local,enter.local),magnitude=len(dir)
    if(!magnitude)return no('截段退化。')
    directions.push(dir.map(v=>v/magnitude))
    faces.push(face);points.push(exit)
    if(face===b.face){
      for(const terminal of [a,b])for(const f of faces)if(f!==terminal.face&&
        (terminal.wire.v!==undefined?view.mesh.faces[f].includes(terminal.wire.v):
         byEdge.get(terminal.wire.e)?.some(o=>o.face===f)))
        return no('首末端必须在路径外边界。')
      const split=points.filter(p=>p.wire.e!==undefined).map(p=>p.wire.e)
      if(new Set(split).size!==split.length)return no('不能重复分割同一原始边。')
      const external=[a,b].flatMap(terminal=>terminal.wire.e===undefined?[]:
        (byEdge.get(terminal.wire.e)??[]).filter(o=>!faces.includes(o.face)).map(o=>o.face))
      if(new Set(external).size!==external.length)return no('两端不能共同改变同一个路径外邻面。')
      const whole=sub(b.local,a.local),l=len(whole)
      if(!l||directions.some(dir=>dot(dir,whole.map(v=>v/l))<=2e-6)||
        directions.some((dir,i)=>i>0&&dot(dir,directions[i-1])<=2e-6))
        return no('折线物理方向回退或转折达到90度。')
      return yes({faces,points:points.map(p=>p.wire),crossings,local:points.map(p=>p.local)})
    }
    previousShape=shape;face=next;enter=exit;prior=progress
  }
  return no('折面路径超过8个原始面。')
}
export function foldedKnifeAt(view,p,q){
  const a=knifeAnchorAt(view,p),b=knifeAnchorAt(view,q)
  return a.reason?no(a.reason):b.reason?no(b.reason):traceFoldedPath(view,a.value,b.value)
}
