// Proposed extraction of current circle projection, clipping and tile cache.
import {Vector3,Vector4,Matrix4,Raycaster,Vector2} from 'three'
const finite=p=>p?.toArray().every(Number.isFinite)
const validId=(id,n)=>Number.isSafeInteger(id)&&id>=0&&id<n
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const visibleScreen=(p,w,h)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&p.z>=-1&&p.z<=1&&p.x>=0&&p.y>=0&&p.x<w&&p.y<h
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t})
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
const capped=mesh=>[mesh.vertices?.length,mesh.edges?.length,mesh.faces?.length].every(n=>Number.isSafeInteger(n)&&n<=8000)&&
  Number.isSafeInteger(mesh.tri?.length)&&mesh.tri.length<=12000
export function createScreenSelectionProjection({mesh,camera,matrixWorld,width,height,mode,xray,visibility}){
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
  let incompleteSolidFaces=false
  if(mode==='v'){
    projected.forEach((p,id)=>{if(vertexOK(id)&&visibleScreen(p,width,height))rows.push({id,p})})
  }else if(mode==='e'){
    mesh.edges.forEach(([a,b],id)=>{
      if(hiddenE.has(id)||!vertexOK(a)||!vertexOK(b))return
      const clipped=homogeneousSegment(clips[a],clips[b])
      if(!clipped)return
      const points=clipped.map(p=>screen(p,width,height))
      if(points.every(Boolean))rows.push({id,points,sourcePoints:[projected[a],projected[b]]})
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
      else {
        // A partially clipped source triangle may have visible pixels.
        // For a single-shot lasso, refuse rather than silently omit such
        // triangles; fully outside any common clip plane cannot contribute.
        const cs=[clips[a],clips[b],clips[c]]
        if(!planes.some(plane=>cs.every(c=>finite(c)&&plane(c)<0)))incompleteSolidFaces=true
      }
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
  function candidates(bounds){
    const r=tileRect(bounds)
    const seen=new Set(wide)
    for(let x=r[0];x<=r[2];x++)for(let y=r[1];y<=r[3];y++)
      for(const row of cells.get(x+':'+y)||[])seen.add(row)
    return seen
  }
  return {mode,xray,width,height,visibility,incompleteSolidFaces,rowsInBounds:candidates,pointInView:inView,
    projectedIds:()=>rows.map(row=>row.id)}
}
