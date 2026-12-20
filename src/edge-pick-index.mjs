// Only a broad phase: candidates have exactly the same order as a full scan.
// Keep very large projected bounds in the fallback list to bound storage.
const CELL=48, MAX_CELLS_PER_EDGE=32
export function buildEdgePickIndex(points,edges,width,height){
  const cols=Math.max(1,Math.ceil(width/CELL)), rows=Math.max(1,Math.ceil(height/CELL))
  const byCell=new Map(), fallback=[]
  const clamp=(x,max)=>Math.max(0,Math.min(max-1,x))
  for(let i=0;i<edges.length;i++){
    const [ia,ib]=edges[i],a=points[ia],b=points[ib]
    if(!a||!b||![a.x,a.y,b.x,b.y,a.z,b.z].every(Number.isFinite)){fallback.push(i);continue}
    // The exact hit test currently interpolates even partly clipped edges.
    // Do not pre-cull those by depth or assume they are wholly on screen.
    const cx0=clamp(Math.floor(Math.min(a.x,b.x)/CELL),cols),cx1=clamp(Math.floor(Math.max(a.x,b.x)/CELL),cols)
    const cy0=clamp(Math.floor(Math.min(a.y,b.y)/CELL),rows),cy1=clamp(Math.floor(Math.max(a.y,b.y)/CELL),rows)
    if((cx1-cx0+1)*(cy1-cy0+1)>MAX_CELLS_PER_EDGE){fallback.push(i);continue}
    for(let cy=cy0;cy<=cy1;cy++)for(let cx=cx0;cx<=cx1;cx++){
      const key=cy*cols+cx,found=byCell.get(key)
      if(found)found.push(i);else byCell.set(key,[i])
    }
  }
  return {cols,rows,byCell,fallback}
}
export function edgePickCandidates(index,x,y,r){
  if(!index||![x,y,r].every(Number.isFinite)||r<0)return null
  const {cols,rows,byCell,fallback}=index
  const clamp=(n,max)=>Math.max(0,Math.min(max-1,n))
  const hits=new Set(fallback)
  for(let cy=clamp(Math.floor((y-r)/CELL),rows);cy<=clamp(Math.floor((y+r)/CELL),rows);cy++)
    for(let cx=clamp(Math.floor((x-r)/CELL),cols);cx<=clamp(Math.floor((x+r)/CELL),cols);cx++)
      for(const id of byCell.get(cy*cols+cx)??[])hits.add(id)
  return [...hits].sort((a,b)=>a-b)
}
