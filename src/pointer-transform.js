// Screen-space motion for unconstrained R/S. CSS y increases downward.
export function pointerTransform(kind,pivot,start,now,minRadius=8) {
  const ax=start[0]-pivot[0],ay=pivot[1]-start[1]
  const bx=now[0]-pivot[0],by=pivot[1]-now[1]
  const d0=Math.hypot(ax,ay),d1=Math.hypot(bx,by)
  if(!Number.isFinite(d0+d1)||d0<minRadius)return null
  if(kind==='scale')return d1/d0
  if(kind==='rotate'&&d1>=minRadius)return Math.atan2(ax*by-ay*bx,ax*bx+ay*by)*180/Math.PI
  return null
}

// Signed scale uses the component along the projected world axis, not Euclidean radius.
// axisDelta is a screen-space projection of a fixed world-axis direction, in CSS pixels.
export function axisScaleProjection(pivot,axisDelta,start,now,minStart=8,minAxis=2) {
  const forward=Math.hypot(axisDelta[0],axisDelta[1])
  if(!Number.isFinite(forward)||forward<minAxis)return null
  const along=point=>((point[0]-pivot[0])*axisDelta[0]+(point[1]-pivot[1])*axisDelta[1])/forward
  const d0=along(start),d1=along(now)
  return !Number.isFinite(d0+d1)||Math.abs(d0)<minStart?null:d1/d0
}
