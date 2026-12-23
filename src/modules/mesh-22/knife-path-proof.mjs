/** Depth proof shared by one projected path view; leaves MESH21 proof unchanged. */
import {triangleHit} from '../mesh-21/knife-chord-depth.mjs'
import {knifeAnchorVisible} from '../mesh-21/knife-projection.mjs'

const EPS=1e-10,DEPTH=2e-7,cache=new WeakMap()
const ndc=p=>p.slice(0,3).map(x=>x/p[3])
function entries(view){
  if(!cache.has(view)){
    const scene=view.scene.map(entry=>{
      const pieceBounds=entry.pieces.map(t=>[
        Math.min(...t.map(v=>v[0])),Math.min(...t.map(v=>v[1])),
        Math.max(...t.map(v=>v[0])),Math.max(...t.map(v=>v[1])),
      ])
      const minDepth=Math.min(...entry.pieces.flat().map(v=>v[2]))
      return {entry,pieceBounds,minDepth}
    })
    cache.set(view,scene)
  }
  return cache.get(view)
}
function intersectsOpenBox(box,a,b){
  let lo=0,hi=1
  for(let axis=0;axis<2;axis++){
    const d=b[axis]-a[axis]
    if(d===0){if(a[axis]<box[axis]||a[axis]>box[axis+2])return false;continue}
    const p=(box[axis]-a[axis])/d,q=(box[axis+2]-a[axis])/d
    lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q))
    if(lo>hi)return false
  }
  return hi>0&&lo<1
}
export function knifePathOutsideVisible(view,a,b,routeFaces){
  if(a.clip[3]<=EPS||b.clip[3]<=EPS)return false
  const p=ndc(a.clip),q=ndc(b.clip)
  if(Math.hypot(p[0]-q[0],p[1]-q[1])<=EPS)return false
  const scene=entries(view),clipFor=(z)=>scene.filter(row=>row.minDepth<=z+DEPTH).map(row=>row.entry)
  if(!knifeAnchorVisible({...view,scene:clipFor(p[2])},a.face,a)||
    !knifeAnchorVisible({...view,scene:clipFor(q[2])},b.face,b))return false
  const z=Math.max(p[2],q[2]),bounds=[Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1])]
  for(const {entry,pieceBounds,minDepth} of scene){
    // Projected z is affine on a triangle. Entirely behind both chord
    // endpoint depths is a conservative mathematical exclusion, not sampling.
    if(routeFaces.has(entry.face)||minDepth>z+DEPTH||!intersectsOpenBox(entry.bounds,p,q))continue
    for(let i=0;i<entry.pieces.length;i++){
      const box=pieceBounds[i]
      if(box[0]>bounds[2]+EPS||box[1]>bounds[3]+EPS||box[2]<bounds[0]-EPS||box[3]<bounds[1]-EPS)continue
      if(triangleHit(p,q,entry.pieces[i])!=='none')return false
    }
  }
  return true
}
