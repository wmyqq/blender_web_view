import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {autoSmoothAngleWitness} from '../../../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs'
import {fixture,fixtureState} from '../core-21-auto-smooth/synthetic-ui-fixture.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
async function parseComponent(name){
 const source=await readFile(new URL('../../../src/modules/core-22-auto-smooth-angle/'+name+'.vue',import.meta.url),'utf8')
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

test('compiled CORE22 modifier Angle dialog empty draft, f32 no-op, READY exact Apply, Cancel focus, outside prevented',async t=>{
 const {render,script}=await parseComponent('ObjectStockAngleDialog')
 const received=[],current=fixtureState(fixture(10,4),true).mesh.objectAutoSmoothStock
 const plan={kind:'OBJECT_AUTO_SMOOTH_ANGLE',object:'A',stockBefore:current,...autoSmoothAngleWitness(30)}
 const props=Vue.shallowReactive({open:true,ownerId:2,objectName:'A',current,angle:null,plan:null,sequence:undefined,phase:'params',stage:'输入角度'})
 const C=Vue.defineComponent({props:Object.keys(props),emits:['change-angle','preflight','cancel','confirm'],render,setup(p,ctx){
  const args={computed:Vue.computed,shallowRef:Vue.shallowRef,nextTick:Vue.nextTick,defineProps:()=>p,defineEmits:()=>ctx.emit,autoSmoothAngleWitness}
  return {...args,...new Function(...Object.keys(args),script+'\nreturn {target,validAngle,canPreflight,canConfirm,focusCancel,input,preflight,apply,cancelButton,emit}')(...Object.values(args))}
 }})
 const h=mount(t,C,props,{onChangeAngle:x=>received.push(['angle',x]),onPreflight:x=>received.push(['preflight',x]),onConfirm:x=>received.push(['confirm',x])})
 const button=cls=>h.walk(n=>n.tag==='button'&&n.props.class?.includes(cls))[0]
 const content=h.walk(n=>n.tag==='stub-Content')[0],input=h.walk(n=>n.tag==='input')[0]
 let prevented=false;content.props.onOpenAutoFocus({preventDefault(){prevented=true}});await Vue.nextTick()
 assert.ok(prevented);assert.equal(h.focused(),h.walk(n=>n.tag==='button')[0])
 assert.equal(content.props['data-stock-angle-owner'],2);assert.equal(input.props.value,'')
 let outside=false;content.props.onInteractOutside({preventDefault(){outside=true}});assert.ok(outside)
 assert.equal(button('stock-angle-preflight').props.disabled,true)
 props.angle=10.0000000001;await Vue.nextTick();assert.equal(button('stock-angle-preflight').props.disabled,true)
 props.angle=30;await Vue.nextTick();assert.equal(button('stock-angle-preflight').props.disabled,false);assert.equal(button('stock-angle-confirm').props.disabled,true)
 button('stock-angle-confirm').props.onClick();assert.deepEqual(received,[])
 button('stock-angle-preflight').props.onClick();assert.deepEqual(received,[['preflight',{ownerId:2,angle:30}]])
 props.phase='pending';await Vue.nextTick();input.props.onInput({target:{valueAsNumber:60}});assert.deepEqual(received.at(-1),['angle',{ownerId:2,value:60}])
 props.phase='ready';props.plan=plan;props.sequence=4;await Vue.nextTick()
 assert.match(h.text(),/c2b8323e/);assert.match(h.text(),/920a063f/)
 assert.equal(button('stock-angle-confirm').props.disabled,false);assert.equal(button('stock-angle-confirm').props.type,'button')
 button('stock-angle-confirm').props.onClick();assert.deepEqual(received.at(-1),['confirm',{ownerId:2,sequence:4,plan,confirm:true}])
 props.angle=60;await Vue.nextTick();assert.equal(button('stock-angle-confirm').props.disabled,true)
 props.angle=30;props.phase='commit';await Vue.nextTick();assert.equal(input.props.disabled,true);assert.equal(button('stock-angle-confirm').props.disabled,true)
 assert.equal(h.walk(n=>n.tag==='form').length,0)
})
