import assert from 'node:assert/strict';
import test from 'node:test';
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs';
const canvas={region:'viewport',focus:'region',mode:'edit'};
const grab={...canvas,modal:'grab'};
const pass={owner:'none',action:null,preventDefault:false};
const map=[
  {owner:'modal',modal:'grab',key:'x',action:'axis'},
  {owner:'modal',modal:'search',focus:'popup',key:'Escape',action:'close'},
  {owner:'region',region:'viewport',code:'Numpad0',action:'camera'},
  {owner:'region',region:'viewport',mode:'edit',key:'g',action:'move'},
  {owner:'global',key:'g',action:'global-g',repeat:true},
  {owner:'global',key:'z',ctrlKey:true,action:'undo'},
  {owner:'global',key:'F3',action:'search'},
];
const route=(key,ctx=canvas,extra={})=>routeShortcut({key,...extra},ctx,map);

test('Tab, IME, processing, and prior cancellation stay native',()=>{
  for(const [key,extra] of [['Tab',{shiftKey:true}],['Escape',{isComposing:true}],['F3',{keyCode:229}],['g',{defaultPrevented:true}],['Dead',{}]]) assert.deepEqual(route(key,grab,extra),pass);
});
test('modal owns focus without executing foreign camera, search or undo',()=>{
  assert.equal(route('x',grab).action,'axis');
  for(const [key,extra] of [['0',{code:'Numpad0'}],['F3',{}],['z',{ctrlKey:true}]]) {
    assert.deepEqual(route(key,grab,extra),{owner:'modal',action:null,preventDefault:false});
  }
});
test('protected inputs and popup arrows are native; popup Escape opt-in only',()=>{
  for(const focus of ['text','control','popup']){
    assert.deepEqual(route('g',{...canvas,focus}),pass);
    assert.deepEqual(route('ArrowDown',{...canvas,focus,modal:'search'}),pass);
  }
  assert.equal(route('Escape',{...canvas,focus:'popup',modal:'search'}).action,'close');
  assert.deepEqual(route('Escape',{...canvas,focus:'text',modal:'search'}),pass);
});
test('region, mode, code and modifiers remain separate',()=>{
  assert.equal(route('G').action,'move');
  assert.equal(route('g',{...canvas,mode:'object'}).action,'global-g');
  assert.equal(route('0',canvas,{code:'Numpad0'}).action,'camera');
  assert.deepEqual(route('0',canvas,{code:'Digit0'}),pass);
  assert.deepEqual(route('0',{...canvas,region:'outliner'},{code:'Numpad0'}),pass);
  assert.equal(route('z',canvas,{ctrlKey:true}).action,'undo');
  assert.deepEqual(route('z',canvas,{ctrlKey:true,shiftKey:true}),pass);
});
test('repeat never falls through to lower owner',()=>{
  assert.deepEqual(route('g',canvas,{repeat:true}),{owner:'region',action:null,preventDefault:true});
  assert.equal(route('g',{...canvas,mode:'object'},{repeat:true}).action,'global-g');
});
test('bindings carrying both code and key must match both',()=>{
  const explicit=[{owner:'region',key:'1',code:'Numpad1',action:'front'}];
  assert.deepEqual(routeShortcut({key:'End',code:'Numpad1'},canvas,explicit),pass);
  assert.deepEqual(routeShortcut({key:'1',code:'Digit1'},canvas,explicit),pass);
  assert.equal(routeShortcut({key:'1',code:'Numpad1'},canvas,explicit).action,'front');
});
