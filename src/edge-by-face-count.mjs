// null denotes a hidden edge. References and candidates are original cage edges.
export function similarEdgeFaceCounts(counts,selected,compare){
  if(!Array.isArray(counts)||!Array.isArray(selected)||!['EQUAL','GREATER','LESS'].includes(compare))return null
  const valid=n=>Number.isSafeInteger(n)&&n>=0
  const refs=new Set(selected.filter(Number.isSafeInteger).map(id=>counts[id]).filter(valid))
  if(!refs.size)return null
  let lo=Infinity,hi=-1
  for(const n of refs){lo=Math.min(lo,n);hi=Math.max(hi,n)}
  const ids=[]
  counts.forEach((n,id)=>{
    if(valid(n)&&(compare==='EQUAL'?refs.has(n):compare==='GREATER'?n>lo:n<hi))ids.push(id)
  })
  return ids
}
