<script setup>
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue'
import {buildParameterPatch,parameterDraft} from './shape-parameter-contract.mjs'
const props=defineProps({scope:Object,info:Object,picked:String,blocked:Boolean,evaluate:Function,preview:Function,show:Function,clear:Function,commit:Function})
const emit=defineEmits(['drafting'])
const root=ref(null),draft=ref(null),showCurrent=ref(false),sending=ref(false),status=ref(''),error=ref('')
let timer=null,sequence=0,controller=null,owner=null,previousObject=null,opening=false
const selected=computed(()=>props.info?.keys.find(k=>k.name===props.picked)??null)
const canStart=computed(()=>!!props.scope?.canWrite&&!!props.info?.editable&&!!selected.value&&!selected.value.isBasis&&!props.blocked&&!sending.value)
const enabled=computed(()=>!!props.scope?.canWrite&&!props.blocked&&!sending.value)
const patch=computed(()=>buildParameterPatch(props.info,draft.value))
const boundsValid=computed(()=>draft.value&&Number.isFinite(Number(draft.value.sliderMin))&&Number.isFinite(Number(draft.value.sliderMax))&&Number(draft.value.sliderMin)<Number(draft.value.sliderMax))
function interrupt(){
  clearTimeout(timer);timer=null;controller?.abort();controller=null;++sequence
}
function clearOwner(){if(owner){props.clear?.(owner);owner=null}}
function endDraft(){if(draft.value){draft.value=null;emit('drafting',false)}}
function valid(scope,g){return props.scope?.id===scope.id&&sequence===g}
async function current(){
  interrupt();clearOwner();status.value='';error.value=''
  const s=props.scope
  if(!showCurrent.value||!s||!props.info?.keys?.length)return
  const c=new AbortController();controller=c;const g=sequence
  status.value='正在读取原生求值…'
  try{
    const r=await props.evaluate(s,c.signal)
    if(!valid(s,g))return
    props.show(s,r);owner=s;status.value='已保存状态 · 原生求值顶点'
  }catch(e){if(valid(s,g)&&!c.signal.aborted){clearOwner();status.value='显示原始网格';error.value=e?.message??'原生求值拒绝'}}
}
function close(){if(sending.value)return;interrupt();endDraft();void current()}
function invalidate(){
  const s=props.scope
  interrupt();clearOwner();endDraft();status.value='';error.value=''
  if(previousObject!==s?.object)showCurrent.value=false
  previousObject=s?.object??null
  if(showCurrent.value&&s&&props.info)void current()
}
watch([()=>props.scope?.id,()=>props.info,()=>props.picked],invalidate,{flush:'sync',immediate:true})
watch(()=>props.scope?.canWrite,yes=>{if(!yes&&draft.value&&!sending.value)close()})
watch(()=>props.blocked,blocked=>{if(blocked&&!sending.value){if(draft.value)endDraft();showCurrent.value=false;interrupt();clearOwner();status.value='';error.value=''}})
onBeforeUnmount(()=>{interrupt();clearOwner();endDraft()})
function toggle(){if(draft.value||sending.value)return;showCurrent.value=!showCurrent.value;void current()}
async function begin(){
  if(!canStart.value||draft.value)return
  opening=true;draft.value=parameterDraft(selected.value);emit('drafting',true);error.value=''
  await nextTick();root.value?.querySelector('input[aria-label=形态键值]')?.focus();opening=false
}
function schedule(){
  if(!draft.value||sending.value)return
  interrupt();clearOwner();error.value=''
  const s=props.scope,data=patch.value
  if(!data||!s){status.value='未应用参数变更';return}
  const g=sequence;status.value='等待原生独立预览…'
  timer=setTimeout(async()=>{
    if(!valid(s,g)||!draft.value)return
    const c=new AbortController();controller=c
    try{
      const r=await props.preview(s,g,data,c.signal)
      if(!valid(s,g)||r.sequence!==g||!draft.value)return
      props.show(s,r);owner=s;status.value='临时原生变形预览 · 未写入'
    }catch(e){if(valid(s,g)&&!c.signal.aborted){clearOwner();status.value='显示原始网格';error.value=e?.message??'独立预览拒绝'}}
  },120)
}
watch(draft,schedule,{deep:true})
async function apply(){
  const s=props.scope,data=patch.value
  if(!s||!data||!enabled.value)return
  interrupt();clearOwner();sending.value=true;showCurrent.value=true;status.value='正在写入原生参数…';error.value=''
  try{
    const ok=await props.commit(s,'shape_key_parameters',data)
    if(props.scope?.id===s.id){
      endDraft();void current()
      if(ok!==true)error.value='操作未获确认；请核对已保存状态，不会自动重复提交'
    }
  }catch(e){if(props.scope?.id===s.id){endDraft();error.value=e?.message??'参数写入未获确认'}}
  finally{sending.value=false}
}
function focusOut(e){
  if(draft.value&&!sending.value&&!opening&&!root.value?.contains(e.relatedTarget))setTimeout(()=>{
    if(draft.value&&!sending.value&&!opening&&!root.value?.contains(document.activeElement))close()
  },0)
}
</script>
<template>
  <section ref="root" class="shape-parameters-panel" aria-label="形态键参数" @focusout="focusOut">
    <div v-if="info" class="shape-parameters-actions">
      <button type="button" :disabled="!scope||!info.keys.length||!!draft||sending||blocked" :aria-pressed="showCurrent" @click="toggle">{{showCurrent?'显示原始网格':'查看原生变形'}}</button>
      <button type="button" :disabled="!canStart||!!draft" @click="begin">编辑参数…</button>
    </div>
    <p v-if="info?.block" class="hint">{{info.block}}</p>
    <p v-if="status" role="status" class="hint">{{status}}</p>
    <p v-if="error" role="alert" class="hint">{{error}}</p>
    <form v-if="draft" class="shape-parameters-form" @submit.prevent="apply" @keydown.esc.stop.prevent="close">
      <p class="hint">相对键：{{draft.key}} · 仅明确应用才写入</p>
      <label>值
        <input type="range" aria-label="形态键值滑块" :min="boundsValid?draft.sliderMin:-10" :max="boundsValid?draft.sliderMax:10" step="0.001" v-model="draft.value" :disabled="sending">
        <input type="number" aria-label="形态键值" min="-10" max="10" step="0.01" v-model="draft.value" :disabled="sending">
      </label>
      <label>最小值<input type="number" aria-label="形态键最小值" min="-10" max="10" step="0.001" v-model="draft.sliderMin" :disabled="sending"></label>
      <label>最大值<input type="number" aria-label="形态键最大值" min="-10" max="10" step="0.001" v-model="draft.sliderMax" :disabled="sending"></label>
      <label>相对于<select aria-label="相对形态键" v-model="draft.relativeKey" :disabled="sending">
        <option v-for="row in info.keys.filter(k=>k.name!==draft.key)" :key="row.name" :value="row.name">{{row.name}}</option>
      </select></label>
      <label class="shape-mute"><input type="checkbox" aria-label="形态键静音" v-model="draft.mute" :disabled="sending">静音</label>
      <div class="shape-parameters-actions"><button type="button" :disabled="sending" @click="close">取消</button><button type="submit" class="apply" :disabled="!patch||!enabled">应用参数</button></div>
    </form>
  </section>
</template>
<style scoped>
.shape-parameters-panel{border-top:1px solid #454545;padding-top:6px;margin-top:6px}
.shape-parameters-actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:4px}
.shape-parameters-actions button{white-space:normal;flex:1}
.shape-parameters-form{display:grid;gap:5px;min-width:0}.shape-parameters-form label{display:grid;gap:3px}.shape-parameters-form input,.shape-parameters-form select{min-width:0;width:100%;box-sizing:border-box}
.shape-parameters-form .shape-mute{display:flex;align-items:center;gap:4px}.shape-mute input{width:auto}
</style>
