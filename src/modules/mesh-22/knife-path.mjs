/**
 * MESH22 research: a single plane, single straight visible chord, a path
 * through 2–8 original faces. Never trust a screen-only crossing or send
 * browser-computed intermediate t to the worker.
 */
import {KNIFE_MIN_FACTOR,knifeAnchorAt,knifeChord,knifeFaceShape} from '../mesh-21/knife-projection.mjs'
import {knifePathOutsideVisible} from './knife-path-proof.mjs'

export const KNIFE_PATH_MAX_FACES=8
export const KNIFE_PATH_MAX_CORNERS=32_768
const distance=v=>Math.hypot(...v)
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0)
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const ndc=p=>p.slice(0,2).map(x=>x/p[3])
const count=n=>Number.isSafeInteger(n)&&n>=0
const finite=(xs,n)=>Array.isArray(xs)&&xs.length===n&&xs.every(Number.isFinite)
const key=(a,b)=>a<b?a+':'+b:b+':'+a
const no=reason=>({result:null,reason})
const yes=result=>({result,reason:null})
const cache=new WeakMap()

function adjacency(view){
  if(cache.has(view))return cache.get(view)
  const edges=new Map()
  let corners=0
  for(let i=0;i<view.mesh.faces.length;i++){
    const cycle=view.mesh.faces[i]
    if(!Array.isArray(cycle)||cycle.length<3||(corners+=cycle.length)>KNIFE_PATH_MAX_CORNERS){
      cache.set(view,null);return null
    }
    for(let k=0;k<cycle.length;k++){
      const from=cycle[k],to=cycle[(k+1)%cycle.length]
      if(!count(from)||!count(to)||from===to||from>=view.mesh.vertices.length||to>=view.mesh.vertices.length){
        cache.set(view,null);return null
      }
      const e=view.edgeIds.get(key(from,to))
      if(!count(e))continue // duplicate raw edge cannot be used to certify a crossing
      if(!edges.has(e))edges.set(e,[])
      edges.get(e).push({face:i,from,to})
    }
  }
  cache.set(view,edges)
  return edges
}
function canonicalEdge(view,face,e,a,b,t){
  const [from,to]=a<b?[a,b]:[b,a]
  const fraction=a===from?t:1-t
  return {face,wire:{e,from,t:fraction},ends:[from,to],
    local:mix(view.mesh.vertices[from],view.mesh.vertices[to],fraction),
    clip:mix(view.clip[from],view.clip[to],fraction)}
}
function validatedAnchor(view,recent){
  if(!recent||!count(recent.face)||!recent.wire)return null
  const shape=knifeFaceShape(view,recent.face)
  if(!shape)return null
  const {face,wire}=recent
  if(Object.keys(wire).length===1&&count(wire.v)&&shape.ids.includes(wire.v))
    return {face,wire:{v:wire.v},local:view.mesh.vertices[wire.v],clip:view.clip[wire.v],ends:[wire.v]}
  if(Object.keys(wire).length!==3||!count(wire.e)||!count(wire.from)||typeof wire.t!=='number'||
    !(wire.t>=KNIFE_MIN_FACTOR&&wire.t<=1-KNIFE_MIN_FACTOR))return null
  const edge=shape.boundary.find(e=>e.e===wire.e&&e.ends.includes(wire.from))
  if(!edge)return null
  const other=edge.ends.find(v=>v!==wire.from)
  return canonicalEdge(view,face,wire.e,wire.from,other,wire.t)
}
function monotoneScreenPoint(a,b,p,tol=2e-8){
  const x=ndc(a.clip),y=ndc(b.clip),z=ndc(p.clip)
  const d=sub(y,x),r=sub(z,x),d2=dot(d,d)
  if(d2<1e-16)return null
  const s=dot(d,r)/d2
  const signed=d[0]*r[1]-d[1]*r[0]
  return Math.abs(signed)<=tol*Math.sqrt(d2)?s:null
}
function addPoint(face,point){
  return {...point,face}
}
// Boundary midpoint must be inside the ORIGINAL face; a screen point
// coinciding with a projected overlapping polygon is not topology proof.
function interior(shape,p){
  return shape.boundary.every(e=>dot(cross(e.dir,sub(p,e.from)),shape.unit)>shape.eps)
}

export function traceKnifePath(view,start,end){
  if(!view?.mesh||!Array.isArray(view.clip)||!Array.isArray(view.scene))return no('尚未取得可核验的原始视图。')
  const a=validatedAnchor(view,start),b=validatedAnchor(view,end)
  if(!a||!b||a.face===b.face)return no('多面切割需要两个不同原始面的有效边界锚点。')
  const segments=adjacency(view)
  if(!segments)return no('原始面边界超过研究上限或无法建立唯一连续关系。')
  for(const terminal of [a,b])if(terminal.wire.e!==undefined){
    const neighbors=segments.get(terminal.wire.e)
    if(!neighbors||neighbors.length>2||neighbors.filter(x=>x.face===terminal.face).length!==1||
       neighbors.some(x=>view.hidden.f.has(x.face))||
       neighbors.length===2&&(neighbors[0].from!==neighbors[1].to||neighbors[0].to!==neighbors[1].from))
      return no('外边界锚点相邻面隐藏、非流形或朝向不一致。')
  }
  const delta=sub(b.local,a.local),length=distance(delta),seed=knifeFaceShape(view,a.face)
  if(!Number.isFinite(length)||length<=1e-12)return no('两个端点重合或距离不可用。')
  const u=delta.map(n=>n/length),v=cross(seed.unit,u)
  const rootScale=Math.max(length,...seed.ids.map(i=>distance(sub(view.mesh.vertices[i],a.local))))
  if(Math.abs(dot(delta,seed.unit))>rootScale*2e-6||distance(v)<1-2e-7)
    return no('两个端点不在同一个原始平面。')
  const progressEps=length*2e-7
  const axis=p=>{
    const d=sub(p,a.local)
    return [dot(d,u),dot(d,v)]
  }
  const proofParts=[],pieces=[],crossings=[],faces=[]
  const usedEdges=new Set()
  let face=a.face,enter=a,prior=0,priorSample=0
  while(faces.length<KNIFE_PATH_MAX_FACES){
    if(faces.includes(face))return no('切线路径重复经过同一个面。')
    const shape=knifeFaceShape(view,face)
    if(!shape)return no('路径含隐藏、非平面、非凸或边界无法核验的原始面。')
    const coords=shape.ids.map(i=>sub(view.mesh.vertices[i],a.local))
    const tol=Math.max(rootScale,...coords.map(distance))*2e-6
    if(dot(shape.unit,seed.unit)<1-2e-7||coords.some(p=>Math.abs(dot(p,seed.unit))>tol))
      return no('路径面不在同一平面，或面朝向不一致。')
    const atEnd=face===b.face
    const intersections=[]
    for(const boundary of shape.boundary){
      const [i,j]=boundary.ends,[s0,y0]=axis(view.mesh.vertices[i]),[s1,y1]=axis(view.mesh.vertices[j])
      const near0=Math.abs(y0)<=tol,near1=Math.abs(y1)<=tol
      if(near0&&near1&&Math.min(s0,s1)<length-progressEps&&Math.max(s0,s1)>progressEps)
        return no('切线与原始边重合或太近。')
      if((near0&&s0>progressEps&&s0<length-progressEps)||(near1&&s1>progressEps&&s1<length-progressEps))
        return no('切线经过原始顶点或离顶点太近。')
      if(!near0&&!near1&&(y0<0)!==(y1<0)){
        const t=y0/(y0-y1),s=s0+(s1-s0)*t
        if(s>prior+progressEps&&s<length-progressEps)intersections.push({boundary,s,t})
      }
    }
    faces.push(face)
    if(atEnd){
      if(intersections.length||!interior(shape,mix(enter.local,b.local,.5)))
        return no('切线无法连续穿到终点面的内部。')
      proofParts.push([addPoint(face,enter),b])
      pieces.push({face,from:enter.local,to:b.local})
      if(faces.length<2)return no('路径没有穿过至少两个原始面。')
      for(const terminal of [a,b]){
        for(const f of faces)if(f!==terminal.face){
          if(terminal.wire.v!==undefined&&view.mesh.faces[f].includes(terminal.wire.v)||
             terminal.wire.e!==undefined&&segments.get(terminal.wire.e)?.some(x=>x.face===f))
            return no('两个端点必须落在路径外边界，不能接触路径中的其他面。')
        }
      }
      const routeFaces=new Set(faces)
      // Every path segment lies on this one 3D line. Checking all outside
      // surfaces once still includes the internal edge crossings.
      if(!knifePathOutsideVisible(view,a,b,routeFaces))return no('候选切线或端点被路径外的可见面遮挡，或深度不明确。')
      const routeView={...view,scene:view.scene.filter(entry=>routeFaces.has(entry.face))}
      for(const [s,t] of proofParts){
        const proof=knifeChord(routeView,s,t)
        if(proof.reason)return no(proof.reason)
      }
      return yes({faces,points:[a.wire,b.wire],crossings,pieces})
    }
    if(intersections.length!==1)return no('无法在当前原始面上找到唯一向前的出边。')
    const {boundary,s,t}=intersections[0],e=boundary.e
    if(usedEdges.has(e)||!(t>=KNIFE_MIN_FACTOR&&t<=1-KNIFE_MIN_FACTOR))
      return no('共享边切点重复或太靠近原始边端。')
    const owners=segments.get(e)
    if(owners?.length!==2||owners[0].face===owners[1].face)
      return no('路径遇到开放、非流形或不能唯一确认的共享边。')
    const before=owners.find(row=>row.face===face),after=owners.find(row=>row.face!==face)
    if(!before||!after||before.from!==after.to||before.to!==after.from||
       view.hidden.f.has(after.face)||view.hidden.e.has(e))
      return no('共享边隐藏，或相邻原始面朝向不一致。')
    const currentIds=new Set(shape.boundary.map(edge=>edge.e))
    const nextShape=knifeFaceShape(view,after.face)
    if(!nextShape||nextShape.boundary.filter(edge=>currentIds.has(edge.e)).length!==1)
      return no('相邻路径面必须恰好共有一条真实原始边。')
    const crossing=canonicalEdge(view,face,e,...boundary.ends,t)
    if(!interior(shape,mix(enter.local,crossing.local,.5)))
      return no('候选段未从原始面内部穿过。')
    const sample=monotoneScreenPoint(a,b,crossing)
    if(sample===null||!(sample>priorSample+1e-8&&sample<1-1e-8))
      return no('透视交点顺序不能唯一确认。')
    proofParts.push([addPoint(face,enter),crossing])
    pieces.push({face,from:enter.local,to:crossing.local})
    crossings.push({fromFace:face,toFace:after.face,point:crossing.wire,local:crossing.local,
      clip:crossing.clip,progress:s/length,screenProgress:sample})
    usedEdges.add(e)
    face=after.face;enter=crossing;prior=s;priorSample=sample
  }
  return no('多面切割超过 8 个连续原始面的研究上限。')
}
export function knifePathAt(view,a,b){
  if(!view?.mesh||!Array.isArray(view.clip)||!Array.isArray(view.scene))return no('尚未取得可核验的原始视图。')
  const first=knifeAnchorAt(view,a),last=knifeAnchorAt(view,b)
  return first.reason?no(first.reason):last.reason?no(last.reason):traceKnifePath(view,first.value,last.value)
}
