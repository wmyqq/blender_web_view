// Stateful wheel quantizer for one active bevel gesture. One large event is
// still one step; small same-direction pixel samples can add to one notch.
export function bevelWheelSteps(pixelThreshold=80){
  let accumulated=0
  return (delta,mode=0)=>{
    if(!Number.isFinite(delta)||delta===0||![0,1,2].includes(mode))return 0
    if(mode!==0||Math.abs(delta)>=pixelThreshold){accumulated=0;return -Math.sign(delta)}
    if(accumulated*delta<0)accumulated=0
    accumulated+=delta
    if(Math.abs(accumulated)<pixelThreshold)return 0
    const direction=Math.sign(accumulated)
    accumulated-=direction*pixelThreshold
    return -direction
  }
}
