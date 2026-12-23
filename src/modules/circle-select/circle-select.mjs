import {Vector3,Vector4,Matrix4,Raycaster,Vector2} from 'three'
export const CIRCLE_RADIUS_DEFAULT=25
export const CIRCLE_RADIUS_MAX=512
const finite=p=>p?.toArray().every(Number.isFinite)
const validId=(id,n)=>Number.isSafeInteger(id)&&id>=0&&id<n
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const visibleScreen=(p,w,h)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&p.z>=-1&&p.z<=1&&p.x>=0&&p.y>=0&&p.x<w&&p.y<h
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t})
export function resizeCircleRadius(radius,direction){
  if(!Number.isSafeInteger(radius)||radius<1||radius>CIRCLE_RADIUS_MAX||![-1,1].includes(direction))return null
  return clamp(radius+direction*(2+Math.floor(radius/10)),1,CIRCLE_RADIUS_MAX)
}
export function circleWheelDirection(event){
  return event&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&Number.isFinite(event.deltaX)&&
    Number.isFinite(event.deltaY)&&Math.abs(event.deltaY)>=Math.abs(event.deltaX)?Math.sign(event.deltaY):0
}
export function circleStrokeCenters(previous,current,radius){
  if(!current||![current.x,current.y,radius].every(Number.isFinite)||radius<1||radius>CIRCLE_RADIUS_MAX)return []
  if(!previous||![previous.x,previous.y].every(Number.isFinite))return [current]
  const length=Math.sqrt(dist2(previous,current))
  const steps=clamp(Math.ceil(length/Math.max(1,radius*.5)),1,256)
  return Array.from({length:steps},(_,i)=>({x:previous.x+(current.x-previous.x)*(i+1)/steps,y:previous.y+(current.y-previous.y)*(i+1)/steps}))
}
const planes=[p=>p.w+p.x,p=>p.w-p.x,p=>p.w+p.y,p=>p.w-p.y,p=>p.w+p.z,p=>p.w-p.z,p=>p.w-1e-9]
function homogeneousSegment(a,b){
  if(!finite(a)||!finite(b))return null
  let lo=0,hi=1
  for(const plane of planes){
    const fa=plane(a),fb=plane(b)
    if(fa<0&&fb<0)return null
    if((fa<0)!==(fb<0)){
      const t=fa/(fa-fb)
      if(fa<0)lo=Math.max(lo,t);else hi=Math.min(hi,t)
      if(lo>hi)return null
    }
  }
  return [a.clone().lerp(b,lo),a.clone().lerp(b,hi)]
}
function screen(clip,width,height){
  if(!finite(clip)||clip.w<=1e-9)return null
  return {x:(clip.x/clip.w+1)*width/2,y:(1-clip.y/clip.w)*height/2,z:clip.z/clip.w}
}
function segmentInsideDisk(a,b,c,radius){
  const dx=b.x-a.x,dy=b.y-a.y,A=dx*dx+dy*dy
  const B=2*((a.x-c.x)*dx+(a.y-c.y)*dy),C=dist2(a,c)-radius*radius
  if(A<1e-18)return C<0?[a]:[]
  const discriminant=B*B-4*A*C
  if(discriminant<=0)return []
  const root=Math.sqrt(discriminant),lo=Math.max(0,(-B-root)/(2*A)),hi=Math.min(1,(-B+root)/(2*A))
  if(lo>=hi)return []
  const closest=clamp(-B/(2*A),lo,hi)
  // All witnesses remain strictly within the disk. A grazing tangent
  // alone does not count as a native X-ray edge hit.
  return [closest,(lo+hi)/2,lo+.125*(hi-lo),hi-.125*(hi-lo)]
    .map(t=>lerp(a,b,t)).filter(p=>dist2(p,c)<radius*radius)
}
function triangleSamples(points,c,radius){
  const [a,b,d]=points
  const cross=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x)
  const area=cross(a,b,d)
  if(!Number.isFinite(area)||Math.abs(area)<1e-8)return []
  const sign=Math.sign(area)
  const centroid={x:(a.x+b.x+d.x)/3,y:(a.y+b.y+d.y)/3}
  const inside=p=>[cross(a,b,p),cross(b,d,p),cross(d,a,p)].every(v=>sign*v>=0)
  const samples=[]
  if(inside(c))samples.push(c)
  samples.push(centroid)
  for(const p of [a,b,d])samples.push({x:p.x*.999+centroid.x*.001,y:p.y*.999+centroid.y*.001})
  for(const pair of [[a,b],[b,d],[d,a]])for(const p of segmentInsideDisk(...pair,c,radius)){
    samples.push({x:p.x*.999+centroid.x*.001,y:p.y*.999+centroid.y*.001})
  }
  return samples.filter(p=>inside(p)&&dist2(p,c)<=radius*radius)
}
const capped=mesh=>[mesh.vertices?.length,mesh.edges?.length,mesh.faces?.length].every(n=>Number.isSafeInteger(n)&&n<=8000)&&
  Number.isSafeInteger(mesh.tri?.length)&&mesh.tri.length<=12000
export function createCirclePicker({mesh,camera,matrixWorld,width,height,mode,xray,visibility}){
  if(!mesh||!capped(mesh)||!['v','e','f'].includes(mode)||typeof xray!=='boolean'||!Number.isFinite(width)||
      !Number.isFinite(height)||width<1||height<1||!matrixWorld?.isMatrix4||!camera||
      !(camera.isPerspectiveCamera||camera.isOrthographicCamera)||(!xray&&(!visibility?.point||mode==='f'&&!visibility.faceAt)))return null
  camera.updateMatrixWorld(true)
  const matrix=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(matrixWorld)
  if(!matrix.elements.every(Number.isFinite))return null
  // Blender (x,y,z) -> Three local x,z,-y.
  const source=coord=>new Vector4(coord[0],coord[2],-coord[1],1).applyMatrix4(matrix)
  const clips=mesh.vertices.map(source),projected=clips.map(c=>screen(c,width,height))
  const hiddenV=new Set(mesh.hidden?.v||[]),hiddenE=new Set(mesh.hidden?.e||[]),hiddenF=new Set(mesh.hidden?.f||[])
  const vertexOK=id=>validId(id,clips.length)&&!hiddenV.has(id)
  const hiddenPairs=new Set(mesh.edges.flatMap(([a,b],i)=>hiddenE.has(i)?[a<b?a+':'+b:b+':'+a]:[]))
  const faceOK=(ids,id)=>!hiddenF.has(id)&&Array.isArray(ids)&&ids.length>=3&&ids.every(vertexOK)&&
    ids.every((a,i)=>{const b=ids[(i+1)%ids.length];return !hiddenPairs.has(a<b?a+':'+b:b+':'+a)})
  const rows=[]
  if(mode==='v'){
    projected.forEach((p,id)=>{if(vertexOK(id)&&visibleScreen(p,width,height))rows.push({id,p})})
  }else if(mode==='e'){
    mesh.edges.forEach(([a,b],id)=>{
      if(hiddenE.has(id)||!vertexOK(a)||!vertexOK(b))return
      const clipped=homogeneousSegment(clips[a],clips[b])
      if(!clipped)return
      const points=clipped.map(p=>screen(p,width,height))
      if(points.every(Boolean))rows.push({id,points})
    })
  }else if(xray){
    mesh.faces.forEach((ids,id)=>{
      if(!faceOK(ids,id))return
      // Compute center in geometry space before perspective projection.
      const center=[0,0,0]
      for(const i of ids)for(let axis=0;axis<3;axis++)center[axis]+=mesh.vertices[i][axis]/ids.length
      const p=screen(source(center),width,height)
      if(visibleScreen(p,width,height))rows.push({id,p})
    })
  }else{
    for(const [a,b,c,id] of mesh.tri){
      if(!validId(id,mesh.faces.length)||!faceOK(mesh.faces[id],id))continue
      const points=[projected[a],projected[b],projected[c]]
      // Near-plane-clipped triangle rasterization is deliberately deferred.
      // Offscreen x/y may remain; in-view exact face rays prove visibility.
      if(points.every(p=>p&&p.z>=-1&&p.z<=1))rows.push({id,points})
    }
  }
  for(const row of rows)if(row.points){
    row.bounds=[Math.min(...row.points.map(p=>p.x)),Math.min(...row.points.map(p=>p.y)),
      Math.max(...row.points.map(p=>p.x)),Math.max(...row.points.map(p=>p.y))]
  }
  const inView=p=>visibleScreen(p,width,height)
  const tile=64,cells=new Map(),wide=[]
  const tileRect=b=>[Math.floor(Math.max(0,b[0])/tile),Math.floor(Math.max(0,b[1])/tile),
    Math.floor(Math.min(width-1e-6,b[2])/tile),Math.floor(Math.min(height-1e-6,b[3])/tile)]
  for(const row of rows){
    const b=row.bounds||[row.p.x,row.p.y,row.p.x,row.p.y],r=tileRect(b)
    if(r[0]>r[2]||r[1]>r[3])continue
    if((r[2]-r[0]+1)*(r[3]-r[1]+1)>64){wide.push(row);continue}
    for(let x=r[0];x<=r[2];x++)for(let y=r[1];y<=r[3];y++){
      const key=x+':'+y
      if(!cells.has(key))cells.set(key,[])
      cells.get(key).push(row)
    }
  }
  function candidates(c,radius){
    const r=tileRect([c.x-radius,c.y-radius,c.x+radius,c.y+radius])
    const seen=new Set(wide)
    for(let x=r[0];x<=r[2];x++)for(let y=r[1];y<=r[3];y++)
      for(const row of cells.get(x+':'+y)||[])seen.add(row)
    return seen
  }
  return {pick(c,radius,eligible=()=>true,budget=null){
    if(!c||![c.x,c.y,radius].every(Number.isFinite)||radius<1||radius>CIRCLE_RADIUS_MAX)return []
    const selected=new Set()
    for(const row of candidates(c,radius)){
      if(budget&&(budget.remaining--<=0||performance.now()>budget.deadline))return null
      if(selected.has(row.id)||!eligible(row.id))continue
      const b=row.bounds
      if(b&&(b[2]<c.x-radius||b[0]>c.x+radius||b[3]<c.y-radius||b[1]>c.y+radius))continue
      if(budget&&!xray){budget.remaining-=row.p?2:mode==='e'?5:18;if(budget.remaining<0)return null}
      if(row.p){
        if(dist2(row.p,c)<=radius*radius){
          if(!xray&&row.visible===undefined)row.visible=visibility.point(row.p)
          if(xray||row.visible)selected.add(row.id)
        }
      }else if(mode==='e'){
        const points=segmentInsideDisk(...row.points,c,radius).filter(inView)
        if(points.some(p=>xray||visibility.point(p)))selected.add(row.id)
      }else{
        if(triangleSamples(row.points,c,radius).some(p=>p.x>=0&&p.x<width&&p.y>=0&&p.y<height&&visibility.faceAt(p)===row.id))selected.add(row.id)
      }
    }
    return [...selected].sort((a,b)=>a-b)
  }}
}

// Use real displayed source-cage and opaque context ray proofs. Distance
// comparisons in world ray units avoid a fixed NDC epsilon at far range.
export function createCircleVisibility({camera,solid,occluders=[],triPicker,width,height,nearestSurface,nearestFace}){
  if(!camera||!solid||!Array.isArray(triPicker)||typeof nearestSurface!=='function')return null
  const raycaster=new Raycaster(),ndc=new Vector2()
  const ray=p=>{
    ndc.set(2*p.x/width-1,1-2*p.y/height);raycaster.setFromCamera(ndc,camera)
    return raycaster.ray
  }
  const distance=p=>p.clone().sub(raycaster.ray.origin).dot(raycaster.ray.direction)
  const tolerance=d=>Math.max(1,Math.abs(d))*2e-7
  const externalVisible=d=>occluders.every(obj=>{
    const p=nearestSurface(raycaster,obj)
    return !p||distance(p)>d+tolerance(d)
  })
  return {point(p){
    ray(p)
    const world=new Vector3(ndc.x,ndc.y,p.z).unproject(camera),d=distance(world)
    if(!Number.isFinite(d)||d<0)return false
    const hit=nearestSurface(raycaster,solid)
    return (!hit||distance(hit)>=d-tolerance(d))&&externalVisible(d)
  },faceAt(p){
    ray(p)
    const valid=h=>{
      const q=h.point.clone().project(camera);return finite(q)&&q.z>=-1&&q.z<=1
    }
    const hit=nearestFace?nearestFace(raycaster,solid):raycaster.intersectObject(solid,false).find(valid)
    if(!hit||!valid(hit)||!externalVisible(distance(hit.point)))return null
    return triPicker[hit.faceIndex]?.[3]??null
  }}
}

export function updateCircleSelection(selected,history,hitIds,subtract){
  const picked=new Set(hitIds),next=subtract?selected.filter(id=>!picked.has(id)):[...new Set([...selected,...hitIds])]
  const keep=new Set(next)
  // Brush selection does not manufacture direct-click activity history.
  return {selected:next,history:history.filter(id=>keep.has(id))}
}
