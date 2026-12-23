import {chordDepth} from './knife-chord-depth.mjs'

export const KNIFE_TRI_LIMIT=8192
export const KNIFE_MIN_FACTOR=.015
const EPS=1e-10, DEPTH=2e-7
const count=x=>Number.isSafeInteger(x)&&x>=0
const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0)
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const key=(a,b)=>a<b?a+':'+b:b+':'+a
const side=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
const planes=[p=>p[3]+p[0],p=>p[3]-p[0],p=>p[3]+p[1],p=>p[3]-p[1],p=>p[3]+p[2],p=>p[3]-p[2]]
const inClip=p=>vector(p,4)&&p[3]>EPS&&planes.every(f=>f(p)>=0)
const ndc=p=>p.slice(0,3).map(x=>x/p[3])
const denial=reason=>({value:null,reason})
const pass=value=>({value,reason:null})
function homogeneousClip(poly){
  if(!poly.every(p=>vector(p,4)))return null
  for(const plane of planes){
    const out=[]
    if(!poly.length)return out
    let prev=poly.at(-1),d=plane(prev)
    for(const v of poly){
      const dt=plane(v)
      if((d>=0)!==(dt>=0))out.push(mix(prev,v,d/(d-dt)))
      if(dt>=0)out.push(v)
      prev=v;d=dt
    }
    poly=out
  }
  return poly.every(p=>vector(p,4)&&p[3]>EPS)?poly:null
}
function projectedEntry(raw,face){
  const clip=homogeneousClip(raw)
  if(clip===null)return null
  if(clip.length<3)return {face,raw,bounds:null,pieces:[]}
  const p=clip.map(ndc)
  const [x,y]=[0,1].map(i=>p.map(v=>v[i]))
  const bounds=[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]
  const pieces=p.slice(1,-1).map((v,i)=>[p[0],v,p[i+2]])
  return {face,raw,bounds,pieces}
}
function faceShape(mesh,index,view,minSides=4){
  const ids=mesh.faces[index]
  if(!Array.isArray(ids)||ids.length<minSides||ids.length>32||new Set(ids).size!==ids.length||
    view.hidden.f.has(index)||ids.some(i=>view.hidden.v.has(i)||!inClip(view.clip[i])))return null
  const vertices=ids.map(i=>mesh.vertices[i])
  if(!vertices.every(p=>vector(p,3)))return null
  const q=vertices.map(v=>sub(v,vertices[0])), radius=Math.max(...q.map(p=>Math.hypot(...p)))
  const eps=radius*radius*2e-7
  if(!Number.isFinite(radius)||radius<=0)return null
  const normal=q.map((a,i)=>cross(a,q[(i+1)%q.length])).reduce((z,c)=>z.map((v,j)=>v+c[j]),[0,0,0])
  const length=Math.hypot(...normal)
  if(length<=eps)return null
  const unit=normal.map(v=>v/length)
  if(q.some(v=>Math.abs(dot(v,unit))>radius*2e-6))return null
  const boundary=ids.map((id,i)=>{
    const j=(i+1)%ids.length,b=ids[j],e=view.edgeIds.get(key(id,b))
    if(!count(e)||view.hidden.e.has(e))return null
    const from=vertices[i],dir=sub(vertices[j],from)
    if(dot(dir,dir)<=eps||vertices.some((v,k)=>k!==i&&k!==j&&dot(cross(dir,sub(v,from)),unit)<=eps))return null
    return {from,dir,ends:[id,b],e}
  })
  return boundary.includes(null)?null:{index,ids,boundary,eps,unit}
}

export function prepareKnifeProjection({mesh,clip,sourceTriangles,contextTriangles,width,height}){
  if(!mesh||!Array.isArray(mesh.vertices)||!Array.isArray(mesh.edges)||!Array.isArray(mesh.faces)||
    !Array.isArray(clip)||clip.length!==mesh.vertices.length||!Array.isArray(sourceTriangles)||!sourceTriangles.length||
    !Array.isArray(contextTriangles)||!Number.isFinite(width)||width<1||!Number.isFinite(height)||height<1)
    return denial('未取得可用的原始网格或视图。')
  if(sourceTriangles.length+contextTriangles.length>KNIFE_TRI_LIMIT)
    return denial('视图的三角面超出单面切割的深度检查上限（8192）。')
  const hidden=Object.fromEntries(['v','e','f'].map(k=>[k,new Set(mesh.hidden?.[k]??[])]))
  const edgeIds=new Map()
  for(let i=0;i<mesh.edges.length;i++){
    const pair=mesh.edges[i]
    if(!Array.isArray(pair)||pair.length!==2||!pair.every(v=>count(v)&&v<mesh.vertices.length)||pair[0]===pair[1])
      return denial('原始边不可用。')
    const k=key(...pair)
    edgeIds.set(k,edgeIds.has(k)?-1:i)
  }
  const scene=[],faceVertices=new Map()
  for(const tri of sourceTriangles){
    if(!Array.isArray(tri)||tri.length!==4||!count(tri[3])||!Array.isArray(mesh.faces[tri[3]]))
      return denial('原始面与显示三角的对应关系不可核验。')
    if(!faceVertices.has(tri[3]))faceVertices.set(tri[3],new Set(mesh.faces[tri[3]]))
    if(!tri.slice(0,3).every(v=>count(v)&&faceVertices.get(tri[3]).has(v)&&vector(clip[v],4)))
      return denial('原始面与显示三角的对应关系不可核验。')
    if(hidden.f.has(tri[3]))continue
    const entry=projectedEntry(tri.slice(0,3).map(v=>clip[v]),tri[3])
    if(!entry)return denial('原始网格超出当前裁剪范围。')
    if(entry.bounds)scene.push(entry)
  }
  for(const tri of contextTriangles){
    if(!Array.isArray(tri)||tri.length!==3)return denial('可见遮挡面不可核验。')
    const entry=projectedEntry(tri,null)
    if(!entry)return denial('可见遮挡面不可核验。')
    if(entry.bounds)scene.push(entry)
  }
  return pass({mesh,clip,scene,width,height,hidden,edgeIds,shapes:new Map()})
}
const contains=([l,b,r,t],p)=>p[0]>=l-EPS&&p[0]<=r+EPS&&p[1]>=b-EPS&&p[1]<=t+EPS
function trianglePoint(t,p){
  const orientation=side(t[0],t[1],t[2])
  if(Math.abs(orientation)<=EPS){
    // Parallel/edge-on slivers are never trusted for a front-face pick.
    return 'grazing'
  }
  const w0=side(t[1],t[2],p)/orientation,w1=side(t[2],t[0],p)/orientation,w2=1-w0-w1
  return Math.min(w0,w1,w2)<-EPS?null:w0*t[0][2]+w1*t[1][2]+w2*t[2][2]
}
function sourceFaceAt(view,p){
  let candidate=null,front=Infinity,context=Infinity,tie=false
  for(const entry of view.scene)if(contains(entry.bounds,p)){
    for(const t of entry.pieces){
      const d=trianglePoint(t,p)
      if(d==='grazing')return denial('该位置的遮挡深度不能可靠确认，请在目标面内侧点选。')
      if(d===null)continue
      if(entry.face===null){context=Math.min(context,d);continue}
      if(d<front-DEPTH){candidate=entry.face;front=d;tie=false}
      else if(entry.face!==candidate&&Math.abs(d-front)<=DEPTH)tie=true
    }
  }
  if(candidate===null)return denial('请在原始面内侧靠近边或顶点点选。')
  if(tie||context<=front+DEPTH)return denial('该面被遮挡或深度不明确，未选点。')
  return pass(candidate)
}
function sameAnchorBoundary(entry,anchor,view){
  if(entry.face===null)return false
  const face=view.mesh.faces[entry.face]
  if(anchor.wire.v!==undefined)return face.includes(anchor.wire.v)
  // Permit exact same-depth ties only on a truly incident face-cycle edge.
  return face.some((v,i)=>(v===anchor.ends[0]&&face[(i+1)%face.length]===anchor.ends[1])||
    (v===anchor.ends[1]&&face[(i+1)%face.length]===anchor.ends[0]))
}
function anchorVisible(view,face,anchor){
  const p=ndc(anchor.clip)
  for(const entry of view.scene)if(entry.face!==face&&contains(entry.bounds,p)){
    const incident=sameAnchorBoundary(entry,anchor,view)
    for(const t of entry.pieces){
      const d=trianglePoint(t,p)
      if(d===null)continue
      if(d==='grazing'){if(!incident)return false;continue}
      if(d<p[2]-DEPTH||!incident&&d<=p[2]+DEPTH)return false
    }
  }
  return true
}
const toPixel=(view,clip)=>[(1+clip[0]/clip[3])*view.width/2,(1-clip[1]/clip[3])*view.height/2]
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function knifeEdgeFactor(screenFactor,w0,w1){
  const a=(1-screenFactor)/w0,b=screenFactor/w1
  return b/(a+b)
}
function snapped(view,shape,p){
  const screen=new Map(shape.ids.map(id=>[id,toPixel(view,view.clip[id])]))
  const vertices=shape.ids.map(v=>({v,d:dist(screen.get(v),p)})).filter(({d})=>d<=10).sort((a,b)=>a.d-b.d)
  if(vertices.length>1&&vertices[1].d-vertices[0].d<.35)return denial('吸附顶点不唯一，请放大后重试。')
  if(vertices.length){
    const {v}=vertices[0]
    return pass({wire:{v},local:view.mesh.vertices[v],clip:view.clip[v],ends:[v]})
  }
  const candidates=[]
  for(const {ends,e} of shape.boundary){
    const [from,to]=ends,[a,b]=[screen.get(from),screen.get(to)],d=sub(b,a),n=dot(d,d)
    if(n<1)continue
    const u=Math.max(0,Math.min(1,dot(sub(p,a),d)/n)),distance=dist(mix(a,b,u),p)
    if(distance<=8)candidates.push({from,to,e,u,distance})
  }
  candidates.sort((a,b)=>a.distance-b.distance)
  if(!candidates.length)return denial('仅可吸附原始面边界：请靠近顶点或边。')
  if(candidates.length>1&&candidates[1].distance-candidates[0].distance<.35)
    return denial('吸附边不唯一，请从原始面的内侧靠近边点选。')
  const {from,to,e,u}=candidates[0],a=view.clip[from],b=view.clip[to]
  const t=knifeEdgeFactor(u,a[3],b[3])
  if(t<KNIFE_MIN_FACTOR||t>1-KNIFE_MIN_FACTOR)
    return denial('切点离边端太近，请直接吸附顶点。')
  return pass({wire:{e,from,t},local:mix(view.mesh.vertices[from],view.mesh.vertices[to],t),
    clip:mix(a,b,t),ends:[from,to]})
}

export {anchorVisible as knifeAnchorVisible}
export function knifeFaceShape(view,index){
  if(!Number.isSafeInteger(index)||index<0||index>=view.mesh.faces.length)return null
  if(!view.shapes.has(index))view.shapes.set(index,faceShape(view.mesh,index,view))
  return view.shapes.get(index)
}
export function knifeFoldedFaceShape(view,index){
  if(!Number.isSafeInteger(index)||index<0||index>=view.mesh.faces.length)return null
  if(!view.foldedShapes)view.foldedShapes=new Map()
  if(!view.foldedShapes.has(index))view.foldedShapes.set(index,faceShape(view.mesh,index,view,3))
  return view.foldedShapes.get(index)
}
export function knifeFoldedAnchorAt(view,p,lockedFace=null){return knifeAnchorAt(view,p,lockedFace,true)}
export function knifeAnchorAt(view,p,lockedFace=null,folded=false){
  if(!vector(p,2)||p[0]<0||p[0]>=view.width||p[1]<0||p[1]>=view.height)
    return denial('切点不在建模视口内。')
  const hit=sourceFaceAt(view,[2*p[0]/view.width-1,1-2*p[1]/view.height])
  if(hit.reason)return hit
  const index=hit.value
  if(lockedFace!==null&&lockedFace!==index)return denial('第二点必须位于同一个原始面。')
  const shape=folded?knifeFoldedFaceShape(view,index):knifeFaceShape(view,index)
  if(!shape)return denial('仅支持完整在视口内、边界可用的 4–32 边严格凸平面。')
  const anchor=snapped(view,shape,p)
  if(anchor.reason)return anchor
  return anchorVisible(view,index,anchor.value)?pass({...anchor.value,face:index}):denial('吸附点被遮挡或深度不明确。')
}
// Filter boxes that can meet the OPEN chord; a clipped axis-aligned
// edge-on neighbor that touches its own anchor is otherwise a false reject.
function overlapsOpenChord(box,a,b){
  let lo=0,hi=1
  for(let i=0;i<2;i++){
    const d=b[i]-a[i]
    if(d===0){if(a[i]<box[i]||a[i]>box[i+2])return false;continue}
    const u=(box[i]-a[i])/d,v=(box[i+2]-a[i])/d
    lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))
    if(lo>hi)return false
  }
  return hi>0&&lo<1
}
export function knifeChord(view,a,b){
  if(!a||!b||a.face!==b.face)return denial('需要同一原始面的两个切点。')
  const shape=view.shapes.get(a.face)
  if(!shape||dot(sub(a.local,b.local),sub(a.local,b.local))<=shape.eps)
    return denial('两个切点重合或太近。')
  if(a.wire.v!==undefined&&b.wire.v!==undefined&&view.edgeIds.has(key(a.wire.v,b.wire.v)))
    return denial('切线与已有原始边重合。')
  const mid=mix(a.local,b.local,.5)
  if(!shape.boundary.every(edge=>dot(cross(edge.dir,sub(mid,edge.from)),shape.unit)>shape.eps))
    return denial('切线必须穿过目标面的内部，不能沿边切割。')
  if(!anchorVisible(view,a.face,a)||!anchorVisible(view,b.face,b))
    return denial('切点被遮挡或深度不明确。')
  const p=ndc(a.clip),q=ndc(b.clip)
  const blockers=view.scene.filter(entry=>entry.face!==a.face&&overlapsOpenChord(entry.bounds,p,q)).map(x=>x.raw)
  if(chordDepth(a.clip,b.clip,blockers,{triangleLimit:KNIFE_TRI_LIMIT})!=='visible')
    return denial('候选切线中途被遮挡，或深度不能可靠确认。')
  return pass({face:a.face,points:[a.wire,b.wire]})
}
