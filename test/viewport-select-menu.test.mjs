import {test} from 'node:test'
import assert from 'node:assert/strict'
import {viewportSelectTree} from '../src/viewport-select-menu.mjs'

test('native mesh Select menu preserves group order, callbacks and disabled capabilities',()=>{
  const run=()=>true
  const tree=viewportSelectTree([
    {id:'select-all-mesh',label:'All',enabled:true,run},
    {id:'select-none-mesh',label:'None',enabled:true,run},
    {id:'invert-mesh-selection',label:'Invert',enabled:true,run},
    {id:'select-more',label:'More',enabled:true,run},
    {id:'select-less',label:'Less',enabled:false,run},
    {id:'select-similar-vert-normal',label:'Vertex Normal',enabled:true,run},
    {id:'select-similar-vert-faces',label:'Vertex Faces',enabled:true,run},
    {id:'select-similar-vert-groups',label:'Vertex Groups',enabled:true,run},
    {id:'select-similar-vert-edges',label:'Vertex Edges',enabled:true,run},
    {id:'select-similar-vert-crease',label:'Vertex Crease',enabled:true,run},
    {id:'select-similar-edge-angle',label:'Face Angle',enabled:true,run},
    {id:'select-similar-edge-crease',label:'Crease',enabled:true,run},
    {id:'select-similar-edge-bevel',label:'Bevel',enabled:true,run},
    {id:'select-similar-edge-seam',label:'Seam',enabled:true,run},
    {id:'select-similar-edge-sharpness',label:'Sharpness',enabled:true,run},
    {id:'select-similar-edge-freestyle',label:'Freestyle Edge',enabled:false,run},
    {id:'select-similar-area',label:'Area',enabled:false,run},
    {id:'select-similar-face-sides',label:'Polygon Sides',enabled:true,run},
    {id:'select-similar-coplanar',label:'Coplanar',enabled:true,run},
    {id:'select-similar-face-smooth',label:'Flat/Smooth',enabled:true,run},
    {id:'select-similar-face-freestyle',label:'Freestyle Face',enabled:false,run},
    {id:'select-loose',label:'Loose',enabled:true,run},
    {id:'select-linked',label:'Linked',enabled:true,run},
    {id:'select-edge-loop',label:'Loops',enabled:true,run},
    {id:'select-edge-ring',label:'Rings',enabled:false,run}
  ])
  assert.deepEqual(tree.slice(0,3).map(x=>x.id),['select-all-mesh','select-none-mesh','invert-mesh-selection'])
  assert.deepEqual(tree.filter(x=>x.children).map(x=>x.id),['more-less','similar','traits','linked','loops'])
  assert.equal(tree.find(x=>x.id==='more-less').children[0].run,run)
  assert.deepEqual(tree.find(x=>x.id==='similar').children.map(x=>[x.id,x.enabled]),[['select-similar-vert-normal',true],['select-similar-vert-faces',true],['select-similar-vert-groups',true],['select-similar-vert-edges',true],['select-similar-vert-crease',true],['select-similar-edge-angle',true],['select-similar-edge-crease',true],['select-similar-edge-bevel',true],['select-similar-edge-seam',true],['select-similar-edge-sharpness',true],['select-similar-edge-freestyle',false],['select-similar-area',false],['select-similar-face-sides',true],['select-similar-coplanar',true],['select-similar-face-smooth',true],['select-similar-face-freestyle',false]])
  assert.equal(tree.find(x=>x.id==='more-less').children[1].enabled,false)
  assert.deepEqual(tree.find(x=>x.id==='loops').children.map(x=>[x.id,x.enabled]),[['select-edge-loop',true],['select-edge-ring',false]])
  assert.ok(tree.every(n=>!n.unimplemented||n.enabled===false&&!n.run))
})
