import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/ui-07/modifier-add-menu.mjs'
const s={object:'Cube',epoch:1,revision:4,enabled:true,faceCount:6,stack:[]}
const gen=()=>logic.visibleModifierRows('','generate',s)
const item=id=>gen().find(r=>r.kind===id)
test('exact official order and bidirectional search; Boolean and absent algorithms are visibly blocked',()=>{
 assert.deepEqual(gen().map(r=>r.kind),['ARRAY','BEVEL','BOOLEAN','BUILD','DECIMATE','EDGE_SPLIT','MASK','MIRROR','MULTIRES','REMESH','SCREW','SKIN','SOLIDIFY','SUBSURF','TRIANGULATE','VOLUME_TO_MESH','WELD','WIREFRAME'])
 assert.match(item('BOOLEAN').reason,/切割体/u)
 assert.equal(item('BUILD').reason,'未实现')
 assert.equal(logic.visibleModifierRows('subdivision','edit',s)[0].kind,'SUBSURF')
 assert.equal(logic.visibleModifierRows('平面 简化','edit',s)[0].kind,'DECIMATE')
 assert.equal(gen().filter(r=>!r.reason).length,10)
 assert.equal(item('SCREW').op,'screw_modifier')
})
test('exact captured target, revision, caps and known native stack constraints reject stale and unsupported',()=>{
 const key=logic.snapshotKey(s),intent=logic.modifierIntent(item('ARRAY'),s,key)
 assert.ok(intent);assert.equal(logic.modifierIntent(item('BOOLEAN'),s,key),null)
 let calls=0
 assert.equal(logic.dispatchModifierIntent(intent,()=>({...s,revision:5}),{ARRAY:()=>++calls}),false)
 assert.equal(logic.dispatchModifierIntent(intent,()=>s,{ARRAY:()=>++calls}),1)
 assert.equal(calls,1)
 const occupied={...s,stack:[{kind:'MIRROR',name:'Web',showViewport:true}]}
 assert.match(logic.modifierReason(item('MIRROR'),occupied),/数量/u)
 assert.match(logic.modifierReason(item('WELD'),occupied),/混合/u)
 assert.match(logic.modifierReason(item('DECIMATE'),{...s,faceCount:3}),/4 个|4个/u)
})
test('position flips near right or left bounds and clamps small window',()=>{
 assert.equal(logic.modifierPopup({left:700,right:800,top:100,bottom:120},900,600).side,'left')
 assert.equal(logic.modifierPopup({left:20,right:100,top:45,bottom:65},900,600,'left').side,'right')
 const p=logic.modifierPopup({left:230,right:290,top:350,bottom:370},300,380)
 assert.ok(p.left>=8&&p.left+p.width<=292&&p.top+p.maxHeight<=372)
})
const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue'),{parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
const file=await readFile(new URL('../../../src/modules/ui-07/ModifierAddMenu.vue',import.meta.url),'utf8')
const {descriptor,errors}=parse(file);assert.deepEqual(errors,[])
const script=compileScript(descriptor,{id:'ui07'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'ModifierAddMenu.vue',id:'ui07',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
assert.deepEqual(compileStyle({source:descriptor.styles[0].content,filename:'ModifierAddMenu.vue',id:'ui07',scoped:true}).errors,[])
const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
const setupCode=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
const elem=(tag,text='')=>({tag,text,props:{},children:[],parent:null,focus(){this.focused=true},scrollIntoView(){},
 getBoundingClientRect(){return {left:780,right:860,top:100,bottom:128}},
 contains(other){return other===this||this.children.some(c=>c.contains(other))}})
function detach(n){if(n.parent){n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null}}
const walk=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>walk(c,p))]
const txt=n=>n.tag==='#comment'?'':n.text+n.children.map(txt).join('')
async function mount(){
 const main=elem('root'),body=elem('body'),events=[]
 const state=Vue.reactive({...s}),w={innerWidth:900,innerHeight:700,addEventListener(){},removeEventListener(){}},
 doc={addEventListener(){},removeEventListener(){}}
 let api
 const component=Vue.defineComponent({props:['state'],emits:['add'],render,setup(values,ctx){
  const args={...logic,computed:Vue.computed,ref:Vue.ref,shallowRef:Vue.shallowRef,nextTick:Vue.nextTick,watch:Vue.watch,
    onBeforeUnmount:Vue.onBeforeUnmount,defineProps:()=>values,defineEmits:()=>ctx.emit,window:w,document:doc}
  api={...args,...new Function(...Object.keys(args),setupCode+'\nreturn {props,open,query,group,active,captured,box,button,popup,input,rows,key,style,show,close,setGroup,pick,move,categoryKeys,keys} ')(...Object.values(args))}
  return api
 }})
 const renderer=Vue.createRenderer({createElement:elem,createText:t=>elem('#text',t),createComment:t=>elem('#comment',t),
  setElementText(n,t){n.text=t;n.children=[]},setText(n,t){n.text=t},patchProp(n,k,_,v){n.props[k]=v},
  remove:detach,parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
  querySelector:()=>body,
  insert(n,parent,anchor){detach(n);const i=anchor?parent.children.indexOf(anchor):-1;n.parent=parent
   if(i<0)parent.children.push(n);else parent.children.splice(i,0,n)}
 })
 const app=renderer.createApp({setup:()=>()=>Vue.h(component,{state,onAdd:v=>events.push(v)})})
 app.mount(main);await Vue.nextTick()
 return {api,state,main,body,events,unmount:()=>app.unmount()}
}
test('real Vue menu open, mouse disabled item inert, search+Enter, Escape, revision invalidation',async()=>{
 const t=await mount(),a=t.api
 const trigger=walk(t.main,n=>n.tag==='button')[0]
 await trigger.props.onClick();await Vue.nextTick()
 assert.equal(a.open.value,true);assert.ok(a.input.value.focused)
 assert.equal(a.box.value.side,'left')
 const bool=walk(t.body,n=>n.tag==='button'&&txt(n).includes('Boolean'))[0]
 assert.equal(bool.props['aria-disabled'],'true');bool.props.onClick();assert.equal(t.events.length,0)
 a.query.value='array';await Vue.nextTick()
 const evt={target:a.input.value,key:'Enter',preventDefault(){},stopPropagation(){}}
 a.keys({...evt,isComposing:true});assert.equal(t.events.length,0)
 a.keys(evt);await Vue.nextTick();assert.equal(t.events[0].kind,'ARRAY');assert.equal(a.open.value,false)
 await a.show();a.keys({...evt,target:a.input.value,key:'Escape'});assert.equal(a.open.value,false);assert.equal(t.events.length,1)
 await a.show();t.state.revision++;await Vue.nextTick();assert.equal(a.open.value,false);assert.equal(t.events.length,1)
 await a.show();const weld=walk(t.body,n=>n.tag==='button'&&txt(n).includes('Weld'))[0]
 weld.props.onClick();assert.equal(t.events[1].kind,'WELD');assert.equal(a.open.value,false)
 t.unmount()
})
