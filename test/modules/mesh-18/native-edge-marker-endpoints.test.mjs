import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createNativeEdgeMarkerOverlay} from '../../../src/native-edge-marker-overlay.js'

test('native marked edge center follows vertex endpoints independently of active point color',()=>{
  const plan={groups:[{kind:'seam',color:0xdb2512,strength:1,ids:[4],edges:[[0,1]]}],markedIds:new Set([4])}
  const layer=createNativeEdgeMarkerOverlay(T,plan,id=>new T.Vector3(id,0,0))
  const line=layer.lines[0],baseColor=new T.Color(0x000000),selectedColor=new T.Color(0xffd800),
    activeColor=new T.Color(0xffffff),vertexSelectedColor=new T.Color(0xff9900)
  const colors={baseColor,selectedColor,activeColor,vertexSelectedColor,visible:true,depthTest:true}
  const rgb=a=>[a.getX(0),a.getY(0),a.getZ(0)]
  const exact=c=>[Math.fround(c.r),Math.fround(c.g),Math.fround(c.b)]
  const {instanceColorStart:start,instanceColorEnd:end}=line.geometry.attributes
  layer.update({...colors,domain:'v',selected:[0],active:0})
  assert.deepEqual(rgb(start),exact(vertexSelectedColor))
  assert.deepEqual(rgb(end),exact(baseColor))
  layer.update({...colors,domain:'v',selected:[0,1],active:1})
  assert.deepEqual(rgb(start),exact(vertexSelectedColor))
  assert.deepEqual(rgb(end),exact(vertexSelectedColor))
  layer.update({...colors,domain:'e',selected:[4],active:4})
  assert.deepEqual(rgb(start),exact(activeColor))
  assert.deepEqual(rgb(end),exact(activeColor))
  layer.move(new Set([0]),()=>new T.Vector3(.25,0,0))
  assert.deepEqual(rgb(line.geometry.attributes.instanceStart),[.25,0,0])
  assert.deepEqual(rgb(line.geometry.attributes.instanceEnd),[1,0,0])
  assert.deepEqual([...layer.markedIds],[4])
  line.geometry.dispose();line.material.dispose()
})
