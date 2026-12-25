import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
const req=createRequire(import.meta.url),{parse,compileScript,compileTemplate}=req('@vue/compiler-sfc'),Vue=req('vue')
const source=await readFile(new URL('../../../src/modules/mesh-beautify-faces/BeautifyFacesDialog.vue',import.meta.url),'utf8')
const {descriptor,errors}=parse(source);assert.deepEqual(errors,[]);assert.match(source,/<DialogContent as-child/);assert.match(source,/<section :ref="bindContent"/)
const script=compileScript(descriptor,{id:'beautify-dialog'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'BeautifyFacesDialog.vue',id:'beautify-dialog',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
const code=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
function mount({admit=true}={}){
 const events=[],bindings=[],unmount=[]
 const close={isConnected:true,focus(){events.push('focus-close')}},node={isConnected:true,getAttribute:k=>k==='role'?'dialog':null,contains:x=>Vue.toRaw(x)===close}
 const props={sequence:1,stage:'draft',message:'ready',bind:x=>{bindings.push(x);return admit&&x===node}}
 const args={ref:Vue.ref,onBeforeUnmount:f=>unmount.push(f),defineProps:()=>props,defineEmits:()=>(...e)=>events.push(e)}
 const api=new Function(...Object.keys(args),code+'\nreturn {closeButton,bindContent,openFocus,closeFocus,close}')(...Object.values(args))
 api.closeButton.value=close
 return {api,close,node,props,events,bindings,unmount,evt:()=>({preventDefault(){this.prevented=true}})}
}
test('actual compiled Vue script binds exact genuine asChild section Content before autofocus, no duplicate bind; own Close ref focus and unmount revocation',()=>{
 const h=mount();h.api.bindContent(h.node);h.api.bindContent(h.node)
 assert.deepEqual(h.bindings,[h.node]);const e=h.evt();h.api.openFocus(e)
 assert.equal(e.prevented,true);assert.deepEqual(h.events,['focus-close']);const c=h.evt();h.api.closeFocus(c);assert.equal(c.prevented,true)
 h.api.close();assert.deepEqual(h.events.at(-1),['cancel',true]);h.unmount[0]();assert.equal(h.bindings.at(-1),null)
})
test('actual Vue Content absent/disconnected/wrong role or rejected own binding cannot focus; pre-bind autofocus closes',()=>{
 for(const bad of [{isConnected:false,getAttribute:()=> 'dialog'},{isConnected:true,getAttribute:()=> 'menu'},null]){
  const h=mount();if(bad)h.api.bindContent(bad);h.api.openFocus(h.evt());assert.ok(h.events.some(x=>Array.isArray(x)&&x[0]==='cancel'));assert.ok(!h.events.includes('focus-close'))
 }
 const j=mount({admit:false});j.api.bindContent(j.node);j.api.openFocus(j.evt());assert.ok(!j.events.includes('focus-close'))
 const k=mount();k.api.bindContent(k.node);k.api.bindContent(null);k.api.bindContent(k.node);k.api.openFocus(k.evt());assert.deepEqual(k.bindings,[k.node,null]);assert.ok(!k.events.includes('focus-close'))
})
