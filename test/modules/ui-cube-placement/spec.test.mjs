import test from 'node:test'
import assert from 'node:assert/strict'
import {cardinalCenteredCircularFootprintSpec,cardinalCenteredCircularMouseHeightSpec,supportsRoundCenter,centeredTopCylinderFootprintSpec,centeredTopCylinderMouseHeightSpec,cardinalBoxModifierFootprintSpec,cardinalBoxModifierMouseHeightSpec,fixedCenteredTopBoxFootprintSpec,fixedTopBoxFootprintSpec,fixedTopBoxMouseHeightSpec,centeredTopBoxFootprintSpec,centeredTopBoxMouseHeightSpec,cardinalCircularSignedMouseHeightSpec,cardinalBoxSignedMouseHeightSpec,topObjectSignedDepthSpec,topCylinderSignedMouseHeightSpec,topBoxSignedMouseHeightSpec,cardinalCircularFootprintSpec,cardinalCircularMouseHeightSpec,cardinalBoxFootprintSpec,cardinalBoxMouseHeightSpec,canonicalCardinalDepthProjection,rightBoxFootprintSpec,rightBoxMouseHeightSpec,canonicalRightDepthProjection,frontBoxFootprintSpec,frontBoxMouseHeightSpec,canonicalFrontDepthProjection,cubePlacementSpec,bottomCubePlacementSpec,frontSpherePlacementSpec,rightSpherePlacementSpec,frontCylinderPlacementSpec,rightCylinderPlacementSpec,backCylinderPlacementSpec,leftCylinderPlacementSpec,bottomCylinderPlacementSpec,backSpherePlacementSpec,leftSpherePlacementSpec,bottomSpherePlacementSpec,frontCubePlacementSpec,rightCubePlacementSpec,backCubePlacementSpec,leftCubePlacementSpec,spherePlacementSpec,cylinderPlacementSpec,conePlacementSpec,conePlacementApex,icoSpherePlacementSpec,boxFootprintSpec,boxPlacementSpec,cylinderFootprintSpec,cylinderHeightSpec,canonicalTopDepthProjection,circularMouseHeightSpec,boxMouseHeightSpec,editCubeTranslationMatrix,editCubeSimilarityMatrix} from '../../../src/modules/ui-cube-placement/cube-placement.mjs'
test('fixed cube uses larger world-plane delta, signed corner anchoring, and cursor Z bottom',()=>{
  assert.deepEqual(cubePlacementSpec([1,2,1.5],[3,3,1.5],1.5),{size:2,at:[2,3,2.5]})
  assert.deepEqual(cubePlacementSpec([1,2,-2],[-2,4,-2],-2),{size:3,at:[-.5,3.5,-.5]})
})
test('reject invalid plane, zero-length gesture, unsupported size or world bounds',()=>{
  for(const args of [
    [[0,0,0],[0,0,0],0],[[0,0,0],[1001,0,0],0],[[0,0,0],[1,2,2],0],
    [[9999,1,0],[9999,4,0],0],[[0,0,9999],[2,4,9999],9999],
    [[0,0,0],[NaN,1,0],0],
  ])assert.equal(cubePlacementSpec(...args),null)
})

test('UV Sphere uses signed bounding-square diameter, radius and cursor-bottom center',()=>{
  assert.deepEqual(spherePlacementSpec([1,2,1.5],[3,3,1.5],1.5),{radius:1,at:[2,3,2.5]})
  assert.deepEqual(spherePlacementSpec([1,2,-2],[-2,4,-2],-2),{radius:1.5,at:[-.5,3.5,-.5]})
  assert.deepEqual(spherePlacementSpec([0,0,0],[2000,-10,0],0),{radius:1000,at:[1000,-1000,1000]})
  assert.equal(spherePlacementSpec([0,0,0],[2001,0,0],0),null)
  assert.equal(spherePlacementSpec([0,0,0],[.00001,0,0],0),null)
})

test('Cylinder fixes native height to diameter, preserves signed anchor and cursor bottom, caps native depth',()=>{
  assert.deepEqual(cylinderPlacementSpec([1,2,1.5],[3,3,1.5],1.5),{radius:1,depth:2,at:[2,3,2.5]})
  assert.deepEqual(cylinderPlacementSpec([1,2,-2],[-2,4,-2],-2),{radius:1.5,depth:3,at:[-.5,3.5,-.5]})
  assert.deepEqual(cylinderPlacementSpec([0,0,0],[1000,-10,0],0),{radius:500,depth:1000,at:[500,-500,500]})
  assert.equal(cylinderPlacementSpec([0,0,0],[1001,0,0],0),null)
  assert.equal(cylinderPlacementSpec([0,0,1],[2,2,0],0),null)
})

test('Cone shares fixed-height placement envelope, native bottom radius and depth, rejects invalid plane or depth',()=>{
  assert.deepEqual(conePlacementSpec([1,2,1.5],[3,3,1.5],1.5),{radius:1,depth:2,at:[2,3,2.5]})
  assert.deepEqual(conePlacementSpec([1,2,-2],[-2,4,-2],-2),{radius:1.5,depth:3,at:[-.5,3.5,-.5]})
  assert.equal(conePlacementSpec([0,0,0],[1001,0,0],0),null)
  assert.equal(conePlacementSpec([0,0,1],[2,2,0],0),null)
})

test('Ico Sphere uses verified radius poles at subdivisions=2; nominal diameter guide and native bounds',()=>{
  assert.deepEqual(icoSpherePlacementSpec([1,2,1.5],[3,3,1.5],1.5),{radius:1,at:[2,3,2.5]})
  assert.deepEqual(icoSpherePlacementSpec([1,2,-2],[-2,4,-2],-2),{radius:1.5,at:[-.5,3.5,-.5]})
  assert.equal(icoSpherePlacementSpec([0,0,0],[2001,0,0],0),null)
})

test('box signed footprint supports independent dimensions and explicit cursor-bottom height',()=>{
  const footprint=boxFootprintSpec([1,2,1.5],[4,4,1.5],1.5)
  assert.deepEqual(footprint,{width:3,depth:2,at:[2.5,3,1.5]})
  assert.deepEqual(boxPlacementSpec(footprint,4),{width:3,depth:2,height:4,at:[2.5,3,3.5]})
  assert.deepEqual(boxFootprintSpec([4,4,1.5],[1,2,1.5],1.5),footprint)
  for(const height of [0,-1,1001,NaN,'4'])assert.equal(boxPlacementSpec(footprint,height),null)
  assert.equal(boxFootprintSpec([0,0,0],[3,0,0],0),null)
})

test('Cylinder circle footprint supports independent native radius and numeric height',()=>{
  const footprint=cylinderFootprintSpec([1,2,1.5],[-3,4,1.5],1.5)
  assert.deepEqual(footprint,{radius:2,at:[-1,4,1.5]})
  assert.deepEqual(cylinderHeightSpec(footprint,3),{radius:2,depth:3,at:[-1,4,3]})
  assert.deepEqual(cylinderFootprintSpec([0,0,0],[2000,0,0],0),{radius:1000,at:[1000,1000,0]})
  assert.equal(cylinderFootprintSpec([0,0,0],[2001,0,0],0),null)
  for(const height of [0,-1,1001,NaN,'4'])assert.equal(cylinderHeightSpec(footprint,height),null)
})

test('positive circular primitive mouse depth uses world XY top-right diagonal, rejects reverse and rolled view',()=>{
  const footprint={radius:1,at:[0,0,1.5]},anchor=[1,1,1.5]
  const d=circularMouseHeightSpec(footprint,anchor,[2,2,1.5])
  assert.equal(d.depth,Math.fround(Math.SQRT2))
  assert.deepEqual(circularMouseHeightSpec(footprint,anchor,[3,1,1.5]),d)
  assert.equal(circularMouseHeightSpec(footprint,anchor,[0,0,1.5]),null)
  assert.equal(circularMouseHeightSpec(footprint,anchor,[2,2,1]),null)
  assert.equal(canonicalTopDepthProjection(anchor,([x,y])=>({x:80*x+5,y:-80*y+10})),true)
  assert.equal(canonicalTopDepthProjection(anchor,([x,y])=>({x:80*y,y:-80*x})),false)
  assert.equal(canonicalTopDepthProjection(anchor,([x,y])=>({x:80*x,y:80*y})),false)
})

test('box mouse height keeps independent XY depth and projected positive Z height separate',()=>{
  const f=boxFootprintSpec([1,2,1.5],[4,4,1.5],1.5),anchor=[4,4,1.5]
  const b=boxMouseHeightSpec(f,anchor,[5,5,1.5]),h=Math.fround(Math.SQRT2)
  assert.deepEqual(b,{width:3,depth:2,height:h,at:[2.5,3,Math.fround(1.5+h/2)]})
  assert.deepEqual(boxMouseHeightSpec(f,anchor,[6,4,1.5]),b)
  assert.equal(boxMouseHeightSpec(f,anchor,[3,3,1.5]),null)
  assert.equal(boxMouseHeightSpec(f,anchor,[5,5,1]),null)
})

test('edit cube pointer lane permits translation-only affine matrices',()=>{
  const matrix=[1,0,0,3,0,1,0,-2,0,0,1,1,0,0,0,1]
  assert.equal(editCubeTranslationMatrix(matrix),true)
  for(const [i,v] of [[0,2],[1,.1],[10,-1],[12,.1],[15,0],[3,10001],[7,NaN]]){
    const changed=[...matrix];changed[i]=v;assert.equal(editCubeTranslationMatrix(changed),false)
  }
})

test('edit cube proper similarity permits positive equal scale and rotation, refuses shear and reflection',()=>{
  const a=.7,c=Math.cos(a)*2,s=Math.sin(a)*2,m=[c,-s,0,3,s,c,0,-2,0,0,2,1,0,0,0,1]
  assert.equal(editCubeSimilarityMatrix(m,[2,2,2]),true)
  assert.equal(editCubeTranslationMatrix(m),false)
  for(const scale of [[2,1,2],[-2,-2,-2],[0,0,0],[2,2,2.0001]])assert.equal(editCubeSimilarityMatrix(m,scale),false)
  for(const [idx,v] of [[1,m[1]+.1],[10,-2],[12,.1],[15,0],[3,10001]]){const changed=[...m];changed[idx]=v;assert.equal(editCubeSimilarityMatrix(changed,[2,2,2]),false)}
})

test('front fixed cube uses signed world XZ square, cursor Y and toward-view negative Y depth',()=>{
  assert.deepEqual(frontCubePlacementSpec([1,-.75,2],[3,-.75,3],-.75),{size:2,at:[2,-1.75,3]})
  assert.deepEqual(frontCubePlacementSpec([1,2,2],[-2,2,4],2),{size:3,at:[-.5,.5,3.5]})
  for(const args of [[[0,1,0],[3,2,1],1],[[0,0,0],[0,0,0],0],[[0,-9999,0],[4,-9999,1],-9999],[[0,0,0],[1001,0,1],0]])assert.equal(frontCubePlacementSpec(...args),null)
})

test('right fixed cube uses signed world YZ square, cursor X and towards-view positive X depth',()=>{
  assert.deepEqual(rightCubePlacementSpec([.5,1,2],[.5,3,3],.5),{size:2,at:[1.5,2,3]})
  assert.deepEqual(rightCubePlacementSpec([-2,1,2],[-2,-2,4],-2),{size:3,at:[-.5,-.5,3.5]})
  for(const args of [[[1,0,0],[2,3,1],1],[[0,0,0],[0,0,0],0],[[9999,0,0],[9999,4,1],9999],[[0,0,0],[0,1001,1],0]])assert.equal(rightCubePlacementSpec(...args),null)
})

test('back fixed cube uses world -X as screen right and extends positive Y from the cursor plane',()=>{
  assert.deepEqual(backCubePlacementSpec([1,-.75,2],[-2,-.75,3],-.75),{size:3,at:[-.5,.75,3.5]})
  assert.deepEqual(backCubePlacementSpec([1,2,2],[3,2,-1],2),{size:3,at:[2.5,3.5,.5]})
  for(const args of [[[0,1,0],[3,2,1],1],[[0,0,0],[0,0,0],0],[[0,9999,0],[4,9999,1],9999],[[0,0,0],[1001,0,1],0]])assert.equal(backCubePlacementSpec(...args),null)
})

test('left fixed cube uses world -Y as screen right and extends negative X from the cursor plane',()=>{
  assert.deepEqual(leftCubePlacementSpec([.5,1,2],[.5,-2,3],.5),{size:3,at:[-1,-.5,3.5]})
  assert.deepEqual(leftCubePlacementSpec([-2,1,2],[-2,3,-1],-2),{size:3,at:[-3.5,2.5,.5]})
  for(const args of [[[1,0,0],[2,3,1],1],[[0,0,0],[0,0,0],0],[[-9999,0,0],[-9999,4,1],-9999],[[0,0,0],[0,1001,1],0]])assert.equal(leftCubePlacementSpec(...args),null)
})

test('bottom fixed cube uses world -Y as screen up and extends negative Z from the cursor plane',()=>{
  assert.deepEqual(bottomCubePlacementSpec([1,2,1.5],[3,1,1.5],1.5),{size:2,at:[2,1,.5]})
  assert.deepEqual(bottomCubePlacementSpec([1,2,-2],[-2,4,-2],-2),{size:3,at:[-.5,3.5,-3.5]})
  for(const args of [[[0,0,1],[3,1,2],1],[[0,0,0],[0,0,0],0],[[0,0,-9999],[4,1,-9999],-9999],[[0,0,0],[1001,1,0],0]])assert.equal(bottomCubePlacementSpec(...args),null)
})

test('front and right UV sphere use cardinal plane radius, toward-view center and native sphere limits',()=>{
  assert.deepEqual(frontSpherePlacementSpec([1,-.75,2],[3,-.75,3],-.75),{radius:1,at:[2,-1.75,3]})
  assert.deepEqual(rightSpherePlacementSpec([.5,1,2],[.5,3,3],.5),{radius:1,at:[1.5,2,3]})
  assert.deepEqual(frontSpherePlacementSpec([0,0,0],[2000,0,10],0),{radius:1000,at:[1000,-1000,1000]})
  assert.equal(frontSpherePlacementSpec([0,0,0],[2001,0,0],0),null)
  assert.equal(rightSpherePlacementSpec([0,0,0],[1,2,3],0),null)
  assert.equal(rightSpherePlacementSpec([0,0,0],[0,.00001,.00001],0),null)
})

test('back, left and bottom UV spheres preserve signed cardinal-plane radius and native limits',()=>{
  assert.deepEqual(backSpherePlacementSpec([1,-.75,2],[-2,-.75,3],-.75),{radius:1.5,at:[-.5,.75,3.5]})
  assert.deepEqual(leftSpherePlacementSpec([.5,1,2],[.5,-2,3],.5),{radius:1.5,at:[-1,-.5,3.5]})
  assert.deepEqual(bottomSpherePlacementSpec([1,2,1.5],[3,1,1.5],1.5),{radius:1,at:[2,1,.5]})
  assert.equal(backSpherePlacementSpec([0,0,0],[2001,0,0],0),null)
  assert.equal(leftSpherePlacementSpec([0,0,0],[1,2,3],0),null)
  assert.equal(bottomSpherePlacementSpec([0,0,0],[.00001,0,0],0),null)
})

test('front and right fixed cylinders use cardinal circle, towards-view depth=diameter and native limits',()=>{
  assert.deepEqual(frontCylinderPlacementSpec([1,-.75,2],[3,-.75,3],-.75),{radius:1,depth:2,at:[2,-1.75,3]})
  assert.deepEqual(rightCylinderPlacementSpec([.5,1,2],[.5,3,3],.5),{radius:1,depth:2,at:[1.5,2,3]})
  assert.deepEqual(frontCylinderPlacementSpec([0,0,0],[1000,0,10],0),{radius:500,depth:1000,at:[500,-500,500]})
  assert.equal(frontCylinderPlacementSpec([0,0,0],[1001,0,0],0),null)
  assert.equal(rightCylinderPlacementSpec([0,0,0],[1,2,3],0),null)
  assert.equal(rightCylinderPlacementSpec([0,0,0],[0,.00001,.00001],0),null)
})

test('back, left and bottom fixed cylinders keep signed native depth equal to diameter',()=>{
  assert.deepEqual(backCylinderPlacementSpec([1,-.75,2],[-2,-.75,3],-.75),{radius:1.5,depth:3,at:[-.5,.75,3.5]})
  assert.deepEqual(leftCylinderPlacementSpec([.5,1,2],[.5,-2,3],.5),{radius:1.5,depth:3,at:[-1,-.5,3.5]})
  assert.deepEqual(bottomCylinderPlacementSpec([1,2,1.5],[3,1,1.5],1.5),{radius:1,depth:2,at:[2,1,.5]})
  assert.deepEqual(bottomCylinderPlacementSpec([0,0,0],[1000,10,0],0),{radius:500,depth:1000,at:[500,500,-500]})
  assert.equal(backCylinderPlacementSpec([0,0,0],[1001,0,0],0),null)
  assert.equal(leftCylinderPlacementSpec([0,0,0],[1,2,3],0),null)
  assert.equal(bottomCylinderPlacementSpec([0,0,0],[.00001,0,0],0),null)
})

test('fixed cone envelope uses the same signed diameter/depth, with apex towards the view',()=>{
  const front=frontCylinderPlacementSpec([1,-.75,2],[3,-.75,3],-.75)
  assert.deepEqual(conePlacementApex(front,'front'),[2,-2.75,3])
  const right=rightCylinderPlacementSpec([.5,1,2],[.5,3,3],.5)
  assert.deepEqual(conePlacementApex(right,'side'),[2.5,2,3])
  assert.deepEqual(conePlacementApex(conePlacementSpec([1,2,1.5],[3,3,1.5],1.5),'top'),[2,3,3.5])
})

test('fixed back, left and bottom cone tips point towards the signed orthographic viewer',()=>{
  const back=backCylinderPlacementSpec([1,-.75,2],[-2,-.75,3],-.75)
  assert.deepEqual(conePlacementApex(back,'back'),[-.5,2.25,3.5])
  const left=leftCylinderPlacementSpec([.5,1,2],[.5,-2,3],.5)
  assert.deepEqual(conePlacementApex(left,'left'),[-2.5,-.5,3.5])
  const bottom=bottomCylinderPlacementSpec([1,2,1.5],[3,1,1.5],1.5)
  assert.deepEqual(conePlacementApex(bottom,'bottom'),[2,1,-.5])
})

test('front independent cuboid uses native local Z native X, world X native Y and signed -Y depth',()=>{
  const f=frontBoxFootprintSpec([1,-.75,2],[4,-.75,4],-.75),anchor=[4,-.75,4]
  assert.deepEqual(f,{width:2,depth:3,at:[2.5,-.75,3]})
  assert.deepEqual(frontBoxFootprintSpec(anchor,[1,-.75,2],-.75),f)
  const h=Math.fround(Math.SQRT2),result=frontBoxMouseHeightSpec(f,anchor,[5,-.75,5])
  assert.deepEqual(result,{width:2,depth:3,height:h,at:[2.5,Math.fround(-.75-h/2),3]})
  assert.deepEqual(frontBoxMouseHeightSpec(f,anchor,[6,-.75,4]),result)
  assert.equal(frontBoxMouseHeightSpec(f,anchor,[3,-.75,3]),null)
  assert.equal(frontBoxMouseHeightSpec(f,anchor,[5,-.7,5]),null)
  assert.equal(canonicalFrontDepthProjection(anchor,([x,y,z])=>({x:80*x+5,y:-80*z+10})),true)
  assert.equal(canonicalFrontDepthProjection(anchor,([x,y,z])=>({x:80*z,y:-80*x})),false)
  assert.equal(canonicalFrontDepthProjection(anchor,([x,y,z])=>({x:80*x,y:80*z})),false)
})

test('right independent cuboid uses native +Y,+Z,+X basis and positive diagonal view depth',()=>{
  const f=rightBoxFootprintSpec([.5,1,2],[.5,4,4],.5),anchor=[.5,4,4]
  assert.deepEqual(f,{width:3,depth:2,at:[.5,2.5,3]})
  assert.deepEqual(rightBoxFootprintSpec(anchor,[.5,1,2],.5),f)
  const h=Math.fround(Math.SQRT2),result=rightBoxMouseHeightSpec(f,anchor,[.5,5,5])
  assert.deepEqual(result,{width:3,depth:2,height:h,at:[Math.fround(.5+h/2),2.5,3]})
  assert.deepEqual(rightBoxMouseHeightSpec(f,anchor,[.5,6,4]),result)
  assert.equal(rightBoxMouseHeightSpec(f,anchor,[.5,3,3]),null)
  assert.equal(rightBoxMouseHeightSpec(f,anchor,[.7,5,5]),null)
  assert.equal(canonicalRightDepthProjection(anchor,([x,y,z])=>({x:80*y+5,y:-80*z+10})),true)
  assert.equal(canonicalRightDepthProjection(anchor,([x,y,z])=>({x:80*z,y:-80*y})),false)
})

test('back left bottom free base and toward-view diagonal keep local dimensions and signed depth',()=>{
 const h=Math.fround(Math.SQRT2)
 for(const [view,start,end,base,move,expect,dim,project] of [
   ['back',[4,-.75,2],[1,-.75,4],-.75,[0,-.75,5],[2.5,Math.fround(-.75+h/2),3],[2,3],([x,y,z])=>({x:-80*x,y:-80*z})],
   ['left',[.5,4,2],[.5,1,4],.5,[.5,0,5],[Math.fround(.5-h/2),2.5,3],[3,2],([x,y,z])=>({x:-80*y,y:-80*z})],
   ['bottom',[1,4,1.5],[4,2,1.5],1.5,[5,1,1.5],[2.5,3,Math.fround(1.5-h/2)],[3,2],([x,y,z])=>({x:80*x,y:80*y})]
 ]){
   const f=cardinalBoxFootprintSpec(start,end,base,view)
   assert.equal(f.width,dim[0]);assert.equal(f.depth,dim[1])
   assert.deepEqual(cardinalBoxFootprintSpec(end,start,base,view),f)
   assert.deepEqual(cardinalBoxMouseHeightSpec(f,end,move,view),{width:dim[0],depth:dim[1],height:h,at:expect})
   assert.equal(cardinalBoxMouseHeightSpec(f,end,start,view),null)
   assert.equal(canonicalCardinalDepthProjection(end,project,view),true)
 }
})

test('cardinal independent circular base retains radius and positive projected depth in every signed plane',()=>{
 const h=Math.fround(Math.SQRT2)
 for(const [view,start,end,base,move,expect] of [
   ['front',[1,-.75,2],[4,-.75,4],-.75,[5,-.75,5],[2.5,Math.fround(-.75-h/2),3.5]],
   ['side',[.5,1,2],[.5,4,4],.5,[.5,5,5],[Math.fround(.5+h/2),2.5,3.5]],
   ['back',[4,-.75,2],[1,-.75,4],-.75,[0,-.75,5],[2.5,Math.fround(-.75+h/2),3.5]],
   ['left',[.5,4,2],[.5,1,4],.5,[.5,0,5],[Math.fround(.5-h/2),2.5,3.5]],
   ['bottom',[1,4,1.5],[4,2,1.5],1.5,[5,1,1.5],[2.5,2.5,Math.fround(1.5-h/2)]]
 ]){
   const f=cardinalCircularFootprintSpec(start,end,base,view)
   assert.equal(f.radius,1.5)
   assert.deepEqual(cardinalCircularMouseHeightSpec(f,end,move,view),{radius:1.5,depth:h,at:expect})
   assert.equal(cardinalCircularMouseHeightSpec(f,end,start,view),null)
 }
})

test('Object Top independent box permits signed depth but always emits positive physical dimensions',()=>{
 const f=boxFootprintSpec([1,2,1.5],[4,4,1.5],1.5),a=[4,4,1.5],h=Math.fround(Math.SQRT2)
 assert.deepEqual(topBoxSignedMouseHeightSpec(f,a,[5,5,1.5]),{width:3,depth:2,height:h,at:[2.5,3,Math.fround(1.5+h/2)],depthSign:1})
 const away={width:3,depth:2,height:h,at:[2.5,3,Math.fround(1.5-h/2)],depthSign:-1}
 assert.deepEqual(topBoxSignedMouseHeightSpec(f,a,[3,3,1.5]),away)
 assert.deepEqual(topBoxSignedMouseHeightSpec(f,a,[2,4,1.5]),away)
 assert.equal(topBoxSignedMouseHeightSpec(f,a,a),null)
 assert.equal(topBoxSignedMouseHeightSpec(f,a,[3,3,1.4]),null)
 assert.equal(boxMouseHeightSpec(f,a,[3,3,1.5]),null)
 assert.equal(topBoxSignedMouseHeightSpec({width:3,depth:2,at:[2.5,3,-9999]},[4,4,-9999],[2,2,-9999]),null)
})

test('Object Top Cylinder signed depth preserves radius and base and legacy positive-only canonical paths',()=>{
 const a=[2,3,1.5],f=cylinderFootprintSpec([0,1,1.5],a,1.5),h=Math.fround(Math.SQRT2)
 assert.deepEqual(topCylinderSignedMouseHeightSpec(f,a,[3,4,1.5]),{radius:1,depth:h,at:[1,2,Math.fround(1.5+h/2)],depthSign:1})
 assert.deepEqual(topCylinderSignedMouseHeightSpec(f,a,[1,2,1.5]),{radius:1,depth:h,at:[1,2,Math.fround(1.5-h/2)],depthSign:-1})
 assert.deepEqual(topCylinderSignedMouseHeightSpec(f,a,[0,3,1.5]),topCylinderSignedMouseHeightSpec(f,a,[1,2,1.5]))
 assert.equal(topCylinderSignedMouseHeightSpec(f,a,a),null)
 assert.equal(topCylinderSignedMouseHeightSpec(f,a,[1,2,0]),null)
 assert.equal(topCylinderSignedMouseHeightSpec({radius:1,at:[1,2,-9999]},[2,3,-9999],[0,1,-9999]),null)
 assert.equal(cardinalCircularMouseHeightSpec(f,a,[1,2,1.5],'top'),null)
})

test('Top Object cone tip is one full signed depth from the original plane; unsupported kinds stay closed',()=>{
 const a=[3,3,2.75],f=cylinderFootprintSpec([1,1,2.75],a,2.75),h=Math.fround(Math.SQRT2)
 const down=topObjectSignedDepthSpec('cone',f,a,[2,2,2.75]),up=topObjectSignedDepthSpec('cone',f,a,[4,4,2.75])
 assert.equal(down.radius,1);assert.equal(down.depthSign,-1);assert.equal(up.depthSign,1)
 assert.equal(down.at[2],Math.fround(2.75-h/2));assert.equal(up.at[2],Math.fround(2.75+h/2))
 assert.ok(Math.abs(down.at[2]-down.depth/2-(2.75-h))<1e-6)
 assert.equal(topObjectSignedDepthSpec('uv_sphere',f,a,[2,2,2.75]),null)
 assert.equal(topObjectSignedDepthSpec('cone',f,a,a),null)
})

test('all opposite cardinal Object Box depths retain local sizes and source plane',()=>{
 const cases=[['front',[1,-.75,2],[4,-.75,4],[3,-.75,3],1,-1],['back',[4,-.75,2],[1,-.75,4],[2,-.75,3],1,1],['side',[.5,1,2],[.5,4,4],[.5,3,3],0,1],['left',[.5,4,2],[.5,1,4],[.5,2,3],0,-1],['bottom',[1,4,1.5],[4,2,1.5],[3,3,1.5],2,-1]]
 for(const [view,start,end,away,axis,towards] of cases){
   const f=cardinalBoxFootprintSpec(start,end,start[axis],view)
   const b=cardinalBoxSignedMouseHeightSpec(f,end,away,view)
   assert.equal(b.depthSign,-1);assert.equal(b.at[axis],Math.fround(start[axis]-towards*b.height/2))
   assert.deepEqual([b.width,b.depth],[f.width,f.depth]);assert.equal(cardinalBoxMouseHeightSpec(f,end,away,view),null)
 }
})

test('signed circular depth relative to each view preserves dimensions; legacy edit helper refuses away',()=>{
 const cases=[['front',[1,-.75,2],[4,-.75,4],[3,-.75,3],1,-1],['back',[4,-.75,2],[1,-.75,4],[2,-.75,3],1,1],['side',[.5,1,2],[.5,4,4],[.5,3,3],0,1],['left',[.5,4,2],[.5,1,4],[.5,2,3],0,-1],['bottom',[1,4,1.5],[4,2,1.5],[3,3,1.5],2,-1]]
 for(const [view,start,end,away,axis,towards] of cases){
  const f=cardinalCircularFootprintSpec(start,end,start[axis],view)
  const d=cardinalCircularSignedMouseHeightSpec(f,end,away,view)
  assert.equal(d.depthSign,-1);assert.equal(d.at[axis],Math.fround(start[axis]-towards*d.depth/2))
  assert.equal(d.radius,f.radius);assert.equal(cardinalCircularMouseHeightSpec(f,end,away,view),null)
 }
})

test('native Alt free base doubles extents around first click, centered depth doubles signed normal span',()=>{
 const f=centeredTopBoxFootprintSpec([1,2,1.5],[4,4,1.5],1.5)
 assert.deepEqual(f,{width:6,depth:4,at:[1,2,1.5]})
 const anchor=[4,4,1.5],h=Math.fround(2*Math.fround(Math.SQRT2))
 assert.deepEqual(centeredTopBoxMouseHeightSpec(f,anchor,[5,5,1.5]),{width:6,depth:4,height:h,at:[1,2,1.5],depthSign:1,centerDepth:true})
 assert.deepEqual(centeredTopBoxMouseHeightSpec(f,anchor,[3,3,1.5]),{width:6,depth:4,height:h,at:[1,2,1.5],depthSign:-1,centerDepth:true})
 assert.equal(centeredTopBoxMouseHeightSpec(f,anchor,anchor),null)
 assert.equal(centeredTopBoxFootprintSpec([0,0,1],[501,1,1],1),null)
})

test('Shift fixed base preserves signed corner and fixed depth uses largest frozen dimension, only drag sign',()=>{
 const anchor=[4,4,1.5],f=fixedTopBoxFootprintSpec([1,2,1.5],anchor,1.5)
 assert.deepEqual(f,{width:3,depth:3,at:[2.5,3.5,1.5]})
 assert.deepEqual(fixedTopBoxFootprintSpec([1,2,1.5],[-2,4,1.5],1.5),{width:3,depth:3,at:[-.5,3.5,1.5]})
 assert.deepEqual(fixedTopBoxMouseHeightSpec(f,anchor,[5,5,1.5]),{width:3,depth:3,height:3,at:[2.5,3.5,3],depthSign:1,fixedDepth:true})
 assert.deepEqual(fixedTopBoxMouseHeightSpec(f,anchor,[3,3,1.5]),{width:3,depth:3,height:3,at:[2.5,3.5,-0],depthSign:-1,fixedDepth:true})
 assert.deepEqual(fixedTopBoxMouseHeightSpec(f,anchor,[3,3,1.5]),fixedTopBoxMouseHeightSpec(f,anchor,[2,2,1.5]))
 assert.equal(fixedTopBoxMouseHeightSpec(f,anchor,anchor),null)
 const free=boxFootprintSpec([1,2,1.5],anchor,1.5);assert.equal(fixedTopBoxMouseHeightSpec(free,anchor,[3,3,1.5]).height,3)
})

test('combined Alt Shift base doubles fixed width about source but fixed centered depth does not double height',()=>{
 const anchor=[4,4,1.5],f=fixedCenteredTopBoxFootprintSpec([1,2,1.5],anchor,1.5)
 assert.deepEqual(f,{width:6,depth:6,at:[1,2,1.5]})
 assert.deepEqual(fixedCenteredTopBoxFootprintSpec([1,2,1.5],[-2,4,1.5],1.5),f)
 for(const delta of [1,-1,3,-3]){
   assert.deepEqual(centeredTopBoxMouseHeightSpec(f,anchor,[4+delta,4+delta,1.5],true),{width:6,depth:6,height:6,at:[1,2,1.5],depthSign:Math.sign(delta),centerDepth:true,fixedDepth:true})
 }
 assert.equal(centeredTopBoxMouseHeightSpec(f,anchor,anchor,true),null)
 assert.equal(fixedCenteredTopBoxFootprintSpec([0,0,1],[501,1,1],1),null)
 const rectangle=boxFootprintSpec([1,2,1.5],anchor,1.5)
 assert.equal(centeredTopBoxMouseHeightSpec(rectangle,anchor,[5,5,1.5],true).height,3)
})

test('all canonical signed frames rotate fixed centered Box modifiers while keeping dimension order',()=>{
 const cases=[['front',[1,-.75,2],[4,-.75,4],[3,-.75,3],1,-1],['back',[4,-.75,2],[1,-.75,4],[2,-.75,3],1,1],['side',[.5,1,2],[.5,4,4],[.5,3,3],0,1],['left',[.5,4,2],[.5,1,4],[.5,2,3],0,-1],['bottom',[1,4,1.5],[4,2,1.5],[3,3,1.5],2,-1]]
 for(const [view,start,end,away,axis,towards] of cases){
  const f=cardinalBoxModifierFootprintSpec(start,end,start[axis],view,true,true)
  assert.deepEqual([f.width,f.depth],[6,6]);assert.deepEqual(f.at,start)
  const c=cardinalBoxModifierMouseHeightSpec(f,end,away,view,true,true)
  assert.deepEqual(c,{width:6,depth:6,height:6,at:start,depthSign:-1,centerDepth:true,fixedDepth:true})
  const fixed=cardinalBoxModifierMouseHeightSpec(f,end,away,view,false,true)
  assert.equal(fixed.at[axis],Math.fround(start[axis]-towards*3));assert.equal(fixed.height,6)
  assert.equal(cardinalBoxModifierMouseHeightSpec(f,end,end,view,true,true),null)
 }
 const front=cardinalBoxModifierFootprintSpec([1,-.75,2],[4,-.75,4],-.75,'front',true,false)
 assert.deepEqual(front,{width:4,depth:6,at:[1,-.75,2]})
})

test('centered fixed circular base doubles radius and independent centered height keeps native signed extent',()=>{
 const a=[4,4,1.5],f=centeredTopCylinderFootprintSpec([1,2,1.5],a,1.5),h=Math.fround(2*Math.fround(Math.SQRT2))
 assert.deepEqual(f,{radius:3,at:[1,2,1.5]})
 assert.deepEqual(centeredTopCylinderFootprintSpec([1,2,1.5],[-2,4,1.5],1.5),f)
 assert.deepEqual(centeredTopCylinderMouseHeightSpec(f,a,[5,5,1.5]),{radius:3,depth:h,at:[1,2,1.5],depthSign:1,centerDepth:true})
 assert.deepEqual(centeredTopCylinderMouseHeightSpec(f,a,[3,3,1.5]),{radius:3,depth:h,at:[1,2,1.5],depthSign:-1,centerDepth:true})
 assert.equal(centeredTopCylinderMouseHeightSpec(f,a,a),null)
 assert.equal(centeredTopCylinderFootprintSpec([0,0,1],[1001,1,1],1),null)
})

test('native six-view circular Alt capability includes independent Cone and refuses noncertified lanes',()=>{
 const s={display:'object',kind:'cone',mouseDepth:true,view:'top'}
 assert.equal(supportsRoundCenter(s),true)
 for(const view of ['top','front','side','back','left','bottom']){assert.equal(supportsRoundCenter({...s,view}),true);assert.equal(supportsRoundCenter({...s,kind:'cylinder',independentCylinder:true,view}),true)}
 assert.equal(supportsRoundCenter({...s,kind:'cylinder',independentCylinder:true,view:'perspective'}),false)
 for(const patch of [{display:'edit'},{view:'perspective'},{view:'camera'},{mouseDepth:false},{kind:'cube'},{kind:'uv_sphere'},{kind:'cylinder',independentCylinder:false}])assert.equal(supportsRoundCenter({...s,...patch}),false)
 assert.equal(supportsRoundCenter(null),false)
})

test('centered fixed circle and free signed depth use canonical cardinal normal independently',()=>{
 const views={top:[1,2,3],front:[1,3,-2],side:[2,3,1],back:[-1,3,2],left:[-2,3,-1],bottom:[1,-2,-3]}
 for(const [view,axes] of Object.entries(views)){
  const world=p=>{const q=[0,0,0];axes.forEach((a,i)=>q[Math.abs(a)-1]=Math.sign(a)*p[i]);return q}
  const start=world([1,2,1.5]),a=world([4,4,1.5]),base=start[Math.abs(axes[2])-1]
  const f=cardinalCenteredCircularFootprintSpec(start,a,base,view)
  assert.deepEqual(f,{radius:3,at:start})
  for(const sign of [-1,1])assert.deepEqual(cardinalCenteredCircularMouseHeightSpec(f,a,world([4+sign,4+sign,1.5]),view),{radius:3,depth:Math.fround(2*Math.fround(Math.SQRT2)),at:start,depthSign:sign,centerDepth:true})
  assert.equal(cardinalCenteredCircularMouseHeightSpec(f,a,a,view),null)
 }
 assert.equal(cardinalCenteredCircularFootprintSpec([0,0,0],[1,1,0],0,'perspective'),null)
})
