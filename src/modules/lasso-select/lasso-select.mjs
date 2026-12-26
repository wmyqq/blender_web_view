import {COMBINE_MODES,combineSelection} from '../ui-selection-tool-group/selection-mode.mjs'
import {ShapeUtils,Vector2} from 'three'
export const LASSO_MAX_POINTS=128
export const LASSO_EVENT_MS=16
export const LASSO_EVENT_WORK=120000
const EPS=1e-8
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
const dot=(a,b,c)=>(b.x-a.x)*(c.x-a.x)+(b.y-a.y)*(c.y-a.y)
const same=(a,b)=>a.x===b.x&&a.y===b.y
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)
const area2=ps=>ps.reduce((sum,a,i)=>{const b=ps[(i+1)%ps.length];return sum+a.x*b.y-a.y*b.x},0)
const bounds=ps=>[Math.min(...ps.map(p=>p.x)),Math.min(...ps.map(p=>p.y)),Math.max(...ps.map(p=>p.x)),Math.max(...ps.map(p=>p.y))]
const overlaps=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1]
const within=(p,b)=>p.x>=b[0]&&p.x<=b[2]&&p.y>=b[1]&&p.y<=b[3]
const onSegment=(p,a,b)=>Math.abs(cross(a,b,p))<=EPS&&dot(a,b,p)>=-EPS&&dot(b,a,p)>=-EPS
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,
  ...(Number.isFinite(a.z)&&Number.isFinite(b.z)?{z:a.z+(b.z-a.z)*t}:{})})
const intersect=(a,b,c,d)=>{
  const p=cross(a,b,c),q=cross(a,b,d),r=cross(c,d,a),s=cross(c,d,b)
  return (p*q<0&&r*s<0)||onSegment(a,c,d)||onSegment(b,c,d)||onSegment(c,a,b)||onSegment(d,a,b)
}
const BudgetExceeded=Symbol('budget')
const failed=(reason,message)=>({ok:false,ids:[],reason,message})
export function makeLassoBudget({ms=LASSO_EVENT_MS,work=LASSO_EVENT_WORK,now=()=>performance.now()}={}){
  const deadline=now()+ms
  return {charge(n=1){work-=n;if(work<0||now()>deadline)throw BudgetExceeded}}
}

// A strict interior, even-odd rule in CSS pixels. Native integer-pixel
// boundary degeneracies are deliberately omitted rather than guessed.
export function lassoContains(points,p){
  if(!point(p))return false
  let inside=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[j],b=points[i]
    if(onSegment(p,a,b))return false
    if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside
  }
  return inside
}

export function prepareLassoPolygon(path,width,height,budget=makeLassoBudget()){
  if(!Array.isArray(path)||path.length<3||path.length>LASSO_MAX_POINTS||!Number.isFinite(width)||
      !Number.isFinite(height)||width<1||height<1||width>8192||height>8192)
    return failed('invalid','套索路径需3–128点且视口尺寸有效。')
  try{
    const points=[]
    for(const p of path){
      if(!point(p)||p.x<0||p.y<0||p.x>=width||p.y>=height)return failed('invalid','套索路径必须完整处于视口内。')
      if(!points.length||!same(points.at(-1),p))points.push({x:p.x,y:p.y})
    }
    if(points.length>1&&same(points[0],points.at(-1)))points.pop()
    if(points.length<3||Math.abs(area2(points))<8)return failed('invalid','套索围成区域过小或退化。')
    for(let i=0;i<points.length;i++)for(let j=i+2;j<points.length;j++){
      if(i===0&&j===points.length-1)continue
      budget.charge()
      if(intersect(points[i],points[(i+1)%points.length],points[j],points[(j+1)%points.length]))
        return failed('self-crossing','首版不支持自相交或自接触的套索，请重新圈出简单区域。')
    }
    const tris=ShapeUtils.triangulateShape(points.map(p=>new Vector2(p.x,p.y)),[]).map(ids=>ids.map(i=>points[i]))
    const total=tris.reduce((n,ps)=>n+Math.abs(area2(ps)),0)
    if(tris.length!==points.length-2||Math.abs(total-Math.abs(area2(points)))>1e-6*Math.max(1,total))
      return failed('invalid','无法核验套索多边形分区。')
    budget.charge(tris.length)
    return {ok:true,points,bounds:bounds(points),triangles:tris.map(points=>({points,bounds:bounds(points)}))}
  }catch(e){if(e!==BudgetExceeded)throw e;return failed('budget','套索处理超出安全预算，未改变任何选区；请缩小范围重画。')}
}
function inPolygon(poly,p,budget){
  budget.charge(poly.points.length)
  return within(p,poly.bounds)&&lassoContains(poly.points,p)
}
function segmentWitness(a,b,poly,budget){
  const dx=b.x-a.x,dy=b.y-a.y
  if(Math.hypot(dx,dy)<=EPS)return inPolygon(poly,a,budget)?[a]:[]
  const ts=[0,1]
  for(let i=0;i<poly.points.length;i++){
    budget.charge()
    const c=poly.points[i],d=poly.points[(i+1)%poly.points.length],ex=d.x-c.x,ey=d.y-c.y
    const den=dx*ey-dy*ex
    if(Math.abs(den)<=EPS)continue
    const t=((c.x-a.x)*ey-(c.y-a.y)*ex)/den,u=((c.x-a.x)*dy-(c.y-a.y)*dx)/den
    if(t>EPS&&t<1-EPS&&u>=0&&u<=1)ts.push(t)
  }
  ts.sort((a,b)=>a-b)
  const witnesses=[]
  for(let i=1;i<ts.length;i++){
    const lo=ts[i-1],hi=ts[i]
    if(hi-lo<=EPS)continue
    const mid=lerp(a,b,(lo+hi)/2)
    if(inPolygon(poly,mid,budget)){
      witnesses.push(mid,lerp(a,b,lo+(hi-lo)*.15),lerp(a,b,hi-(hi-lo)*.15))
    }
  }
  return witnesses
}
function clipTriangle(subject,clip,budget){
  let ps=subject
  const sign=Math.sign(area2(clip))
  if(!sign)return []
  for(let i=0;i<3;i++){
    const a=clip[i],b=clip[(i+1)%3],out=[]
    for(let j=0;j<ps.length;j++){
      budget.charge()
      const p=ps[j],q=ps[(j+1)%ps.length],fp=sign*cross(a,b,p),fq=sign*cross(a,b,q)
      if(fp>=0)out.push(p)
      if((fp>=0)!==(fq>=0))out.push(lerp(p,q,fp/(fp-fq)))
    }
    ps=out;if(!ps.length)break
  }
  return Math.abs(area2(ps))>EPS?ps:[]
}
function average(ps){return {x:ps.reduce((n,p)=>n+p.x,0)/ps.length,y:ps.reduce((n,p)=>n+p.y,0)/ps.length}}

export function selectLasso(projection,path,{mode='ADD',selected=[],budget=makeLassoBudget()}={}){
  if(!projection||!['ADD','SUB','SET',...COMBINE_MODES].includes(mode)||!Array.isArray(selected)||
    COMBINE_MODES.includes(mode)&&(!projection.xray||!['v','f'].includes(projection.mode)||!projection.projectedIds))return failed('invalid','当前套索或选区不支持。')
  if(!projection.xray&&mode==='SET')
    return failed('unsupported-set','实心遮挡检测仅证实可见命中；首版仅支持加选或减选，穿透模式可替换。')
  if(!projection.xray&&projection.mode==='f'&&projection.incompleteSolidFaces)
    return failed('clipped-face','原网格有部分近远裁剪三角，无法完整核验实心面套索；调整视角后重试，未改变选区。')
  const poly=prepareLassoPolygon(path,projection.width,projection.height,budget)
  if(!poly.ok)return poly
  try{
    const original=new Set(selected),eligible=id=>mode==='SET'||mode==='XOR'||(mode==='ADD'?!original.has(id):original.has(id))
    const chosen=new Set(),rows=projection.rowsInBounds(poly.bounds)
    const {xray,visibility,pointInView}=projection
    if(projection.mode==='e'){
      // Blender's first pass counts only changes to edges with both
      // original projected endpoints inside. If no change, partial pass.
      const partial=[]
      for(const row of rows){
        budget.charge()
        if(!eligible(row.id)||!overlaps(row.bounds,poly.bounds))continue
        const full=row.sourcePoints.every(p=>pointInView(p)&&inPolygon(poly,p,budget))
        if(!full){partial.push(row);continue}
        if(xray){chosen.add(row.id);continue}
        const witness=segmentWitness(...row.points,poly,budget)
        if(witness.some(p=>{budget.charge(5);return pointInView(p)&&visibility.point(p)}))chosen.add(row.id)
      }
      if(!chosen.size){
        for(const row of partial){
          budget.charge()
          const witness=segmentWitness(...row.points,poly,budget)
          if(witness.some(p=>{budget.charge(xray?1:5);return pointInView(p)&&(xray||visibility.point(p))}))chosen.add(row.id)
        }
      }
    }else for(const row of rows){
      budget.charge()
      if(!eligible(row.id)||chosen.has(row.id))continue
      if(row.p){
        if(inPolygon(poly,row.p,budget)&&(xray||(budget.charge(5),visibility.point(row.p))))chosen.add(row.id)
        continue
      }
      if(!overlaps(row.bounds,poly.bounds))continue
      // Exact positive-area intersection with a triangulated simple polygon.
      // Visibility must still be established by a real cage face-ID ray.
      for(const tri of poly.triangles){
        budget.charge()
        if(!overlaps(row.bounds,tri.bounds))continue
        const piece=clipTriangle(row.points,tri.points,budget)
        if(!piece.length)continue
        const center=average(piece),witnesses=[center,...piece.map(p=>lerp(center,p,.7))]
        if(witnesses.some(p=>{budget.charge(8);return inPolygon(poly,p,budget)&&
          p.x>=0&&p.x<projection.width&&p.y>=0&&p.y<projection.height&&visibility.faceAt(p)===row.id})){
          chosen.add(row.id);break
        }
      }
    }
    const eligibleIds=COMBINE_MODES.includes(mode)?projection.projectedIds():null
    budget.charge(chosen.size+(eligibleIds?.length??0))
    return {ok:true,ids:[...chosen].sort((a,b)=>a-b),approximate:!projection.xray,
      ...(eligibleIds?{eligible:eligibleIds}:{}),
      note:projection.xray?'按投影几何套索选取。':'按真实可见证据选取；微小部分遮挡可能漏选，不等同 Blender GPU 全像素 ID。'}
  }catch(e){if(e!==BudgetExceeded)throw e;return failed('budget','套索处理超出安全预算，未改变任何选区；请缩小范围重画。')}
}
export function updateLassoSelection(selected,history,result,mode){
  if(!result?.ok)return null
  const hit=new Set(result.ids)
  const next=COMBINE_MODES.includes(mode)?combineSelection(selected,result.ids,mode,result.eligible):mode==='SET'?[...hit]:mode==='SUB'?selected.filter(id=>!hit.has(id)):[...new Set([...selected,...hit])]
  if(!next)return null
  const remaining=new Set(next)
  return {selected:next,history:history.filter(id=>remaining.has(id))}
}
