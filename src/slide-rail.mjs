// Prototype for one vertex along one adjacent edge; viewport coordinates only.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]]
const finite=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
export function worldFraction(screenFraction,originW,tipW){
  if(![screenFraction,originW,tipW].every(Number.isFinite)||originW<=0||tipW<=0)return null
  const s=Math.max(0,Math.min(1,screenFraction))
  return s*originW/(tipW*(1-s)+originW*s)
}
export function chooseSlideRail(origin,anchor,pointer,rails,active=null){
  if(!finite(origin?.xy)||!finite(anchor)||!finite(pointer)||!Number.isFinite(origin.w)||origin.w<=0)return null
  const field=sub(pointer,anchor),move=Math.hypot(...field)
  if(move<4)return null
  const ranked=[]
  for(const rail of rails){
    if(!finite(rail.xy)||!Number.isInteger(rail.id)||rail.hidden||!Number.isFinite(rail.w)||rail.w<=0)continue
    const direction=sub(rail.xy,origin.xy),length=Math.hypot(...direction)
    if(length<4)continue
    const cos=dot(direction,field)/(length*move)
    if(cos<.3)continue
    ranked.push({rail,cos,fraction:worldFraction(dot(direction,field)/(length*length),origin.w,rail.w)})
  }
  ranked.sort((a,b)=>b.cos-a.cos||a.rail.id-b.rail.id)
  const best=ranked[0]
  if(!best)return null
  const old=ranked.find(x=>x.rail.id===active)
  const chosen=old&&best.cos-old.cos<.08?old:best
  return {id:chosen.rail.id,factor:Math.min(.99,chosen.fraction)}
}
