export function sampleCylinder(columns=8,levels=5){
  const n=(row,col)=>row*columns+(col+columns)%columns
  const faces=[]
  for(let r=0;r<levels-1;r++)for(let c=0;c<columns;c++)
    faces.push([n(r,c),n(r,c+1),n(r+1,c+1),n(r+1,c)])
  for(let c=0;c<columns;c++){
    faces.push([columns*levels,n(0,c+1),n(0,c)])
    faces.push([columns*levels+1,n(levels-1,c),n(levels-1,c+1)])
  }
  const edges=[],map=new Map(),key=(u,v)=>u<v?`${u}:${v}`:`${v}:${u}`
  for(const f of faces)for(let i=0;i<f.length;i++){
    const a=f[i],b=f[(i+1)%f.length],k=key(a,b)
    if(!map.has(k)){map.set(k,edges.length);edges.push(edges.length%2===0?[a,b]:[b,a])}
  }
  return {faces,edges,map,key}
}
