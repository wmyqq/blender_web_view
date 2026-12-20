const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]

// Rays and n are expressed in one world coordinate system; n is unit length.
// Returns a vector from the pivot to the intersection on its rotation plane.
export function planeHandle(origin,direction,pivot,n,minFacing=.15){
  const length=Math.hypot(...direction), denom=dot(n,direction)
  if(!Number.isFinite(length)||!length||Math.abs(denom)<length*minFacing)return null
  const relative=origin.map((x,i)=>x-pivot[i])
  const t=-dot(n,relative)/denom
  if(t<0||!Number.isFinite(t))return null
  const out=relative.map((x,i)=>x+t*direction[i])
  return out.every(Number.isFinite)?out:null
}

export function signedPlaneAngle(n,anchor,point,minRadius=1e-8){
  if(!anchor||!point)return null
  const al=Math.hypot(...anchor),bl=Math.hypot(...point)
  if(!Number.isFinite(al+bl)||al<minRadius||bl<minRadius)return null
  const a=anchor.map(x=>x/al),b=point.map(x=>x/bl)
  return Math.atan2(dot(n,cross(a,b)),dot(a,b))*180/Math.PI
}
