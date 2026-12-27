<script setup>
import {computed,onBeforeUnmount,ref,shallowRef,watch} from 'vue'
import {INTERPOLATIONS,validInterpolationInfo,interpolationCommand} from './image-interpolation-contract.mjs'
const props=defineProps({scope:Object,load:{type:Function,required:true},commit:{type:Function,required:true}})
const info=shallowRef(null),draft=ref(''),loading=ref(false),sending=ref(false),status=ref(''),error=ref('')
let generation=0,controller=null
const command=computed(()=>interpolationCommand(props.scope,info.value,draft.value))
function cancel(){
 if(sending.value)return
 draft.value=info.value?.interpolation??'';status.value='已取消插值调整 · 未写入'
}
async function reload(){
 const scope=props.scope,g=++generation;controller?.abort();controller=null;info.value=null;draft.value='';loading.value=false;error.value='';status.value=''
 if(!scope)return
 const c=new AbortController();controller=c;loading.value=true
 try{
  const result=await props.load(scope,c.signal)
  if(g!==generation||props.scope?.id!==scope.id)return
  if(!validInterpolationInfo(result,scope))throw Error('原生图像插值回执无效')
  info.value=result;draft.value=result.interpolation??''
 }catch(e){if(g===generation&&!c.signal.aborted)error.value=e?.message??'读取原生插值失败'}
 finally{if(g===generation)loading.value=false}
}
watch(()=>props.scope?.id,reload,{immediate:true,flush:'sync'})
watch(()=>props.scope?.canWrite,canWrite=>{if(!canWrite&&!sending.value&&draft.value!==info.value?.interpolation)cancel()})
onBeforeUnmount(()=>{++generation;controller?.abort()})
async function apply(){
 const scope=props.scope,data=command.value,before=info.value
 if(!data||sending.value||loading.value)return
 sending.value=true;error.value='';status.value='正在写入原生图像插值…'
 try{
  const ok=await props.commit(scope,data,before)
  if(scope.id!==props.scope?.id)return
  if(ok!==true){draft.value=before.interpolation;error.value='原生图像插值未确认，请核对存档后重新读取。'}
 }catch(e){if(scope.id===props.scope?.id)error.value=e?.message??'原生图像插值未确认'}
 finally{sending.value=false}
}
</script>
<template>
 <section class="image-interpolation-panel" aria-label="Image Texture 插值" @keydown.esc.stop.prevent="cancel">
  <h4>Image Texture <small>原生采样器</small></h4>
  <p v-if="!scope" class="hint">请选择单个活动网格的材质槽。</p>
  <p v-else-if="loading" role="status" class="hint">正在读取原生图像插值…</p>
  <template v-else-if="info">
   <p v-if="info.nodeName" class="hint">{{info.nodeName}} · {{info.imageName??'无图像'}}</p>
   <div class="sampler-row">
    <label for="image-interpolation">插值 · Interpolation</label>
    <select id="image-interpolation" v-model="draft" aria-label="图像插值" :disabled="!info.editable||!scope.canWrite||sending">
     <option v-if="!INTERPOLATIONS.includes(draft)" :value="draft">{{draft||'—'}}</option>
     <option value="Linear">线性 · Linear</option><option value="Closest">最近邻 · Closest</option>
    </select>
   </div>
   <p v-if="info.nodeName" class="hint">现值 {{info.interpolation??'—'}} · 延展 {{info.extension??'—'}} · 投影 {{info.projection??'—'}}</p>
   <p v-if="info.block" class="hint">{{info.block}}</p>
   <p v-else-if="!scope.canWrite&&!sending" class="hint">请在物体模式确认当前活动材质槽。</p>
   <div v-if="draft!==info.interpolation||sending" class="sampler-actions"><button type="button" @click="cancel" :disabled="sending">取消</button><button type="button" class="apply" :disabled="!command||sending" @click="apply">应用插值</button></div>
  </template>
  <p v-if="status" role="status" class="hint">{{status}}</p><p v-if="error" role="alert" class="hint">{{error}}</p>
  <button v-if="error&&scope" type="button" class="wide" @click="reload" :disabled="loading||sending">重新读取</button>
 </section>
</template>
<style scoped>
.image-interpolation-panel{border-top:1px solid #454545;margin-top:8px;padding-top:6px;min-width:0}
.image-interpolation-panel h4{font-size:12px;margin:0 0 5px}.image-interpolation-panel small{font-size:10px;font-weight:400;color:#aaa}
.sampler-row{display:grid;grid-template-columns:minmax(60px,1fr) minmax(0,1.25fr);align-items:center;gap:5px}.sampler-row select{width:100%;min-width:0;font-size:11px}.sampler-row label{font-size:11px}.sampler-actions{display:flex;justify-content:flex-end;gap:4px;flex-wrap:wrap}
</style>
