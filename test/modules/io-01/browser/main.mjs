// This fixture exercises the component and actual browser download behavior,
// with a stand-in transport; the independent native verifier covers HTTP + Blender.
if(typeof document!=='undefined'){
 const {createApp,h,nextTick,ref,shallowRef,watch}=await import('vue')
 const {default:Dialog}=await import('../../../../src/modules/io-01/NativeGltfExportDialog.vue')
 const {createGltfExportController}=await import('../../../../src/modules/io-01/gltf-export-controller.mjs')
 const {downloadGltfExport}=await import('../../../../src/modules/io-01/gltf-export-ui.mjs')
 const {sampleLive,exportResponse,deferred}=await import('../gltf-export-fixtures.mjs')
 await import('../../../../src/styles.css')
 createApp({
  setup(){
   const opener=ref(null),live=shallowRef(sampleLive()),records=ref([]),downloads=ref([])
   const mode=ref('ok')
   let delayed=null
   const record=(kind,payload)=>{records.value=[...records.value,{kind,payload}]}
   const ctrl=createGltfExportController({
    getLive:()=>live.value,onState:s=>{state.value=s},
    request:(payload,{signal})=>{
     record('request',payload)
     signal.addEventListener('abort',()=>record('abort'),{once:true})
     if(mode.value==='slow'){
      const wait=deferred()
      delayed=()=>wait.resolve(exportResponse(payload))
      return wait.promise
     }
     return exportResponse(payload,{status:mode.value==='error'?422:200})
    },
    download:file=>{downloadGltfExport(file);downloads.value=[...downloads.value,file.filename]}
   })
   const state=shallowRef(ctrl.getState())
   watch(live,ctrl.observe,{flush:'sync'})
   window.ioFixture={
    async change(key,value){if(key==='mode')mode.value=value;else live.value={...live.value,[key]:value};await nextTick()},
    release(){const done=delayed;delayed=null;done?.()}
   }
   return ()=>h('main',[
    h('button',{id:'open',ref:opener,onClick:ctrl.open},'导出 glTF 2.0…'),
    h('pre',{id:'requests',hidden:true},JSON.stringify(records.value)),
    h('pre',{id:'downloads',hidden:true},JSON.stringify(downloads.value)),
    h('output',{id:'phase',hidden:true},state.value.phase),
    h(Dialog,{state:state.value,'onUpdate:open':open=>{if(!open)ctrl.close()},
     'onUpdate:draft':ctrl.updateDraft,onConfirm:ctrl.confirm,
     onReturnFocus:e=>{e.preventDefault();opener.value?.focus()}}),
   ])
  }
 }).mount('#app')
}
