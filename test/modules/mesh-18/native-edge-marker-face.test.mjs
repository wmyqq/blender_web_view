import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createNativeEdgeMarkerOverlay,faceEdgeMarkerFlags} from '../../../src/native-edge-marker-overlay.js'

test('face-only native overlay flags actual polygon perimeter, shared active edge, never face ID',()=>{
  const faces=[[0,1,2,3],[3,2,4,5],[6,7,8]]
  const plan={groups:[{kind:'seam',color:0xdb2512,strength:1,ids:[1,30,40,50,60],edges:[[6,7],[0,1],[2,3],[4,5],[0,2]]}],markedIds:new Set([1,30,40,50,60])}
  const layer=createNativeEdgeMarkerOverlay(T,plan,id=>new T.Vector3(id,0,0))
  const line=layer.lines[0],baseColor=new T.Color(0x000000),selectedColor=new T.Color(0xffd800),
    activeColor=new T.Color(0xffffff),vertexSelectedColor=new T.Color(0xff9900)
  const colors={baseColor,selectedColor,activeColor,vertexSelectedColor,visible:true,depthTest:true}
  const exact=c=>[Math.fround(c.r),Math.fround(c.g),Math.fround(c.b)]
  const rgb=(a,i)=>[a.getX(i),a.getY(i),a.getZ(i)]
  const start=line.geometry.attributes.instanceColorStart,end=line.geometry.attributes.instanceColorEnd
  const check=expected=>expected.forEach((value,i)=>{
    assert.deepEqual(rgb(start,i),exact(value));assert.deepEqual(rgb(end,i),exact(value))
  })
  layer.update({...colors,domain:'f',selected:[0,1],active:1,faceFlags:faceEdgeMarkerFlags(faces,[0,1],1,new Set())})
  check([baseColor,vertexSelectedColor,activeColor,activeColor,baseColor])
  assert.equal(line.renderOrder,3.5)
  layer.update({...colors,domain:'f',selected:[0,1],active:1,faceFlags:faceEdgeMarkerFlags(faces,[0,1],1,new Set([1]))})
  check([baseColor,vertexSelectedColor,vertexSelectedColor,baseColor,baseColor])
  layer.update({...colors,domain:'f',selected:[],active:null,faceFlags:faceEdgeMarkerFlags(faces,[],null,new Set()),depthTest:false})
  check(Array(5).fill(baseColor));assert.equal(line.material.depthTest,false)
  layer.update({...colors,domain:'e',selected:[1],active:1})
  check([activeColor,baseColor,baseColor,baseColor,baseColor]);assert.equal(line.renderOrder,2)
  line.geometry.dispose();line.material.dispose()
})
