// The standalone fixture runs Vue and the native geometry validation in Chromium.
// It uses geometry measured from Blender, not the production HTTP/journal.
if(typeof document!=='undefined'){
const {computed,createApp,h,nextTick,ref,shallowRef,watch}=await import('vue')
const {default:Dialog}=await import('../../../../src/modules/mesh-49/NativeBridgeEdgeLoopsDialog.vue')
const {createBridgeEdgeLoopsController}=await import('../../../../src/modules/mesh-49/bridge-edge-loops-controller.mjs')
const {captureBridgeEdgeLoopsScope,sameBridgeEdgeLoopsBase,sameBridgeEdgeLoopsScope,bridgeEdgeLoopsDefaults,
 bridgeEdgeLoopsEligibility,validBridgeEdgeLoopsReceipt}=await import('../../../../src/modules/mesh-49/bridge-edge-loops-ui.mjs')
const {nativeFixture}=await import('../bridge-test-data.mjs')
await import('../../../../src/styles.css')

const variants={
 e:{normal:nativeFixture('edge_default'),2:nativeFixture('edge2'),3:nativeFixture('edge3')},
 v:{normal:nativeFixture('vertex_merge')},f:{normal:nativeFixture('face_default')}
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
createApp({
 setup(){
  const displayed=ref(false),scope=shallowRef(null),draft=shallowRef(null),state=shallowRef({phase:'idle'}),opener=ref(null)
  const revision=ref(7),records=ref([]),mode=ref('e'),behavior=ref('ok'),phase=computed(()=>state.value.phase)
  const getLive=()=>({...variants[mode.value].normal.live,revision:revision.value})
  const record=(kind,payload)=>{records.value=[...records.value,{kind,payload}]}
  const responseFor=({mode,numberCuts})=>variants[mode][numberCuts]??variants[mode].normal
  const controller=createBridgeEdgeLoopsController({
   getLive,getDraft:()=>draft.value,blocked:()=>false,onState:s=>{state.value=s},
   preview:async req=>{
    record('preview',req)
    await sleep(behavior.value==='slow'?500:35)
    if(behavior.value==='reject')throw Error('Blender test rejected preview')
    return responseFor(req.bridge).preview(req.revision,req.sequence)
   },
   cancel:async payload=>{record('cancel',payload);await sleep(35)},
   commit:async(cmd,ctx)=>{
    record('commit',cmd)
    const ok=validBridgeEdgeLoopsReceipt(responseFor(cmd.data).receipt(ctx.scope.revision+1),ctx.scope,ctx.preview,ctx.sequence)
    if(ok){displayed.value=false;revision.value++}
    return ok
   }
  })
  function open(){
   const base=captureBridgeEdgeLoopsScope(getLive())
   if(phase.value!=='idle'||!base)return
   scope.value=base;draft.value=bridgeEdgeLoopsDefaults();displayed.value=true
  }
  function setOpen(value){
   if(!value&&phase.value!=='committing'){displayed.value=false;controller.cancel()}
  }
  const current=computed(()=>bridgeEdgeLoopsEligibility(getLive(),draft.value))
  watch([revision,mode],()=>{
   if(displayed.value&&phase.value!=='committing'&&!sameBridgeEdgeLoopsBase(captureBridgeEdgeLoopsScope(getLive()),scope.value))setOpen(false)
   else controller.observe()
  },{flush:'sync'})
  window.bridgeFixture={
   async change(key,value){
    if(key==='revision')revision.value++
    if(key==='mode')mode.value=value
    if(key==='behavior')behavior.value=value
    await nextTick()
   }
  }
  return ()=>h('main',[
   h('button',{id:'open',ref:opener,onClick:open},'桥接循环边'),
   h('pre',{id:'requests'},JSON.stringify(records.value)),
   h('output',{id:'phase'},phase.value),
   h(Dialog,{open:displayed.value,scope:scope.value,draft:draft.value,state:state.value,
    canPreview:phase.value==='idle'&&sameBridgeEdgeLoopsBase(scope.value,current.value),
    canApply:phase.value==='ready'&&sameBridgeEdgeLoopsScope(state.value.scope,current.value),
    'onUpdate:open':setOpen,'onUpdate:draft':d=>{draft.value=d;controller.observe()},
    onPreview:()=>controller.open(),onDiscard:()=>controller.cancel(),onConfirm:c=>controller.apply(c,true),
    onReturnFocus:e=>{e.preventDefault();opener.value?.focus()}}),
  ])
 }
}).mount('#app')
}
