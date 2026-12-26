// Gesture Box: normally the pointer moves the second corner. While Space is
// held it anchors that same corner to the pointer by translating both corners.
// Keep unclipped dimensions, and clip only the displayed/picked rectangle.
export function moveBoxCorner(drag,x,y,translate){
  const dx=translate?x-drag.endX:0,dy=translate?y-drag.endY:0
  return {...drag,x:drag.x+dx,y:drag.y+dy,endX:x,endY:y}
}
export function boxGestureRect(drag,width,height){
  const clamp=(n,max)=>Math.max(0,Math.min(max,n))
  return {l:clamp(Math.min(drag.x,drag.endX),width),r:clamp(Math.max(drag.x,drag.endX),width),
    t:clamp(Math.min(drag.y,drag.endY),height),b:clamp(Math.max(drag.y,drag.endY),height)}
}
