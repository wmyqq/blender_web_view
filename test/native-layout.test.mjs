import test from 'node:test'
import assert from 'node:assert/strict'
import {derivePanels,findWorkspace,defaultPanels} from '../src/native-layout.js'
const a=(kind,x,y,w,h,ui=kind)=>({kind,ui,x,y,w,h})
const layout={name:'Layout',areas:[
  a('PROPERTIES',1587,20,333,701),a('OUTLINER',1587,722,333,332),
  a('DOPESHEET_EDITOR',0,20,1586,79,'TIMELINE'),a('VIEW_3D',0,100,1586,954)
]}
const model={name:'Modeling',areas:[
  a('PROPERTIES',1587,20,333,851),a('OUTLINER',1587,872,333,182),
  a('VIEW_3D',0,20,1586,1034)
]}
test('native Blender workspace dimensions normalize after removing inter-area borders',()=>{
  assert.deepEqual(derivePanels(layout),{source:true,left:100*1586/1919,outliner:100*332/1033,timeline:100*79/1033})
  assert.deepEqual(derivePanels(model),{source:true,left:100*1586/1919,outliner:100*182/1033,timeline:null})
  assert.equal(findWorkspace([model,layout],'Modeling'),model)
  assert.equal(findWorkspace([model,layout],'missing'),layout)
})
test('complex tiled or invalid native workspaces never impersonate supported geometry',()=>{
  assert.deepEqual(derivePanels(),defaultPanels)
  assert.deepEqual(derivePanels({areas:[...layout.areas,a('NODE_EDITOR',10,20,100,100)]}),defaultPanels)
  const shifted={areas:layout.areas.map(o=>o.kind==='OUTLINER'?{...o,x:1600}:o)}
  assert.deepEqual(derivePanels(shifted),defaultPanels)
  assert.deepEqual(derivePanels({areas:layout.areas.map(o=>o.ui==='TIMELINE'?{...o,ui:'DOPESHEET'}:o)}),defaultPanels)
})
