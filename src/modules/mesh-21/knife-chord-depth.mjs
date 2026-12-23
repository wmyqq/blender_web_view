/** Research-only continuous depth proof. Inputs are post-MVP homogeneous XYZW.
 * Caller excludes the target's own triangles, includes other active/context
 * triangles as actually visible, and separately proves each snapped endpoint.
 */
const EPS=1e-10, DEPTH=2e-7
const boundaries=[
  p=>p[3]+p[0],p=>p[3]-p[0],p=>p[3]+p[1],p=>p[3]-p[1],p=>p[3]+p[2],p=>p[3]-p[2],
]
const finite4=p=>Array.isArray(p)&&p.length===4&&p.every(Number.isFinite)
const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
const ndc=p=>p.slice(0,3).map(v=>v/p[3])
const side=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
function clipPolygon(poly){
  for(const plane of boundaries){
    if(!poly.length)return poly
    const out=[]
    let prev=poly.at(-1), dp=plane(prev)
    for(const q of poly){
      const dq=plane(q)
      if((dp>=0)!==(dq>=0)){
        const val=mix(prev,q,dp/(dp-dq))
        if(!finite4(val))return null
        out.push(val)
      }
      if(dq>=0)out.push(q)
      prev=q;dp=dq
    }
    poly=out
  }
  return poly
}
export function triangleHit(a,b,t){
  const orient=side(t[0],t[1],t[2]),sgn=Math.sign(orient)
  if(Math.abs(orient)<=EPS)return 'grazing'
  // Use the open chord; caller's distinct snap checks cover the endpoints.
  let lo=1e-7,hi=1-1e-7
  for(let i=0;i<3;i++){
    const u=t[i],v=t[(i+1)%3]
    const ha=sgn*side(u,v,a), hb=sgn*side(u,v,b)
    if(ha < -EPS&&hb < -EPS)return 'none'
    if(ha < -EPS)lo=Math.max(lo,(-EPS-ha)/(hb-ha))
    else if(hb < -EPS)hi=Math.min(hi,(-EPS-ha)/(hb-ha))
    if(lo>hi)return 'none'
  }
  function delta(k){
    const p=mix(a,b,k)
    // Projected z is affine across a screen-space triangle (divide planar
    // clip-space equation by w); two interval endpoints bound all depths.
    const w0=side(t[1],t[2],p)/orient,w1=side(t[2],t[0],p)/orient,w2=1-w0-w1
    return w0*t[0][2]+w1*t[1][2]+w2*t[2][2]-p[2]
  }
  const min=Math.min(delta(lo),delta(hi))
  if(min < -DEPTH)return 'occluded'
  if(min<=DEPTH)return 'ambiguous'
  return 'none'
}
function overlaps(a,b,polygon){
  const axes=[0,1]
  return axes.every(i=>{
    const min=Math.min(a[i],b[i]),max=Math.max(a[i],b[i])
    return Math.min(...polygon.map(p=>p[i]))<=max+EPS && Math.max(...polygon.map(p=>p[i]))>=min-EPS
  })
}
export function chordDepth(a,b,triangles,{triangleLimit=8192}={}){
  if(!finite4(a)||!finite4(b)||Math.min(a[3],b[3])<=EPS||
     !boundaries.every(f=>f(a)>=0&&f(b)>=0))return 'uncertain'
  const p=ndc(a),q=ndc(b)
  if(Math.hypot(p[0]-q[0],p[1]-q[1])<=EPS)return 'uncertain'
  let i=0
  for(const tri of triangles){
    if(++i>triangleLimit||tri.length!==3||!tri.every(finite4))return 'uncertain'
    const polygon=clipPolygon(tri)
    if(polygon===null)return 'uncertain'
    if(polygon.length<3)continue
    if(polygon.some(v=>v[3]<=EPS))return 'uncertain'
    const t=polygon.map(ndc)
    if(!overlaps(p,q,t))continue
    for(let j=1;j+1<t.length;j++){
      const piece=[t[0],t[j],t[j+1]]
      if(!overlaps(p,q,piece))continue
      const hit=triangleHit(p,q,piece)
      // Near-grazing triangles lack a numerically strong visible proof.
      if(hit==='grazing')return 'uncertain'
      if(hit!=='none')return hit
    }
  }
  return 'visible'
}
