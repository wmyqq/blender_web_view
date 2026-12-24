import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {autoSmoothAngleWitness} from '../../../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs'
import {captureAutoSmoothReadback} from '../../../src/modules/core-21-auto-smooth/auto-smooth-ui.mjs'
import {fixture,fixtureState} from './synthetic-ui-fixture.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
async function parseComponent(name){
 const source=await readFile(new URL('../../../src/modules/core-21-auto-smooth/'+name+'.vue',import.meta.url),'utf8')
 const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
 const compiled=compileScript(descriptor,{id:name})
 assert.deepEqual(compileTemplate({source:descriptor.template.content,id:name,filename:name+'.vue',compilerOptions:{bindingMetadata:compiled.bindings}}).errors,[])
 assert.deepEqual(compileStyle({source:descriptor.styles[0].content,id:name,filename:name+'.vue',scoped:true}).errors,[])
 const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
 const script=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
 return {render,script}
}
function mount(t,C,props,listeners={}){
 let focused=null
 const elem=(tag,text='')=>({tag,text,props:{},children:[],parent:null,focus(){focused=this}})
 const detach=n=>{if(n.parent){n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null}}
 const walk=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>walk(c,p))]
 const text=n=>n.tag==='#comment'?'':n.text+n.children.map(text).join('')
 const root=elem('root'),renderer=Vue.createRenderer({createElement:elem,createText:v=>elem('#text',v),createComment:v=>elem('#comment',v),
  setElementText(n,v){n.text=v;n.children=[]},setText(n,v){n.text=v},patchProp(n,k,_,v){n.props[k]=v},remove:detach,
  parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
  insert(n,p,a){detach(n);n.parent=p;const i=a?p.children.indexOf(a):-1;if(i<0)p.children.push(n);else p.children.splice(i,0,n)}})
 const app=renderer.createApp({setup:()=>()=>Vue.h(C,{...props,...listeners})})
 for(const n of ['Root','Portal','Overlay','Content','Title','Description','Close'])
  app.component('Dialog'+n,Vue.defineComponent({setup(_,{slots}){return ()=>Vue.h('stub-'+n,slots.default?.())}}))
 app.mount(root);t.after(()=>app.unmount())
 return {root,walk:p=>walk(root,p),text:()=>text(root),focused:()=>focused}
}
test('compiled CORE21 dialog explicit angle→preflight→Apply, Cancel default focus, outside dismissal prevented, no implicit submit',async t=>{
 const {render,script}=await parseComponent('ObjectAutoSmoothDialog')
 const received=[],plan=fixture(30),props=Vue.shallowReactive({open:true,ownerId:2,objectName:'A',faceCount:4,smoothBefore:2,angle:30,
  plan:null,sequence:undefined,phase:'params',stage:'选择角度'})
 const C=Vue.defineComponent({props:Object.keys(props),emits:['change-angle','preflight','cancel','confirm'],render,setup(p,ctx){
  const args={computed:Vue.computed,shallowRef:Vue.shallowRef,nextTick:Vue.nextTick,defineProps:()=>p,defineEmits:()=>ctx.emit,autoSmoothAngleWitness}
  return {...args,...new Function(...Object.keys(args),script+'\nreturn {validAngle,canPreflight,canConfirm,focusCancel,input,preflight,apply,cancelButton,emit}')(...Object.values(args))}
 }})
 const h=mount(t,C,props,{onChangeAngle:x=>received.push(['angle',x]),onPreflight:x=>received.push(['preflight',x]),onConfirm:x=>received.push(['confirm',x]),onCancel:()=>received.push(['cancel'])})
 const button=cls=>h.walk(n=>n.tag==='button'&&n.props.class?.includes(cls))[0]
 const cancel=()=>h.walk(n=>n.tag==='button'&&n.props.ref===undefined&&n.props.class===undefined)[0]??h.walk(n=>n.tag==='button')[0]
 const content=h.walk(n=>n.tag==='stub-Content')[0],input=h.walk(n=>n.tag==='input')[0]
 let prevented=false;content.props.onOpenAutoFocus({preventDefault(){prevented=true}});await Vue.nextTick()
 assert.equal(prevented,true);assert.equal(h.focused(),cancel())
 assert.equal(content.props['data-auto-smooth-owner'],2);assert.equal(input.props.value,30)
 let outsidePrevented=false;content.props.onInteractOutside({preventDefault(){outsidePrevented=true}})
 assert.equal(outsidePrevented,true)
 assert.match(h.text(),/原始面着色会改变/);assert.match(h.text(),/最终回执核验/)
 assert.equal(button('auto-smooth-preflight').props.disabled,false);assert.equal(button('auto-smooth-confirm').props.disabled,true)
 button('auto-smooth-confirm').props.onClick();assert.deepEqual(received,[])
 button('auto-smooth-preflight').props.onClick();assert.deepEqual(received,[['preflight',{ownerId:2,angle:30}]])
 props.phase='pending';await Vue.nextTick();assert.equal(button('auto-smooth-preflight').props.disabled,true)
 input.props.onInput({target:{valueAsNumber:60}});assert.deepEqual(received.at(-1),['angle',{ownerId:2,value:60}])
 props.angle=-0;props.phase='params';await Vue.nextTick();assert.equal(button('auto-smooth-preflight').props.disabled,true)
 props.angle=30;props.plan=plan;props.sequence=4;props.phase='ready';await Vue.nextTick()
 assert.match(h.text(),/920a063f/);assert.equal(button('auto-smooth-confirm').props.disabled,false)
 assert.equal(button('auto-smooth-confirm').props.type,'button');assert.equal(h.walk(n=>n.tag==='form').length,0)
 button('auto-smooth-confirm').props.onClick()
 assert.deepEqual(received.at(-1),['confirm',{ownerId:2,sequence:4,plan,confirm:true}])
 props.angle=60;await Vue.nextTick();assert.equal(button('auto-smooth-confirm').props.disabled,true)
 props.angle=30;props.phase='commit';await Vue.nextTick();assert.equal(input.props.disabled,true);assert.equal(button('auto-smooth-confirm').props.disabled,true)
})
test('compiled actual stock readback renders real native angle/bit/pin/Ignore false and actual evaluated sharp count, no mutation controls',async t=>{
 const {render}=await parseComponent('ObjectAutoSmoothReadback'),state=fixtureState(fixture(30),true)
 const info=captureAutoSmoothReadback(state);assert.ok(info)
 const C=Vue.defineComponent({props:['info'],render})
 const h=mount(t,C,{info})
 assert.match(h.text(),/Smooth by Angle/);assert.match(h.text(),/原生只读/);assert.match(h.text(),/920a063f/)
 assert.match(h.text(),/固定最后 Pin to Last是/)
 assert.match(h.text(),/Ignore Sharpnessfalse/);assert.match(h.text(),/实际结果锐边2/)
 assert.equal(h.walk(n=>['input','button','select','form'].includes(n.tag)).length,0)
})
