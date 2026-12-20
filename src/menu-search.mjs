// Ranks only explicit, currently enabled menu actions. Never dispatches arbitrary text.
const normalize=value=>String(value??'').normalize('NFKC').toLowerCase().trim()
const keys=row=>[row.label,...(row.aliases??[])].map(normalize)
const score=(fields,path,term)=>{
  let best=Infinity
  for(const field of fields){
    if(field===term)best=Math.min(best,0)
    else if(field.startsWith(term))best=Math.min(best,1)
    else if(field.includes(term))best=Math.min(best,3)
  }
  return Number.isFinite(best)?best:path.includes(term)?6:Infinity
}
export function menuResults(catalog,query,limit=9){
  const q=normalize(query),terms=q.split(/\s+/).filter(Boolean)
  return catalog.filter(row=>row.enabled).map((row,order)=>{
    const termsScore=terms.map(term=>score(keys(row),normalize(row.path),term))
    const exact=keys(row).includes(q)
    return {row,order,rank:termsScore.reduce((a,b)=>a+b,0)-(exact?1:0)}
  }).filter(item=>Number.isFinite(item.rank))
    .sort((a,b)=>a.rank-b.rank||a.order-b.order).slice(0,limit).map(item=>item.row)
}
export function stepMenuSelection(index,total,direction){
  if(total===0)return -1
  if(index<0)return direction<0?total-1:0
  return (index+Math.sign(direction)+total)%total
}
