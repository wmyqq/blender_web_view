// Only ordinary positive-determinant viewport meshes currently support this display.
export function orientationAvailable(matrix,{shading='SOLID',camera=false,timeline=false,xray=false}={}){
  if(camera||timeline||xray||shading!=='SOLID'||!Array.isArray(matrix)||matrix.length!==16||!matrix.every(Number.isFinite))return false
  const [a,b,c,,d,e,f,,g,h,i]=matrix
  return a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g)>1e-12
}
