// Real browser UI and actual fetch transport against a disposable local test
// endpoint. Native backend behavior is covered by the independent verifier.
import {createApp,h,ref,shallowRef,watch,nextTick} from 'vue'
import Dialog from '../../../../src/modules/ui-31/NativeAdjustLastOperationDialog.vue'
import {createAdjustLastOperationController} from '../../../../src/modules/ui-31/adjust-last-operation-controller.mjs'
import {liveState} from '../adjust-last-operation-fixtures.mjs'
import '../../../../src/styles.css'
createApp({setup(){
 const opener=ref(null),live=shallowRef(liveState()),states=ref([]),mode=ref('ok')
 const ctrl=createAdjustLastOperationController({
  getLive:()=>live.value,onState:s=>{state.value=s;states.value=[...states.value,s.phase]},
  submit:async payload=>{
   const incomingEpoch=live.value.documentEpoch
   live.value={...live.value,available:false}
   try{
    const response=await fetch('/api/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Fixture-Mode':mode.value},body:JSON.stringify(payload)})
    if(!response.ok)return false
    const answer=await response.json()
    if(live.value.documentEpoch!==incomingEpoch)return false
    live.value={...live.value,revision:answer.revision,lastOperation:answer.lastOperation}
    return true
   }finally{live.value={...live.value,available:true}}
  }
 })
 const state=shallowRef(ctrl.getState())
 watch(live,ctrl.observe,{flush:'sync'})
 const open=()=>ctrl.open()
 const key=e=>{
  if(state.value.open)return
  if(e.code==='F9'){e.preventDefault();open()}
 }
 window.addEventListener('keydown',key)
 window.adjustFixture={
  async change(key,value){if(key==='mode')mode.value=value;else live.value={...live.value,[key]:value};await nextTick()},
  async reset(revision=7,angle=5){live.value=liveState(revision,angle);await nextTick()},
  state:()=>state.value,
  confirm:()=>ctrl.confirm()
 }
 return ()=>h('main',[
  h('button',{id:'open',ref:opener,onClick:open},'调整上一步 F9'),
  h('output',{id:'phase',hidden:true},state.value.phase),
  h('output',{id:'states',hidden:true},JSON.stringify(states.value)),
  h(Dialog,{state:state.value,onDraft:ctrl.updateDraft,onApply:ctrl.confirm,onCancel:ctrl.close,
   onReturnFocus:e=>{e.preventDefault();opener.value?.focus()}})
 ])
}}).mount('#app')
