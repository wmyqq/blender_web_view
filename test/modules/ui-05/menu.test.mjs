import assert from 'node:assert/strict';
import test from 'node:test';
import { canOpenObjectAdd, fitMenuPair, fitPopup, MESH_PRIMITIVES,
  searchObjectAdd, visibleViewport } from '../../../src/modules/ui-05/add-menu.mjs';

test('only a discrete object-mode viewport Shift+A owns this popup', () => {
  const viewport = {}, context = {mode:'object',viewport};
  const stroke = {target:viewport,code:'KeyA',key:'A',shiftKey:true};
  assert.ok(canOpenObjectAdd(stroke, context));
  for (const patch of [{target:{}},{shiftKey:false},{ctrlKey:true},{altKey:true},{metaKey:true},
    {repeat:true},{isComposing:true},{keyCode:229},{defaultPrevented:true},{code:'KeyS'}]) {
    assert.equal(canOpenObjectAdd({...stroke,...patch}, context), false);
  }
  assert.equal(canOpenObjectAdd(stroke, {...context,mode:'edit'}), false);
  assert.equal(canOpenObjectAdd(stroke, {...context,blocked:true}), false);
  assert.ok(canOpenObjectAdd({...stroke, code:undefined}, context));
});

test('catalog maps each supported action exactly once and does not dispatch arbitrary search', () => {
  assert.deepEqual(MESH_PRIMITIVES.map(row=>row.kind),
    ['plane','cube','circle','uv_sphere','ico_sphere','cylinder','cone','torus','grid','monkey','empty']);
  assert.equal(searchObjectAdd('Ico Sphere')[0].kind, 'ico_sphere');
  assert.equal(searchObjectAdd('立方体')[0].kind, 'cube');
  assert.equal(searchObjectAdd('SUZANNE')[0].kind, 'monkey');
  assert.equal(searchObjectAdd('empty mesh')[0].kind, 'empty');
  assert.deepEqual(searchObjectAdd('Ambient Optical Widget'), []);
});

test('clips to the intersection of browser and canvas, not the whole window', () => {
  assert.equal(visibleViewport({left:900,top:7,right:1000,bottom:600},800,500), null);
  const rect = visibleViewport({left:-5,top:70,right:700,bottom:800},500,500);
  assert.deepEqual(rect,{left:0,top:70,right:500,bottom:500,width:500,height:430});
  assert.deepEqual(fitPopup({x:499,y:499},{width:192,height:620},rect),
    {x:304,y:74,width:192,maxHeight:422});
  assert.deepEqual(fitPopup({}, {width:192,height:100},rect),{x:250,y:285,width:192,maxHeight:422});
});

test('submenu flips left at the right edge and returns no pair in a narrow canvas', () => {
  const rect = visibleViewport({left:90,top:80,right:590,bottom:580},900,900);
  const main = {width:192,height:470}, sub = {width:192,height:260};
  const right = fitMenuPair({x:100,y:89},main,sub,rect);
  assert.equal(right.side,'right');
  assert.equal(right.main.x,100);
  const left = fitMenuPair({x:586,y:577},main,sub,rect);
  assert.equal(left.side,'left');
  assert.ok(left.main.x-192>=rect.left+4);
  assert.ok(left.main.x+192<=rect.right-4);
  assert.ok(left.main.y+470<=rect.bottom-4);
  const narrow = visibleViewport({left:90,top:80,right:450,bottom:400},900,900);
  assert.equal(fitMenuPair({x:180,y:200},main,sub,narrow),null);
});
