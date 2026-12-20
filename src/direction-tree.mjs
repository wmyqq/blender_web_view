export function normalTree(rows, depth=0){
  if(!rows.length)return null
  const axis=depth%3
  rows.sort((a,b)=>a[axis]-b[axis])
  const m=rows.length>>>1
  return {axis,p:rows[m],l:normalTree(rows.slice(0,m),depth+1),r:normalTree(rows.slice(m+1),depth+1)}
}
export function hasNearby(node,p,r2){
  if(!node)return false
  const q=node.p,dx=p[0]-q[0],dy=p[1]-q[1],dz=p[2]-q[2]
  if(dx*dx+dy*dy+dz*dz<=r2)return true
  const d=p[node.axis]-q[node.axis]
  return hasNearby(d<0?node.l:node.r,p,r2)||(d*d<=r2&&hasNearby(d<0?node.r:node.l,p,r2))
}
