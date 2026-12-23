// Visible pin markers read native UV corner attributes only. No picking/editing.
export const UV_PIN_DOT_RADIUS=2.5
const UV_PIN_DOT_CELL=4

export function validUvPinnedRow(pinned,count){
  if(!Array.isArray(pinned)||pinned.length!==count)return false
  for(let i=0;i<count;i++)if(typeof pinned[i]!=='boolean')return false
  return true
}

export function collectUvPinCorners(geometry){
  const corners=[]
  for(const {uv,pinned} of geometry?.visible??[]){
    if(!pinned)continue
    for(let i=0;i<uv.length;i++)if(pinned[i]===true)corners.push(uv[i])
  }
  return corners
}

export function screenUvPinDots(corners,view,projectUv){
  const {width,height}=view
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return []
  const padding=UV_PIN_DOT_RADIUS+1
  const cell=UV_PIN_DOT_CELL, columns=Math.ceil(width/cell)+2
  const used=new Set(), dots=[]
  for(const [u,v] of corners){
    const [x,y]=projectUv(view,u,v)
    if(!Number.isFinite(x)||!Number.isFinite(y)||x< -padding||x>width+padding||y< -padding||y>height+padding)continue
    // Keep the first real projected anchor in each screen cell, not the cell center.
    const bx=Math.floor(x/cell)+1, by=Math.floor(y/cell)+1
    const key=by*columns+bx
    if(used.has(key))continue
    used.add(key);dots.push([x,y])
  }
  return dots
}
