const avg=pts=>({x:pts.reduce((s,p)=>s+p.x,0)/pts.length,y:pts.reduce((s,p)=>s+p.y,0)/pts.length,z:pts.reduce((s,p)=>s+p.z,0)/pts.length})
const inClip=p=>p.z>=-1&&p.z<=1&&Number.isFinite(p.x)&&Number.isFinite(p.y)
export function triDepth(p,a,b,c){
  const den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y)
  if(Math.abs(den)<1e-8)return Infinity
  const u=((b.y-c.y)*(p.x-c.x)+(c.x-b.x)*(p.y-c.y))/den
  const v=((c.y-a.y)*(p.x-c.x)+(a.x-c.x)*(p.y-c.y))/den
  const w=1-u-v
  return Math.min(u,v,w)<-1e-5?Infinity:u*a.z+v*b.z+w*c.z
}
function depthIndex(tri,points,rect){
  const tile=40, cells=new Map(), large=[]
  for(const [i,j,k] of tri){
    const t=[points[i],points[j],points[k]]
    if(!t.every(inClip))continue
    const x0=Math.floor(Math.max(rect.l,Math.min(...t.map(p=>p.x)))/tile)
    const x1=Math.floor(Math.min(rect.r,Math.max(...t.map(p=>p.x)))/tile)
    const y0=Math.floor(Math.max(rect.t,Math.min(...t.map(p=>p.y)))/tile)
    const y1=Math.floor(Math.min(rect.b,Math.max(...t.map(p=>p.y)))/tile)
    if(x1<x0||y1<y0)continue
    if((x1-x0+1)*(y1-y0+1)>96){large.push(t);continue}
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
      const key=x+':'+y
      if(!cells.has(key))cells.set(key,[])
      cells.get(key).push(t)
    }
  }
  return p=>{
    const local=cells.get(Math.floor(p.x/tile)+':'+Math.floor(p.y/tile))||[]
    let depth=Infinity
    for(const t of local)depth=Math.min(depth,triDepth(p,...t))
    for(const t of large)depth=Math.min(depth,triDepth(p,...t))
    return depth
  }
}
function clipEdge(a,b,r){
  const dx=b.x-a.x,dy=b.y-a.y
  const p=[-dx,dx,-dy,dy],q=[a.x-r.l,r.r-a.x,a.y-r.t,r.b-a.y]
  let lo=0,hi=1
  for(let i=0;i<4;i++){
    if(Math.abs(p[i])<1e-8){if(q[i]<0)return [];continue}
    const t=q[i]/p[i]
    if(p[i]<0)lo=Math.max(lo,t);else hi=Math.min(hi,t)
    if(lo>hi)return []
  }
  return [lo,hi,(lo+hi)/2].map(t=>({x:a.x+t*dx,y:a.y+t*dy,z:a.z+t*(b.z-a.z)}))
}
export function pickBox(mesh,pts,r,mode,xray,slack=6e-5,isEligible=()=>true){
  const unavailable=new Set(mesh.hidden?.[mode]||[])
  const facesHidden=new Set(mesh.hidden?.f||[])
  const tris=facesHidden.size?mesh.tri.filter(t=>!facesHidden.has(t[3])):mesh.tri
  const eligible=i=>!unavailable.has(i)&&isEligible(i)
  const inBox=p=>inClip(p)&&p.x>=r.l&&p.x<=r.r&&p.y>=r.t&&p.y<=r.b
  const depth=xray?null:depthIndex(tris,pts,r)
  const visible=p=>inBox(p)&&(xray||p.z<=depth(p)+slack)
  const chosen=[]
  if(mode==='v'){
    pts.forEach((p,i)=>{if(eligible(i)&&visible(p))chosen.push(i)})
  }else if(mode==='e'){
    function collect(full){
      mesh.edges.forEach(([a,b],i)=>{
        if(!eligible(i))return
        const p=pts[a],q=pts[b]
        if(full&&(!inBox(p)||!inBox(q)))return
        if(clipEdge(p,q,r).some(visible))chosen.push(i)
      })
    }
    collect(true)
    if(!chosen.length)collect(false)
  }else if(xray){
    mesh.faces.forEach((ids,i)=>{if(eligible(i)&&visible(avg(ids.map(v=>pts[v]))))chosen.push(i)})
  }else{
    const found=new Set(), mid={x:(r.l+r.r)/2,y:(r.t+r.b)/2}
    const corners=[mid,{x:r.l,y:r.t},{x:r.l,y:r.b},{x:r.r,y:r.t},{x:r.r,y:r.b}]
    for(const [a,b,c,f] of tris){
      if(found.has(f)||!eligible(f))continue
      const ps=[pts[a],pts[b],pts[c]]
      const samples=[...ps,avg(ps),...clipEdge(ps[0],ps[1],r),...clipEdge(ps[1],ps[2],r),...clipEdge(ps[2],ps[0],r),
        ...corners.map(p=>({...p,z:triDepth(p,...ps)}))]
      if(samples.some(visible))found.add(f)
    }
    chosen.push(...[...found].sort((a,b)=>a-b))
  }
  return chosen
}
