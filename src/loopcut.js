// Build topology once for a fixed mesh snapshot. Position-only previews can
// share it, but hide/reveal or a topology revision must replace the snapshot.
export function buildEdgeRingIndex(mesh) {
  const edges=mesh.edges
  const hidden=new Set(mesh.hidden?.e||[]),hiddenFaces=new Set(mesh.hidden?.f||[])
  const key=(a,b)=>a<b?a+':'+b:b+':'+a
  const lookup=new Map(edges.map(([a,b],i)=>[key(a,b),i]))
  const neighbours=Array.from({length:edges.length},()=>[])
  const rings=mesh.faces.map((ids,f)=>{
    const e=ids.map((a,i)=>lookup.get(key(a,ids[(i+1)%ids.length])))
    e.forEach(i=>neighbours[i]?.push(f))
    return e
  })
  return {edges,hidden,hiddenFaces,neighbours,rings}
}
// Edge ring orientation is anchored by a real endpoint, not by per-edge storage order.
export function edgeRingFromIndex(data,index,cuts=1) {
  if(!data)return null
  const {edges,hidden,hiddenFaces,neighbours,rings}=data
  if(!edges[index]||hidden.has(index))return null
  const anchor=edges[index][0], starts=new Map([[index,anchor]])
  const stack=[index], done=new Set(), routes=new Map()
  while(stack.length){
    const i=stack.pop(), start=starts.get(i)
    if(done.has(i))continue
    done.add(i)
    if(cuts>1&&(neighbours[i].length>2||neighbours[i].some(f=>hiddenFaces.has(f))))return null
    const visible=neighbours[i].filter(f=>!hiddenFaces.has(f))
    if(visible.length>2)return null
    for(const f of visible){
      const ring=rings[f]
      if(ring.length!==4)continue
      const o=ring[(ring.indexOf(i)+2)%4]
      if(o===undefined)return null
      if(hidden.has(o))continue
      if(routes.has(f)&&(!routes.get(f).includes(i)||!routes.get(f).includes(o)))return null
      if(!routes.has(f))routes.set(f,[i,o])
      const next=ring.filter(e=>e!==i&&edges[e]?.includes(start))
      if(next.length!==1)return null
      const adjacent=edges[next[0]].find(v=>v!==start)
      if(!edges[o].includes(adjacent))return null
      if(starts.has(o)&&starts.get(o)!==adjacent)return null
      starts.set(o,adjacent)
      if(!done.has(o))stack.push(o)
    }
  }
  if(!routes.size)return null
  const byEdge=new Map([...starts].map(([i,a])=>[i,[a,edges[i].find(b=>b!==a)]]))
  return {index,anchor,byEdge,segments:[...routes.values()]}
}
export function edgeRing(mesh,index,cuts=1){
  return edgeRingFromIndex(buildEdgeRingIndex(mesh),index,cuts)
}

export function slideFraction(origin, pointer, a, b, precision=false) {
  const dx=b.x-a.x,dy=b.y-a.y
  const lengthSq=dx*dx+dy*dy
  if(lengthSq<9)return .5
  const delta=((pointer.x-origin.x)*dx+(pointer.y-origin.y)*dy)/lengthSq
  return Math.max(.01,Math.min(.99,.5+delta*(precision?.1:1)))
}

export function cutFractions(cuts, factor=.5){
  return Number.isInteger(cuts)&&cuts>=1&&cuts<=4
    ? cuts===1?[factor]:Array.from({length:cuts},(_,i)=>(i+1)/(cuts+1)) : []
}

export function typedSlidePercent(text){
  if(typeof text!=='string'||!/^\d{1,2}$/.test(text))return null
  const n=Number(text)
  return n>=1&&n<=99?n/100:null
}
