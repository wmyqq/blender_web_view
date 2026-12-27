// Prevent the repository's default Node test discovery mounting browser DOM.
if(typeof document!=='undefined'){
const {computed,createApp,h,ref,shallowRef,watch,nextTick}=await import('vue')
const {default:Dialog}=await import('../../../../src/modules/ref-01/ReferenceImageDialog.vue')
const {default:Inspector}=await import('../../../../src/modules/ref-01/ReferenceImageProperties.vue')
const {createReferenceImageController}=await import('../../../../src/modules/ref-01/reference-image-controller.mjs')
const {referenceUploadRequest,referenceContentRequest}=await import('../../../../src/modules/ref-01/reference-image-ui.mjs')
await import('../../../../src/styles.css')

createApp({
 setup(){
  const revision=ref(7),epoch=ref(0),active=ref(null),target=shallowRef(null),dialog=shallowRef({open:false,phase:'closed'})
  const focus=ref(null),token='reference-fixture'
  const getLive=()=>({enabled:true,display:'object',revision:revision.value,epoch:epoch.value,workspace:'layout',
   active:active.value,selected:active.value?[active.value]:[],target:target.value})
  async function send(url,init){
   const response=await fetch(url,init)
   if(!response.ok)throw Object.assign(new Error('fixture rejected'),{code:response.status})
   return response.json()
  }
  const controller=createReferenceImageController({
   getLive,onState:s=>{dialog.value=s},
   commit:i=>{
    if(i.action==='add'){const {url,init}=referenceUploadRequest(i,token);return send(url,init)}
    return send('/api/edit',{method:'POST',headers:{'X-Modeler-Token':token,'Content-Type':'application/json'},body:JSON.stringify(i.request)})
   },
   onReceipt:(reply,intent)=>{
    revision.value=reply.revision
    if(intent.action==='add')active.value=reply.objectSelection.active
    target.value=reply.objects.find(o=>o.name===active.value)
   }
  })
  const canApply=computed(()=>!!dialog.value.scope&&controller.canApply())
  watch([revision,epoch,active,target],controller.observe,{flush:'sync'})
  const loadImage=(r,n,signal)=>{const {url,init}=referenceContentRequest(r,n,token,signal);return send(url,init)}
  const restore=e=>{e.preventDefault();nextTick(()=>focus.value?.focus({preventScroll:true}))}
  function open(action,e){
   focus.value=e?.currentTarget??document.activeElement
   controller.open(action)
  }
  return ()=>h('main',[
   h('button',{id:'open',onClick:e=>open('add',e)},'添加参考图像'),
   h('button',{id:'stale',onClick:()=>{epoch.value++}},'更换项目'),
   h('output',{id:'phase'},dialog.value.phase),
   h('output',{id:'revision'},revision.value),
   target.value&&h(Inspector,{object:target.value,canEdit:true,revision:revision.value,loadImage,onEdit:()=>open('edit')}),
   h(Dialog,{state:dialog.value,canApply:canApply.value,onChoose:controller.choose,onConfigure:controller.configure,
    onClearImage:controller.clearImage,onClose:()=>controller.close(),onConfirm:s=>controller.apply(s,true),onReturnFocus:restore})
  ])
 }
}).mount('#app')
}
