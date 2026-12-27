// Generated local in-browser fixture, never any external image URL.
// The asymmetric 2x2 corners distinguish horizontal/vertical flips;
// alpha and middle-valued sRGB bytes distinguish transfer and blending.
export const cornersRGBA=[
  64,128,192,255, 200,32,96,255,
  10,220,70,255, 100,50,240,128,
]
export async function generatedPng(width=2,height=2,pixels=cornersRGBA){
  const canvas=new OffscreenCanvas(width,height)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.putImageData(new ImageData(Uint8ClampedArray.from(pixels),width,height),0,0)
  const blob=await canvas.convertToBlob({type:'image/png'})
  return btoa(String.fromCharCode(...new Uint8Array(await blob.arrayBuffer())))
}
export function readPixel(renderer,target,x,y){
  const pixel=new Uint8Array(4)
  renderer.readRenderTargetPixels(target,x,y,1,1,pixel)
  return [...pixel]
}
export function nearPixel(actual,expected,label,tolerance=5){
  if(actual.length!==expected.length||expected.some((v,i)=>Math.abs(v-actual[i])>tolerance))
    throw Error(label+': actual '+actual+' expected '+expected+' tolerance '+tolerance)
}
export const linearByte=v=>Math.round(255*(v/255<=.04045?(v/255)/12.92:((v/255+.055)/1.055)**2.4))
