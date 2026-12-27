import {sameProportionalViewStamp} from '../mesh-23/proportional-view-guard.mjs'
const coordinate=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=10000)
// Translation remains the common gate for edit-mode pointer primitives.
// Verified shape-specific similarity extensions are validated separately by the worker.
export function editCubeTranslationMatrix(matrix){
  return Array.isArray(matrix)&&matrix.length===16&&matrix.every(Number.isFinite)&&
    [0,1,2,4,5,6,8,9,10,12,13,14,15].every(i=>matrix[i]===([0,5,10,15].includes(i)?1:0))&&
    [3,7,11].every(i=>Math.abs(matrix[i])<=10000)
}
// Native Cube and UV Sphere add can compensate a proper rotation with positive uniform
// object scale. Scale channels must agree exactly; normalized matrix columns
// also witness an orthogonal right-handed rotation (float32 RNA tolerance).
export function editCubeSimilarityMatrix(matrix,scale){
  if(!Array.isArray(matrix)||matrix.length!==16||!matrix.every(Number.isFinite)||
    [12,13,14,15].some(i=>matrix[i]!== (i===15?1:0))||[3,7,11].some(i=>Math.abs(matrix[i])>10000)||
    !Array.isArray(scale)||scale.length!==3||!scale.every(n=>Number.isFinite(n)&&n===scale[0]&&n>=1e-5&&n<=10000))return false
  const cols=[0,1,2].map(i=>[matrix[i]/scale[0],matrix[4+i]/scale[0],matrix[8+i]/scale[0]])
  const dot=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0)
  const [a,b,c]=cols,det=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])
  return cols.every((v,i)=>cols.every((w,j)=>Math.abs(dot(v,w)-(i===j?1:0))<=2e-6))&&Math.abs(det-1)<=2e-6
}
// Fixed-aspect cube from a corner drag on the world XY plane at cursor Z.
// Native primitive_cube_add takes a single size and center, not a box scale.
function fixedPlacement(start,end,baseZ,minDiameter,maxDiameter,sign=1){
  if(!coordinate(start)||!coordinate(end)||!Number.isFinite(baseZ)||start[2]!==baseZ||end[2]!==baseZ)return null
  const x=end[0]-start[0],y=end[1]-start[1],size=Math.fround(Math.max(Math.abs(x),Math.abs(y)))
  if(size<minDiameter||size>maxDiameter)return null
  const at=[Math.fround(start[0]+(x<0?-1:1)*size/2),Math.fround(start[1]+(y<0?-1:1)*size/2),Math.fround(baseZ+sign*size/2)]
  if(!coordinate(at)||at.some(v=>Math.abs(v)+size/2>10000||Math.fround(v-size/2)===Math.fround(v+size/2)))return null
  return {size,at}
}
export const cubePlacementSpec=(start,end,baseZ)=>fixedPlacement(start,end,baseZ,.0001,1000)
// Bottom eye -Z: screen +X right, -Y up, towards-view depth -Z.
export const bottomCubePlacementSpec=(start,end,baseZ)=>fixedPlacement(start,end,baseZ,.0001,1000,-1)
// Standard front view: native automatic plane axes are (Z,X,Y); the
// toward-view depth is -Y. Keep the existing fixed-aspect corner gesture.
function cardinalYPlacementSpec(start,end,baseY,sign,minDiameter=.0001,maxDiameter=1000){
  if(!coordinate(start)||!coordinate(end)||!Number.isFinite(baseY)||start[1]!==baseY||end[1]!==baseY)return null
  const x=end[0]-start[0],z=end[2]-start[2],size=Math.fround(Math.max(Math.abs(x),Math.abs(z)))
  if(size<minDiameter||size>maxDiameter)return null
  const at=[Math.fround(start[0]+(x<0?-1:1)*size/2),Math.fround(baseY+sign*size/2),Math.fround(start[2]+(z<0?-1:1)*size/2)]
  if(!coordinate(at)||at.some(v=>Math.abs(v)+size/2>10000||Math.fround(v-size/2)===Math.fround(v+size/2)))return null
  return {size,at}
}

export const frontCubePlacementSpec=(start,end,baseY)=>cardinalYPlacementSpec(start,end,baseY,-1)
// Back view uses the same reordered basis before any sign correction;
// its positive towards-view depth is +Y and screen right is world -X.
export const backCubePlacementSpec=(start,end,baseY)=>cardinalYPlacementSpec(start,end,baseY,1)
// Standard right view: native automatic plane axes are (Y,Z,X), with
// towards-view depth +X.
function cardinalXPlacementSpec(start,end,baseX,sign,minDiameter=.0001,maxDiameter=1000){
  if(!coordinate(start)||!coordinate(end)||!Number.isFinite(baseX)||start[0]!==baseX||end[0]!==baseX)return null
  const y=end[1]-start[1],z=end[2]-start[2],size=Math.fround(Math.max(Math.abs(y),Math.abs(z)))
  if(size<minDiameter||size>maxDiameter)return null
  const at=[Math.fround(baseX+sign*size/2),Math.fround(start[1]+(y<0?-1:1)*size/2),Math.fround(start[2]+(z<0?-1:1)*size/2)]
  if(!coordinate(at)||at.some(v=>Math.abs(v)+size/2>10000||Math.fround(v-size/2)===Math.fround(v+size/2)))return null
  return {size,at}
}
export const rightCubePlacementSpec=(start,end,baseX)=>cardinalXPlacementSpec(start,end,baseX,1)
// Left view: same world YZ plane, screen right = -Y and towards-view -X.
export const leftCubePlacementSpec=(start,end,baseX)=>cardinalXPlacementSpec(start,end,baseX,-1)
// UV Sphere uses the signed square's nominal diameter, the same base
// plane and towards-view direction, with native sphere radius limits.
export function frontSpherePlacementSpec(start,end,baseY){
  const spec=cardinalYPlacementSpec(start,end,baseY,-1,.0002,2000)
  return spec?{radius:spec.size/2,at:spec.at}:null
}
export function rightSpherePlacementSpec(start,end,baseX){
  const spec=cardinalXPlacementSpec(start,end,baseX,1,.0002,2000)
  return spec?{radius:spec.size/2,at:spec.at}:null
}
export function backSpherePlacementSpec(start,end,baseY){
  const spec=cardinalYPlacementSpec(start,end,baseY,1,.0002,2000)
  return spec?{radius:spec.size/2,at:spec.at}:null
}
export function leftSpherePlacementSpec(start,end,baseX){
  const spec=cardinalXPlacementSpec(start,end,baseX,-1,.0002,2000)
  return spec?{radius:spec.size/2,at:spec.at}:null
}
export function bottomSpherePlacementSpec(start,end,baseZ){
  const spec=fixedPlacement(start,end,baseZ,.0002,2000,-1)
  return spec?{radius:spec.size/2,at:spec.at}:null
}
// Native fixed circular cylinder: diameter also determines the depth.
export function frontCylinderPlacementSpec(start,end,baseY){
  const spec=cardinalYPlacementSpec(start,end,baseY,-1,.0002,1000)
  return spec?{radius:spec.size/2,depth:spec.size,at:spec.at}:null
}
export function rightCylinderPlacementSpec(start,end,baseX){
  const spec=cardinalXPlacementSpec(start,end,baseX,1,.0002,1000)
  return spec?{radius:spec.size/2,depth:spec.size,at:spec.at}:null
}
export function backCylinderPlacementSpec(start,end,baseY){
  const spec=cardinalYPlacementSpec(start,end,baseY,1,.0002,1000)
  return spec?{radius:spec.size/2,depth:spec.size,at:spec.at}:null
}
export function leftCylinderPlacementSpec(start,end,baseX){
  const spec=cardinalXPlacementSpec(start,end,baseX,-1,.0002,1000)
  return spec?{radius:spec.size/2,depth:spec.size,at:spec.at}:null
}
export function bottomCylinderPlacementSpec(start,end,baseZ){
  const spec=fixedPlacement(start,end,baseZ,.0002,1000,-1)
  return spec?{radius:spec.size/2,depth:spec.size,at:spec.at}:null
}
// Independent world XY base lengths. The second stage explicitly supplies
// numeric height; nothing is sent to Blender until that stage is confirmed.
export function boxFootprintSpec(start,end,baseZ){
  if(!coordinate(start)||!coordinate(end)||!Number.isFinite(baseZ)||start[2]!==baseZ||end[2]!==baseZ)return null
  const width=Math.fround(Math.abs(end[0]-start[0])),depth=Math.fround(Math.abs(end[1]-start[1]))
  if(width<.0001||depth<.0001||width>1000||depth>1000)return null
  const at=[Math.fround((start[0]+end[0])/2),Math.fround((start[1]+end[1])/2),baseZ]
  const valid=(v,d)=>Math.abs(v)+d/2<=10000&&Math.fround(v-d/2)!==Math.fround(v+d/2)
  return coordinate(at)&&valid(at[0],width)&&valid(at[1],depth)?{width,depth,at}:null
}
// The native centered base expands the bounds around the dragged destination:
// with a free aspect, the original mouse-down point becomes the midpoint.
function fixedTopBoxEnd(start,end,baseZ){
  if(!coordinate(start)||!coordinate(end)||start[2]!==baseZ||end[2]!==baseZ)return null
  const dx=end[0]-start[0],dy=end[1]-start[1],amount=Math.max(Math.abs(dx),Math.abs(dy))
  const sign=n=>n<0||Object.is(n,-0)?-1:1
  return [start[0]+sign(dx)*amount,start[1]+sign(dy)*amount,baseZ]
}
export function fixedTopBoxFootprintSpec(start,end,baseZ){
  const fixedEnd=fixedTopBoxEnd(start,end,baseZ)
  return fixedEnd?boxFootprintSpec(start,fixedEnd,baseZ):null
}
export function fixedCenteredTopBoxFootprintSpec(start,end,baseZ){
  const fixedEnd=fixedTopBoxEnd(start,end,baseZ)
  return fixedEnd?centeredTopBoxFootprintSpec(start,fixedEnd,baseZ):null
}
export function centeredTopBoxFootprintSpec(start,end,baseZ){
  if(!coordinate(start)||!coordinate(end)||start[2]!==baseZ||end[2]!==baseZ)return null
  return boxFootprintSpec([2*start[0]-end[0],2*start[1]-end[1],baseZ],end,baseZ)
}
export function boxPlacementSpec(footprint,height){
  if(!footprint||!coordinate(footprint.at)||![footprint.width,footprint.depth,height].every(v=>Number.isFinite(v)&&v>=.0001&&v<=1000))return null
  const h=Math.fround(height),[x,y,z]=footprint.at,at=[x,y,Math.fround(z+h/2)]
  if(!coordinate(at)||Math.abs(at[2])+h/2>10000||Math.fround(at[2]-h/2)===Math.fround(at[2]+h/2))return null
  return {width:footprint.width,depth:footprint.depth,height,at}
}
// The UV sphere uses the same signed bounding-square drag; the native
// radius is half the diameter, with its bottom on the cursor plane.
export function spherePlacementSpec(start,end,baseZ){
  const spec=fixedPlacement(start,end,baseZ,.0002,2000)
  return spec?{radius:spec.size/2,at:spec.at}:null
}
// Native Ico Sphere at subdivisions=2 has poles at radius ±Z, verified in
// Blender 4.3.2. The circle is its nominal diameter guide, not its faceted silhouette.
export const icoSpherePlacementSpec=spherePlacementSpec
// Same circle placement contract, with a deliberately fixed native height
// equal to diameter. Blender's native cylinder depth is limited to 1000.
export function cylinderPlacementSpec(start,end,baseZ){
  const spec=fixedPlacement(start,end,baseZ,.0002,1000)
  return spec?{radius:spec.size/2,depth:spec.size,at:spec.at}:null
}
// Native interactive Add has separate base and height aspect settings.
// Keep our world XY base fixed circular, then confirm numeric Z height.
export function cylinderFootprintSpec(start,end,baseZ){
  if(!coordinate(start)||!coordinate(end)||!Number.isFinite(baseZ)||start[2]!==baseZ||end[2]!==baseZ)return null
  const x=end[0]-start[0],y=end[1]-start[1],radius=Math.fround(Math.max(Math.abs(x),Math.abs(y)))/2
  if(radius<.0001||radius>1000)return null
  const at=[Math.fround(start[0]+(x<0?-1:1)*radius),Math.fround(start[1]+(y<0?-1:1)*radius),baseZ]
  if(!coordinate(at)||at.slice(0,2).some(v=>Math.abs(v)+radius>10000||Math.fround(v-radius)===Math.fround(v+radius)))return null
  return {radius,at}
}
// With the existing explicitly fixed circular footprint, native centered
// base doubles its bounding square about the mouse-down point (the radius
// doubles rather than producing an ellipse). Also used by centered Cone;
// Shift-to-free is a separate lane.
export function centeredTopCylinderFootprintSpec(start,end,baseZ){
  if(!coordinate(start)||!coordinate(end)||start[2]!==baseZ||end[2]!==baseZ)return null
  const radius=Math.fround(Math.max(Math.abs(end[0]-start[0]),Math.abs(end[1]-start[1])))
  if(radius<.0001||radius>1000||!coordinate(start)||start.slice(0,2).some(v=>Math.abs(v)+radius>10000||Math.fround(v-radius)===Math.fround(v+radius)))return null
  return {radius,at:[Math.fround(start[0]),Math.fround(start[1]),baseZ]}
}
export function cylinderHeightSpec(footprint,height){
  if(!footprint||!coordinate(footprint.at)||![footprint.radius,height].every(v=>Number.isFinite(v)&&v>=.0001&&v<=1000))return null
  const h=Math.fround(height),[x,y,z]=footprint.at,at=[x,y,Math.fround(z+h/2)]
  if(!coordinate(at)||Math.abs(at[2])+h/2>10000||Math.fround(at[2]-h/2)===Math.fround(at[2]+h/2))return null
  return {radius:footprint.radius,depth:height,at}
}
// Blender 4.3.2's top-orthographic depth fallback maps the chosen
// view diagonal to the normal and draws the depth in cavalier projection.
// Only canonical +Z top (screen right=+X, screen up=+Y) is adapted here.
// Signed depth is enabled only for the explicitly opted-in Object Top tools.
const topDiagonal=Math.SQRT1_2
export function canonicalTopDepthProjection(anchor,project){
  if(!coordinate(anchor)||typeof project!=='function')return false
  const [x,y,z]=anchor,a=project(anchor),u=project([x+1,y,z]),v=project([x,y+1,z])
  if(![a,u,v].every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)))return false
  const dx=u.x-a.x,dy=a.y-v.y
  if(dx<=0||dy<=0)return false
  const epsilon=Math.max(dx,dy)*1e-5
  return Math.abs(dx-dy)<=epsilon&&Math.abs(u.y-a.y)<=epsilon&&Math.abs(v.x-a.x)<=epsilon
}
function mouseHeight(footprint,anchor,cursor){
  if(!coordinate(anchor)||!coordinate(cursor)||!footprint||anchor[2]!==footprint.at?.[2]||cursor[2]!==anchor[2])return null
  return Math.fround(((cursor[0]-anchor[0])+(cursor[1]-anchor[1]))*topDiagonal)
}
export function circularMouseHeightSpec(footprint,anchor,cursor){
  return cylinderHeightSpec(footprint,mouseHeight(footprint,anchor,cursor))
}
export function boxMouseHeightSpec(footprint,anchor,cursor){
  return boxPlacementSpec(footprint,mouseHeight(footprint,anchor,cursor))
}
// Native top-view free-depth can move away from the viewer as well.
// Keep dimensions positive: native confirmation flips local Y and Z on
// negative depth. Only the certified Object Top lane consumes this helper.
function topSignedMouseHeightSpec(footprint,anchor,cursor,placementSpec){
  const signed=mouseHeight(footprint,anchor,cursor)
  if(!Number.isFinite(signed)||signed===0)return null
  const depthSign=Math.sign(signed)
  const input=depthSign<0?{...footprint,at:[footprint.at[0],footprint.at[1],-footprint.at[2]]}:footprint
  const spec=placementSpec(input,Math.abs(signed))
  return spec?{...spec,at:depthSign<0?[spec.at[0],spec.at[1],-spec.at[2]]:spec.at,depthSign}:null
}
export const topBoxSignedMouseHeightSpec=(f,a,c)=>topSignedMouseHeightSpec(f,a,c,boxPlacementSpec)
// Native fixed depth normalizes the existing signed nonzero normal delta
// to the largest dimension of the frozen base; the raw drag only selects sign.
export function fixedTopBoxMouseHeightSpec(footprint,anchor,cursor){
  const result=topSignedMouseHeightSpec(footprint,anchor,cursor,(f)=>boxPlacementSpec(f,Math.max(f.width,f.depth)))
  return result?{...result,fixedDepth:true}:null
}
export function centeredTopBoxMouseHeightSpec(footprint,anchor,cursor,fixed=false){
  const signed=mouseHeight(footprint,anchor,cursor)
  // Source L428–440: fixed depth is already normalized to the full physical
  // height. Centered fixed mode uses half-delta on each side, not double height.
  const height=fixed?Math.max(footprint?.width,footprint?.depth):Math.fround(Math.abs(signed)*2)
  if(!Number.isFinite(signed)||signed===0||!coordinate(footprint?.at)||![footprint.width,footprint.depth,height].every(v=>Number.isFinite(v)&&v>=.0001&&v<=1000))return null
  const [x,y,z]=footprint.at,half=height/2
  if(Math.abs(z)+half>10000||Math.fround(z-half)===Math.fround(z+half))return null
  return {width:footprint.width,depth:footprint.depth,height,at:[x,y,Math.fround(z)],depthSign:Math.sign(signed),centerDepth:true,...(fixed?{fixedDepth:true}:{})}
}
export function centeredTopCylinderMouseHeightSpec(footprint,anchor,cursor){
  const signed=mouseHeight(footprint,anchor,cursor),depth=Math.fround(Math.abs(signed)*2)
  if(!Number.isFinite(signed)||signed===0||!coordinate(footprint?.at)||![footprint.radius,depth].every(v=>Number.isFinite(v)&&v>=.0001&&v<=1000))return null
  const [x,y,z]=footprint.at,half=depth/2
  if(Math.abs(z)+half>10000||Math.fround(z-half)===Math.fround(z+half))return null
  return {radius:footprint.radius,depth,at:[x,y,Math.fround(z)],depthSign:Math.sign(signed),centerDepth:true}
}
export const topCylinderSignedMouseHeightSpec=(f,a,c)=>topSignedMouseHeightSpec(f,a,c,cylinderHeightSpec)
// Sharing a circular footprint does not share a preview: Cone draws a single
// signed apex and four generators, whereas Cylinder draws a parallel upper ring.
export function topObjectSignedDepthSpec(kind,footprint,anchor,cursor){
  if(kind==='cube')return topBoxSignedMouseHeightSpec(footprint,anchor,cursor)
  if(kind==='cylinder'||kind==='cone')return topCylinderSignedMouseHeightSpec(footprint,anchor,cursor)
  return null
}
// Canonical camera frame is screen right, screen up, towards viewer.
// The native cardinal local box basis differs by in-plane signed permutation;
// front/back swap width and depth. Side/left/bottom/top keep them.
const boxFrames={
  top:[1,2,3],front:[1,3,-2],side:[2,3,1],back:[-1,3,2],left:[-2,3,-1],bottom:[1,-2,-3]
}
const depthPlaneFrame=(p,view)=>boxFrames[view].map(axis=>Math.sign(axis)*p[Math.abs(axis)-1])
function depthPlaneWorld(p,view){
  const out=[];boxFrames[view].forEach((axis,i)=>out[Math.abs(axis)-1]=Math.sign(axis)*p[i]);return out
}
const swappedBoxAxes=view=>view==='front'||view==='back'
const localBoxDimensions=(spec,view)=>swappedBoxAxes(view)?{width:spec.depth,depth:spec.width}:{width:spec.width,depth:spec.depth}
export function cardinalBoxFootprintSpec(start,end,base,view){
  if(!Object.hasOwn(boxFrames,view)||!coordinate(start)||!coordinate(end))return null
  const f=boxFootprintSpec(depthPlaneFrame(start,view),depthPlaneFrame(end,view),Math.sign(boxFrames[view][2])*base)
  return f?{...localBoxDimensions(f,view),at:depthPlaneWorld(f.at,view)}:null
}
export function cardinalBoxMouseHeightSpec(footprint,anchor,cursor,view){
  if(!Object.hasOwn(boxFrames,view)||!footprint||!coordinate(footprint.at)||!coordinate(anchor)||!coordinate(cursor))return null
  const b=boxMouseHeightSpec({...localBoxDimensions(footprint,view),at:depthPlaneFrame(footprint.at,view)},
    depthPlaneFrame(anchor,view),depthPlaneFrame(cursor,view))
  return b?{...localBoxDimensions(b,view),height:b.height,at:depthPlaneWorld(b.at,view)}:null
}
// Native modifiers operate in the orthographic frame. Keep the same
// local physical dimension ordering for the signed cardinal primitive basis.
export function cardinalBoxModifierFootprintSpec(start,end,base,view,centered,fixed){
  if(!Object.hasOwn(boxFrames,view)||!coordinate(start)||!coordinate(end))return null
  const fn=centered?(fixed?fixedCenteredTopBoxFootprintSpec:centeredTopBoxFootprintSpec):fixed?fixedTopBoxFootprintSpec:boxFootprintSpec
  const f=fn(depthPlaneFrame(start,view),depthPlaneFrame(end,view),Math.sign(boxFrames[view][2])*base)
  return f?{...localBoxDimensions(f,view),at:depthPlaneWorld(f.at,view)}:null
}
export function cardinalBoxModifierMouseHeightSpec(footprint,anchor,cursor,view,centered,fixed){
  if(!Object.hasOwn(boxFrames,view)||!footprint||!coordinate(footprint.at)||!coordinate(anchor)||!coordinate(cursor))return null
  const fn=centered?(f,a,b)=>centeredTopBoxMouseHeightSpec(f,a,b,fixed):fixed?fixedTopBoxMouseHeightSpec:topBoxSignedMouseHeightSpec
  const b=fn({...localBoxDimensions(footprint,view),at:depthPlaneFrame(footprint.at,view)},
    depthPlaneFrame(anchor,view),depthPlaneFrame(cursor,view))
  return b?{...localBoxDimensions(b,view),height:b.height,at:depthPlaneWorld(b.at,view),depthSign:b.depthSign,
    ...(b.centerDepth?{centerDepth:true}:{}),...(b.fixedDepth?{fixedDepth:true}:{})}:null
}
export function cardinalBoxSignedMouseHeightSpec(footprint,anchor,cursor,view){
  if(!Object.hasOwn(boxFrames,view)||!footprint||!coordinate(footprint.at)||!coordinate(anchor)||!coordinate(cursor))return null
  const b=topBoxSignedMouseHeightSpec({...localBoxDimensions(footprint,view),at:depthPlaneFrame(footprint.at,view)},
    depthPlaneFrame(anchor,view),depthPlaneFrame(cursor,view))
  return b?{...localBoxDimensions(b,view),height:b.height,at:depthPlaneWorld(b.at,view),depthSign:b.depthSign}:null
}
export function canonicalCardinalDepthProjection(anchor,project,view){
  return Object.hasOwn(boxFrames,view)&&coordinate(anchor)&&canonicalTopDepthProjection(depthPlaneFrame(anchor,view),p=>project(depthPlaneWorld(p,view)))
}
// Independent circular base retains the signed native bounding-square
// drag but leaves the second step's depth unconstrained by its diameter.
export function cardinalCircularFootprintSpec(start,end,base,view){
  if(!Object.hasOwn(boxFrames,view)||!coordinate(start)||!coordinate(end))return null
  const f=cylinderFootprintSpec(depthPlaneFrame(start,view),depthPlaneFrame(end,view),Math.sign(boxFrames[view][2])*base)
  return f?{radius:f.radius,at:depthPlaneWorld(f.at,view)}:null
}
// Centered fixed-circle base and free depth use the signed orthographic
// coordinates just like the already-certified rectangular modifier lane.
export function cardinalCenteredCircularFootprintSpec(start,end,base,view){
  if(!Object.hasOwn(boxFrames,view)||!coordinate(start)||!coordinate(end))return null
  const f=centeredTopCylinderFootprintSpec(depthPlaneFrame(start,view),depthPlaneFrame(end,view),Math.sign(boxFrames[view][2])*base)
  return f?{radius:f.radius,at:depthPlaneWorld(f.at,view)}:null
}
export function cardinalCenteredCircularMouseHeightSpec(footprint,anchor,cursor,view){
  if(!Object.hasOwn(boxFrames,view)||!footprint||!coordinate(footprint.at)||!coordinate(anchor)||!coordinate(cursor))return null
  const d=centeredTopCylinderMouseHeightSpec({...footprint,at:depthPlaneFrame(footprint.at,view)},
    depthPlaneFrame(anchor,view),depthPlaneFrame(cursor,view))
  return d?{radius:d.radius,depth:d.depth,at:depthPlaneWorld(d.at,view),depthSign:d.depthSign,centerDepth:true}:null
}
export function cardinalCircularMouseHeightSpec(footprint,anchor,cursor,view){
  if(!Object.hasOwn(boxFrames,view)||!footprint||!coordinate(footprint.at)||!coordinate(anchor)||!coordinate(cursor))return null
  const d=circularMouseHeightSpec({...footprint,at:depthPlaneFrame(footprint.at,view)},
    depthPlaneFrame(anchor,view),depthPlaneFrame(cursor,view))
  return d?{radius:d.radius,depth:d.depth,at:depthPlaneWorld(d.at,view)}:null
}
export function cardinalCircularSignedMouseHeightSpec(footprint,anchor,cursor,view){
  if(!Object.hasOwn(boxFrames,view)||!footprint||!coordinate(footprint.at)||!coordinate(anchor)||!coordinate(cursor))return null
  const d=topCylinderSignedMouseHeightSpec({...footprint,at:depthPlaneFrame(footprint.at,view)},
    depthPlaneFrame(anchor,view),depthPlaneFrame(cursor,view))
  return d?{radius:d.radius,depth:d.depth,at:depthPlaneWorld(d.at,view),depthSign:d.depthSign}:null
}
export const frontBoxFootprintSpec=(a,b,y)=>cardinalBoxFootprintSpec(a,b,y,'front')
export const frontBoxMouseHeightSpec=(f,a,b)=>cardinalBoxMouseHeightSpec(f,a,b,'front')
export const canonicalFrontDepthProjection=(a,p)=>canonicalCardinalDepthProjection(a,p,'front')
export const rightBoxFootprintSpec=(a,b,x)=>cardinalBoxFootprintSpec(a,b,x,'side')
export const rightBoxMouseHeightSpec=(f,a,b)=>cardinalBoxMouseHeightSpec(f,a,b,'side')
export const canonicalRightDepthProjection=(a,p)=>canonicalCardinalDepthProjection(a,p,'side')
function cardinalBoxGuidePoints(spec,view){
  const [x,y,z]=depthPlaneFrame(spec.at,view),screen=localBoxDimensions(spec,view),dx=screen.width/2,dy=screen.depth/2
  return [[x-dx,y-dy,z],[x+dx,y-dy,z],[x+dx,y+dy,z],[x-dx,y+dy,z]].map(p=>depthPlaneWorld(p,view))
}
// Cone's bottom diameter and fixed height are identical to Cylinder's
// placement envelope; its native top radius is a separate fixed zero.
export function conePlacementSpec(start,end,baseZ){
  return cylinderPlacementSpec(start,end,baseZ)
}
// Placement apex follows the certified native local +Z axis for each view.
export function conePlacementApex(spec,view){
  const [x,y,z]=spec.at,h=spec.radius
  return view==='front'?[x,y-h,z]:view==='side'?[x+h,y,z]:view==='back'?[x,y+h,z]:view==='left'?[x-h,y,z]:view==='bottom'?[x,y,z-h]:[x,y,z+h]
}
// Object Cylinder and Cone in the six canonical views. No fixed/Edit/
// oblique lane or noncircular Shift is enabled by this capability.
export function supportsRoundCenter(s){
  return s?.display==='object'&&s.mouseDepth===true&&Object.hasOwn(boxFrames,s.view)&&((s.kind==='cylinder'&&s.independentCylinder===true)||s.kind==='cone')
}
const ns='http://www.w3.org/2000/svg'
export function mountCubePlacement({canvas,host,enabled,scope,view,worldAt,project,preview,commit,cancel}){
  const doc=canvas.ownerDocument,win=doc.defaultView
  const overlay=doc.createElementNS(ns,'svg'),polygon=doc.createElementNS(ns,'polygon'),coneWire=doc.createElementNS(ns,'path')
  const depthTop=doc.createElementNS(ns,'polyline'),depthWire=doc.createElementNS(ns,'path')
  overlay.classList.add('cube-placement-guide');overlay.setAttribute('aria-hidden','true')
  Object.assign(overlay.style,{position:'absolute',inset:'0',width:'100%',height:'100%',display:'none',pointerEvents:'none',zIndex:5})
  polygon.setAttribute('fill','rgba(243,180,82,.15)');polygon.setAttribute('stroke','#f3b452')
  polygon.setAttribute('stroke-width','1.5');polygon.setAttribute('stroke-dasharray','5 3')
  coneWire.setAttribute('class','cone-placement-wire');coneWire.setAttribute('fill','none')
  coneWire.setAttribute('stroke','#f3b452');coneWire.setAttribute('stroke-dasharray','3 3')
  coneWire.setAttribute('stroke-width','1')
  depthTop.setAttribute('class','cylinder-depth-top')
  depthTop.setAttribute('fill','rgba(243,180,82,.09)');depthTop.setAttribute('stroke','#f3b452');depthTop.setAttribute('stroke-width','1.5')
  depthWire.setAttribute('class','cylinder-depth-wire');depthWire.setAttribute('fill','none');depthWire.setAttribute('stroke','#f3b452');depthWire.setAttribute('stroke-width','1.2')
  overlay.append(polygon,coneWire,depthWire,depthTop);host.append(overlay)
  let drag=null,depthStage=null,retired=null
  function hideDepth(){depthTop.removeAttribute('points');depthWire.removeAttribute('d')}
  function hide(){overlay.style.display='none';delete overlay.dataset.stage;delete overlay.dataset.plane;polygon.removeAttribute('points');coneWire.removeAttribute('d');hideDepth()}
  function clear(retire=true){
    const d=drag;drag=null;depthStage=null;hide()
    if(d){if(retire)retired=d.id;if(canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id)}
  }
  function abort(message){const s=drag?.scope??depthStage?.scope??scope();clear();if(s)cancel(s,message)}
  const consume=e=>{e.preventDefault();e.stopImmediatePropagation()}
  const current=()=>{
    const s=scope()
    return drag&&s===drag.scope&&enabled()&&sameProportionalViewStamp(drag.view,view())
  }
  const basePlane=s=>s.rightFixed||s.leftFixed?s.baseX:s.frontFixed||s.backFixed?s.baseY:s.baseZ
  const boxModifierScope=s=>(s?.display==='object'||s?.display==='edit')&&s.kind==='cube'&&s.rectangle&&s.mouseDepth&&Object.hasOwn(boxFrames,s.view)
  const centerScope=s=>boxModifierScope(s)||supportsRoundCenter(s)
  const fixedView=s=>s.rightFixed?'side':s.leftFixed?'left':s.frontFixed?'front':s.backFixed?'back':s.bottomFixed?'bottom':'top'
  function evaluate(e){
    if(!current())return null
    const p=worldAt(e,basePlane(drag.scope),fixedView(drag.scope))
    if(!p)return null
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return {small:true}
    const rectangle=drag.scope.kind==='cube'&&drag.scope.rectangle===true
    const circularDepth=(drag.scope.kind==='cylinder'&&drag.scope.independentCylinder===true)||(drag.scope.kind==='cone'&&drag.scope.mouseDepth===true)
    const sphere=drag.scope.kind==='uv_sphere',ico=drag.scope.kind==='ico_sphere',cylinder=drag.scope.kind==='cylinder',cone=drag.scope.kind==='cone',round=sphere||ico||cylinder||cone
    const spec=rectangle?(boxModifierScope(drag.scope)?cardinalBoxModifierFootprintSpec(drag.start,p,basePlane(drag.scope),fixedView(drag.scope),drag.centered,drag.fixedAspect):cardinalBoxFootprintSpec(drag.start,p,basePlane(drag.scope),fixedView(drag.scope))):circularDepth?(supportsRoundCenter(drag.scope)&&drag.centered?cardinalCenteredCircularFootprintSpec(drag.start,p,basePlane(drag.scope),fixedView(drag.scope)):cardinalCircularFootprintSpec(drag.start,p,basePlane(drag.scope),fixedView(drag.scope))):(cone||cylinder)&&drag.scope.frontFixed?frontCylinderPlacementSpec(drag.start,p,drag.scope.baseY):(cone||cylinder)&&drag.scope.rightFixed?rightCylinderPlacementSpec(drag.start,p,drag.scope.baseX):(cone||cylinder)&&drag.scope.backFixed?backCylinderPlacementSpec(drag.start,p,drag.scope.baseY):(cone||cylinder)&&drag.scope.leftFixed?leftCylinderPlacementSpec(drag.start,p,drag.scope.baseX):(cone||cylinder)&&drag.scope.bottomFixed?bottomCylinderPlacementSpec(drag.start,p,drag.scope.baseZ):(sphere||ico)&&drag.scope.frontFixed?frontSpherePlacementSpec(drag.start,p,drag.scope.baseY):(sphere||ico)&&drag.scope.rightFixed?rightSpherePlacementSpec(drag.start,p,drag.scope.baseX):(sphere||ico)&&drag.scope.backFixed?backSpherePlacementSpec(drag.start,p,drag.scope.baseY):(sphere||ico)&&drag.scope.leftFixed?leftSpherePlacementSpec(drag.start,p,drag.scope.baseX):(sphere||ico)&&drag.scope.bottomFixed?bottomSpherePlacementSpec(drag.start,p,drag.scope.baseZ):drag.scope.bottomFixed?bottomCubePlacementSpec(drag.start,p,drag.scope.baseZ):drag.scope.rightFixed?rightCubePlacementSpec(drag.start,p,drag.scope.baseX):drag.scope.leftFixed?leftCubePlacementSpec(drag.start,p,drag.scope.baseX):drag.scope.frontFixed?frontCubePlacementSpec(drag.start,p,drag.scope.baseY):drag.scope.backFixed?backCubePlacementSpec(drag.start,p,drag.scope.baseY):sphere?spherePlacementSpec(drag.start,p,drag.scope.baseZ):ico?icoSpherePlacementSpec(drag.start,p,drag.scope.baseZ):cylinder?cylinderPlacementSpec(drag.start,p,drag.scope.baseZ):cone?conePlacementSpec(drag.start,p,drag.scope.baseZ):cubePlacementSpec(drag.start,p,drag.scope.baseZ)
    if(!spec)return {small:true}
    const [x,y,z]=spec.at,h=round?spec.radius:spec.size/2
    const dx=rectangle?spec.width/2:h,dy=rectangle?spec.depth/2:h,bottom=drag.scope.bottomFixed?drag.scope.baseZ:rectangle||circularDepth?z:z-h
    // This polygon is a placement guide, not generated/blender mesh data.
    // A 32-point world circle represents the nominal radius, not a faceted silhouette.
    const points=rectangle?cardinalBoxGuidePoints(spec,fixedView(drag.scope)):(sphere||ico||cylinder||cone)&&(drag.scope.frontFixed||drag.scope.rightFixed||drag.scope.backFixed||drag.scope.leftFixed)?Array.from({length:32},(_,i)=>{
      const a=i*Math.PI/16;return drag.scope.frontFixed||drag.scope.backFixed?[x+h*Math.cos(a),drag.scope.baseY,z+h*Math.sin(a)]:[drag.scope.baseX,y+h*Math.cos(a),z+h*Math.sin(a)]
    }):drag.scope.rightFixed||drag.scope.leftFixed?[[drag.scope.baseX,y-h,z-h],[drag.scope.baseX,y+h,z-h],[drag.scope.baseX,y+h,z+h],[drag.scope.baseX,y-h,z+h]]:drag.scope.frontFixed||drag.scope.backFixed?[[x-h,drag.scope.baseY,z-h],[x+h,drag.scope.baseY,z-h],[x+h,drag.scope.baseY,z+h],[x-h,drag.scope.baseY,z+h]]:round?Array.from({length:32},(_,i)=>{
      const a=i*Math.PI/16;return [x+h*Math.cos(a),y+h*Math.sin(a),bottom]
    }):[[x-dx,y-dy,bottom],[x+dx,y-dy,bottom],[x+dx,y+dy,bottom],[x-dx,y+dy,bottom]]
    const corners=points.map(project)
    if(corners.some(p=>!p))return {small:true}
    const apex=cone&&!circularDepth?project(conePlacementApex(spec,fixedView(drag.scope))):null
    if(cone&&!circularDepth&&!apex)return {small:true}
    return {spec,corners,apex,anchor:p}
  }
  const pointsAttr=points=>points.map(p=>p.x+','+p.y).join(' ')
  function depthCurrent(){return depthStage&&scope()===depthStage.scope&&enabled()&&sameProportionalViewStamp(depthStage.view,view())}
  function depthEvaluate(e){
    if(!depthCurrent())return null
    const axisView=fixedView(depthStage.scope)
    const p=worldAt(e,basePlane(depthStage.scope),axisView)
    if(!p)return null
    const box=depthStage.scope.kind==='cube'
    const bidirectional=axisView==='top'&&(depthStage.scope.display==='object'||depthStage.scope.display==='edit')
    const spec=supportsRoundCenter(depthStage.scope)&&depthStage.centered?cardinalCenteredCircularMouseHeightSpec(depthStage.footprint,depthStage.anchor,p,axisView):boxModifierScope(depthStage.scope)?cardinalBoxModifierMouseHeightSpec(depthStage.footprint,depthStage.anchor,p,axisView,depthStage.centered,depthStage.fixedAspect):bidirectional?topObjectSignedDepthSpec(depthStage.scope.kind,depthStage.footprint,depthStage.anchor,p):
      (box?cardinalBoxSignedMouseHeightSpec:((depthStage.scope.display==='object'||depthStage.scope.display==='edit')?cardinalCircularSignedMouseHeightSpec:cardinalCircularMouseHeightSpec))(depthStage.footprint,depthStage.anchor,p,axisView)
    if(!spec)return {small:true}
    // For top orthographic view, flatten the upper rim into the base plane
    // then offset its display by depth along the native chosen diagonal.
    const height=(box?spec.height:spec.depth)*(spec.depthSign??1)
    const [x,y,z]=depthPlaneFrame(depthStage.footprint.at,axisView),shift=height*topDiagonal/(spec.centerDepth?2:1)
    const base=project(depthPlaneWorld([x,y,z],axisView)),top=project(depthPlaneWorld([x+shift,y+shift,z],axisView))
    if(!base||!top)return {small:true}
    const corners=depthStage.corners.map(q=>({x:q.x+top.x-base.x,y:q.y+top.y-base.y}))
    return {spec:supportsRoundCenter(depthStage.scope)&&depthStage.baseCentered?{...spec,centerBase:true}:spec,corners,apex:top,height}
  }
  function drawDepth(result){
    const cone=depthStage.scope.kind==='cone',box=depthStage.scope.kind==='cube'
    depthTop.setAttribute('class',box?'box-depth-top':'cylinder-depth-top')
    depthWire.setAttribute('class',box?'box-depth-wire':'cylinder-depth-wire')
    overlay.dataset.kind=box?'box':cone?'cone-base':'cylinder-base';overlay.dataset.stage='depth';overlay.dataset.plane=depthStage.scope.frontFixed||depthStage.scope.backFixed?'XZ':depthStage.scope.rightFixed||depthStage.scope.leftFixed?'YZ':'XY';overlay.style.display='block'
    polygon.setAttribute('points',pointsAttr(depthStage.corners))
    if(!result?.spec){
      hideDepth();coneWire.removeAttribute('d')
      preview({stage:'depth',height:null,centered:!!depthStage.centered,fixedAspect:!!depthStage.fixedAspect});return
    }
    // Same native fallback diagonal as Cylinder. A cone has a single top
    // point, not an upper ring; show the four base-to-apex generators.
    if(cone){
      hideDepth()
      const a=result.apex
      coneWire.setAttribute('d',[0,8,16,24].map(i=>{
        const b=depthStage.corners[i];return `M${a.x} ${a.y}L${b.x} ${b.y}`
      }).join(' '))
    }else{
      coneWire.removeAttribute('d')
      depthTop.setAttribute('points',pointsAttr([...result.corners,result.corners[0]]))
      depthWire.setAttribute('d',(box?[0,1,2,3]:[0,8,16,24]).map(i=>{
        const a=depthStage.corners[i],b=result.corners[i];return `M${a.x} ${a.y}L${b.x} ${b.y}`
      }).join(' '))
    }
    preview({stage:'depth',height:result.height,centered:!!result.spec.centerDepth,fixedAspect:!!result.spec.fixedDepth})
  }
  function beginDepth(s,result,stamp,id,centered,fixedAspect,last){
    const axisView=fixedView(s)
    if(!canonicalCardinalDepthProjection(result.anchor,project,axisView)){cancel(s,'鼠标定深需要未滚转的标准正交视图');return}
    depthStage={scope:s,view:stamp,id,anchor:result.anchor,footprint:result.spec,corners:result.corners,centered,baseCentered:centered,fixedAspect,last}
    drawDepth(null)
  }
  function down(e){
    if(retired===e.pointerId)retired=null
    if(depthStage){
      consume(e);retired=e.pointerId
      if(e.pointerId!==depthStage.id||e.pointerType!=='mouse'||e.button!==0||e.ctrlKey||(e.altKey&&!centerScope(depthStage.scope))||(e.shiftKey&&!boxModifierScope(depthStage.scope))||e.metaKey){abort('定高已取消');return}
      const result=depthEvaluate(e)
      if(!result){abort('放置范围或视角已变化');return}
      if(!result.spec){drawDepth(result);return}
      const s=depthStage.scope;clear(false);commit(s,result.spec);return
    }
    if(!enabled()&&!drag)return
    consume(e)
    if(drag||e.pointerType!=='mouse'||e.button!==0||e.ctrlKey||e.altKey||e.shiftKey||e.metaKey){abort('放置已取消');return}
    canvas.focus({preventScroll:true})
    const s=scope(),stamp=view(),start=s&&worldAt(e,basePlane(s),fixedView(s))
    if(!s||!stamp||!start){abort('当前视角或平面不能放置');return}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start,scope:s,view:stamp,centered:false,fixedAspect:false,last:e}
    try{canvas.setPointerCapture(e.pointerId)}catch{abort('无法捕获放置指针')}
  }
  function move(e){
    if(depthStage){
      consume(e)
      if(e.pointerId!==depthStage.id||e.buttons!==0)return
      depthStage.last=e
      const result=depthEvaluate(e)
      if(!result){abort('放置范围或视角已变化');return}
      drawDepth(result);return
    }
    if(!drag)return
    consume(e)
    if(e.pointerId!==drag.id)return
    if(!(e.buttons&1)){abort('放置拖动已中断');return}
    drag.last=e;drawBase(e)
  }
  function drawBase(e){
    const result=evaluate(e)
    if(!result){abort('放置范围或视角已变化');return}
    if(result.small){hide();preview(null);return}
    overlay.dataset.kind=drag.scope.rectangle===true?'box':drag.scope.kind==='cone'&&drag.scope.mouseDepth?'cone-base':drag.scope.independentCylinder===true?'cylinder-base':drag.scope.kind??'cube'
    overlay.dataset.plane=drag.scope.rightFixed||drag.scope.leftFixed?'YZ':drag.scope.frontFixed||drag.scope.backFixed?'XZ':'XY'
    polygon.setAttribute('points',pointsAttr(result.corners));overlay.style.display='block'
    if(result.apex){
      const a=result.apex
      coneWire.setAttribute('d',[0,8,16,24].map(i=>`M${a.x} ${a.y}L${result.corners[i].x} ${result.corners[i].y}`).join(' '))
    }else coneWire.removeAttribute('d')
    preview(centerScope(drag.scope)?{...result.spec,baseCentered:drag.centered,baseFixed:drag.fixedAspect}:result.spec)
  }
  function up(e){
    if(!drag){if(retired===e.pointerId||depthStage?.id===e.pointerId){consume(e);retired=null}return}
    consume(e)
    if(e.pointerId!==drag.id)return
    const s=drag.scope,stamp=drag.view,id=drag.id,centered=drag.centered,fixedAspect=drag.fixedAspect,result=e.button===0?evaluate(e):null
    clear(false)
    if(!result?.spec){cancel(s,'未形成有效的拖动几何体');return}
    if(s.mouseDepth){beginDepth(s,result,stamp,id,centered,fixedAspect,e);return}
    commit(s,result.spec)
  }
  // Native modal origin toggle applies only to the current stage. The base
  // lock carries a held Alt into depth; key release restores the initial corner origin.
  function centerKey(e){
    const active=drag??depthStage
    if(!active||!centerScope(active.scope))return
    const alt=e.key==='Alt',shift=e.key==='Shift'
    const combo=(alt||shift)&&(e.ctrlKey||e.metaKey)||(['Control','Meta'].includes(e.key)&&(active.centered||active.fixedAspect||e.altKey||e.shiftKey))
    if(combo){consume(e);abort('组合修饰键不支持，放置已取消');return}
    if(shift&&supportsRoundCenter(active.scope)){consume(e);abort('圆形底面 Shift 自由比例可能生成非圆截面，暂不支持');return}
    if(!alt&&!shift)return
    consume(e)
    if(alt)active.centered=e.type==='keydown'
    else active.fixedAspect=e.type==='keydown'
    if(drag){drawBase(active.last);return}
    const result=depthEvaluate(active.last)
    if(!result){abort('放置范围或视角已变化');return}
    drawDepth(result)
  }
  function lost(e){if(drag?.id===e.pointerId)abort('放置指针已中断')}
  function wheel(e){if(drag||depthStage){consume(e);abort('调整视图，放置已取消')}}
  function interrupt(){if(drag||depthStage)abort('放置视图或焦点已变化')}
  function stageLeave(){if(depthStage)abort('定高指针已离开视口')}
  function pointerCancel(e){if(depthStage?.id===e.pointerId)abort('定高指针已中断');else lost(e)}
  const listeners=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',pointerCancel],['pointerleave',stageLeave],['lostpointercapture',lost],['blur',interrupt]]
  for(const [name,fn]of listeners)canvas.addEventListener(name,fn,true)
  canvas.addEventListener('wheel',wheel,{capture:true,passive:false})
  win?.addEventListener('resize',interrupt);win?.addEventListener('blur',interrupt);win?.addEventListener('keydown',centerKey,true);win?.addEventListener('keyup',centerKey,true)
  return {clear,close(){clear();for(const [name,fn]of listeners)canvas.removeEventListener(name,fn,true);canvas.removeEventListener('wheel',wheel,true);win?.removeEventListener('resize',interrupt);win?.removeEventListener('blur',interrupt);win?.removeEventListener('keydown',centerKey,true);win?.removeEventListener('keyup',centerKey,true);overlay.remove()}}
}
