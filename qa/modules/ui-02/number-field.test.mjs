import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('../../../', import.meta.url));
const filename=root+'src/modules/ui-02/NumberField.vue';
const req=createRequire(root+'package.json');
const {parse,compileScript}=req('@vue/compiler-sfc');
const {createRenderer,h,reactive,nextTick}=req('vue');
const {descriptor}=parse(readFileSync(filename,'utf8'),{filename});
const module=compileScript(descriptor,{id:'local-test',inlineTemplate:true}).content
  .replaceAll("'vue'",JSON.stringify(pathToFileURL(req.resolve('vue')).href))
  .replaceAll('"vue"',JSON.stringify(pathToFileURL(req.resolve('vue')).href))
  .replace("'./number-math.mjs'",JSON.stringify(pathToFileURL(root+'src/modules/ui-02/number-math.mjs').href));
const {default:NumberField}=await import('data:text/javascript;base64,'+Buffer.from(module).toString('base64'));

const node=(type)=>({type,children:[],props:{},captures:new Set(), focus(){this.focused=true},select(){this.selected=true},setPointerCapture(i){this.captures.add(i)},releasePointerCapture(i){this.captures.delete(i)},hasPointerCapture(i){return this.captures.has(i)}});
const renderer=createRenderer({
  createElement:node,createText:text=>({...node('#text'),text}),createComment:text=>({...node('#comment'),text}),
  patchProp: (el,k,_,v) => {el.props[k]=v},
  insert:(el,parent,anchor)=>{el.parent=parent; const i=anchor ? parent.children.indexOf(anchor) : -1; if(i>=0) parent.children.splice(i,0,el);else parent.children.push(el)},
  remove:(el)=>{el.parent.children=el.parent.children.filter(n=>n!==el)}, 
  setElementText:(el,text)=>el.text=text,setText:(el,text)=>el.text=text,parentNode:el=>el.parent,
  nextSibling:el=>el.parent?.children[el.parent.children.indexOf(el)+1]
});
test('NumberField gesture, cancellation, focus and IME contract (Vue renderer)', async () => {
const props=reactive({modelValue:0,label:'Location X',step:.1,min:-1,max:1,dragMax:undefined,contextKey:'a',disabled:false});
const events=[];
const container=node('root');
renderer.createApp({render:()=>h(NumberField,{...props,'onUpdate:modelValue':n=>{events.push(n);props.modelValue=n}})}).mount(container);
let wrapper=container.children[0].children[0];
const input=wrapper.children.find(n=>n.type==='input');
let count=0;
const ev=(target,data={})=>({target,currentTarget:target,clientX:0,button:0,pointerId:1,isPrimary:true,shiftKey:false,stopPropagation(){this.stopped=true},preventDefault(){this.defaultPrevented=true},...data});
async function action(el,name,data){
  const event=ev(el,data);el.props[name](event);await nextTick();return event;
}
async function drag(moves,end){await action(wrapper,'onPointerdown');for(let d of moves) await action(wrapper,'onPointermove',d);await action(wrapper,'onPointerup',end);}
async function baseline(){props.modelValue=0;await nextTick();events.length=0;}
await drag([{clientX:64}],{clientX:64});
assert.deepEqual(events,[.8]);count++;
await baseline();
await drag([{clientX:64,shiftKey:true}],{clientX:64,shiftKey:true});
assert.deepEqual(events,[.08]);count++;
await baseline();
await drag([{clientX:32},{clientX:64,shiftKey:true}],{clientX:64,shiftKey:true});
assert.deepEqual(events,[.44]);count++;
await baseline();
await drag([{clientX:100},{clientX:92}],{clientX:92});
assert.deepEqual(events,[.9]);count++;
await baseline();
await drag([{clientX:3,shiftKey:true}],{clientX:3,shiftKey:true});
assert.deepEqual(events,[]);assert.ok(input.selected);
input.value='0.25';await action(input,'onInput');
const enter=await action(input,'onKeydown',{key:'Enter'});
assert(enter.stopped&&enter.defaultPrevented);
await action(input,'onBlur');
assert.deepEqual(events,[.25]);count++;
await baseline();
input.value='1.1';await action(input,'onInput');
await action(input,'onBlur');
assert.equal(input.props['aria-invalid'],'true');
assert.deepEqual(events,[]);
await action(input,'onKeydown',{key:'Escape'});
assert.equal(input.props['aria-invalid'],undefined);
assert.equal(input.props.value,'0');count++;
await action(wrapper,'onPointerdown');
await action(wrapper,'onPointermove',{clientX:40});
props.contextKey='b';await nextTick();
await action(wrapper,'onPointerup',{clientX:70});
assert.deepEqual(events,[]);assert.equal(input.props.value,'0');count++;
await action(wrapper,'onPointerdown');
await action(wrapper,'onPointermove',{clientX:40});
await action(wrapper,'onPointercancel');
assert.deepEqual(events,[]);assert.equal(input.props.value,'0');count++;
await action(wrapper,'onPointerdown');
await action(wrapper,'onPointermove',{clientX:40});
await action(input,'onKeydown',{key:'Escape'});
await action(wrapper,'onPointerup',{clientX:40});
assert.deepEqual(events,[]);assert.equal(input.props.value,'0');count++;
const key=await action(input,'onKeydown',{key:'g'});
assert(key.stopped);count++;
await action(input,'onCompositionstart');
input.value='0.5';await action(input,'onInput',{isComposing:true});
await action(input,'onKeydown',{key:'Enter',isComposing:true});
assert.deepEqual(events,[]);
await action(input,'onCompositionend');
await action(input,'onKeydown',{key:'Enter'});
assert.deepEqual(events,[.5]);count++;
assert.equal(count, 11);
await baseline();
await drag([5, 11, 15, 26, 32, 39, 48, 64].map(clientX => ({clientX})), {clientX:64});
assert.deepEqual(events, [.8]);
await baseline();
await action(wrapper,'onPointerdown');
await action(wrapper,'onPointermove',{clientX:40});
props.disabled=true;await nextTick();
await action(wrapper,'onPointerup',{clientX:60});
assert.deepEqual(events, []);
assert.equal(input.props.value, '0');
props.disabled=false;await nextTick();
await action(wrapper,'onPointerdown');
await action(wrapper,'onPointermove',{clientX:40});
await action(wrapper,'onLostpointercapture');
await action(wrapper,'onPointerup',{clientX:60});
assert.deepEqual(events, []);
assert.equal(input.props.value, '0');

// Pointer-only opt-in: freeze the ceiling for one gesture, never limit typing.
props.max=100;props.dragMax=1;props.modelValue=.95;await nextTick();events.length=0;
await action(wrapper,'onPointerdown');
await action(wrapper,'onPointermove',{clientX:80});
props.dragMax=5;await nextTick();
await action(wrapper,'onPointerup',{clientX:160});
assert.deepEqual(events,[1]);
await action(input,'onKeydown',{key:'Enter'});
input.value='1.25';await action(input,'onInput');
await action(input,'onKeydown',{key:'Enter'});
assert.deepEqual(events,[1,1.25]);
props.dragMax=2;await nextTick();
await drag([{clientX:8}],{clientX:8});
assert.deepEqual(events,[1,1.25,1.35]);
await drag([{clientX:160}],{clientX:160});
assert.deepEqual(events,[1,1.25,1.35,2]);
await action(wrapper,'onPointerdown');
await action(wrapper,'onPointermove',{clientX:-80});
await action(input,'onKeydown',{key:'Escape'});
await action(wrapper,'onPointerup',{clientX:-80});
assert.deepEqual(events,[1,1.25,1.35,2]);
});
