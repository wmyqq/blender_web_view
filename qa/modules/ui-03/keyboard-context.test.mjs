import assert from 'node:assert/strict';
import test from 'node:test';
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs';
function el(localName,attrs={},props={}){
  return {nodeType:1,localName,getAttribute:k=>attrs[k]??null,...props};
}
const dock=el('section',{'data-dock-area':'viewport'});
const route=(...path)=>getKeyboardContext({composedPath:()=>path},{mode:'edit',modal:'move'});
test('nested explicit region wins; controls protected',()=>{
  const input=el('input',{type:'search'});
  assert.deepEqual(route(input,el('section',{'data-ui-region':'outliner','data-dock-area':'timeline'}),dock),
    {region:'outliner',focus:'text',mode:'edit',modal:'move'});
  assert.equal(route(el('input',{type:'range'}),dock).focus,'control');
  assert.equal(route(el('span'),el('button'),dock).focus,'control');
});
test('plain region passes while custom control semantics stay native',()=>{
  assert.equal(route(el('canvas'),dock).focus,'region');
  assert.equal(route(el('div',{role:'spinbutton'}),dock).focus,'text');
  assert.equal(route(el('div',{role:'radio'}),dock).focus,'control');
});
test('contenteditable inheritance honors false boundary',()=>{
  let editor=el('div',{contenteditable:'plaintext-only'});
  assert.equal(route(el('span'),editor,dock).focus,'text');
  assert.equal(route(el('span',{contenteditable:'false'}),editor,dock).focus,'region');
});
test('teleported popup ownership and explicit region are independent',()=>{
  let input=el('input'), popup=el('div',{role:'dialog'});
  assert.equal(route(input,popup).focus,'popup');
  assert.equal(route(input,popup).region,null);
  assert.equal(route(input,el('div',{'data-ui-popup':'','data-ui-region':'viewport'})).region,'viewport');
});
test('root keyboard event anchors deepest focused element rather than hover',()=>{
  const active=el('input',{}, {parentNode:dock});
  const host=el('div',{}, {shadowRoot:{activeElement:active}});
  const body=el('body');
  const doc={body,activeElement:host};
  assert.equal(getKeyboardContext({composedPath:()=>[body]},{document:doc}).focus,'text');
});
test('event composed path uses the slotted region before the retargeted host',()=>{
  const outliner=el('section',{'data-dock-area':'outliner'});
  const edit=el('input');
  const x=getKeyboardContext({target:dock,composedPath:()=>[edit,outliner,dock]},{modal:'move'});
  assert.equal(x.region,'outliner');
  assert.equal(x.focus,'text');
  assert.equal(x.modal,'move');
});
test('a real canvas event does not reuse an unrelated focused input',()=>{
  const x=getKeyboardContext({composedPath:()=>[el('canvas'),dock]},{document:{activeElement:el('input')}});
  assert.equal(x.region,'viewport');
  assert.equal(x.focus,'region');
});
