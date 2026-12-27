<script setup>
import {computed,nextTick,onBeforeUnmount,ref,shallowRef,watch} from 'vue'
import {buildShapeKeyIntent,validateShapeKeys} from './shape-key-contract.mjs'
import ShapeParametersPanel from '../key-02-ui/ShapeParametersPanel.vue'
import ShapeVerticesPanel from '../key-03-ui/ShapeVerticesPanel.vue'
const props=defineProps({scope:Object,load:{type:Function,required:true},commit:{type:Function,required:true},
  parametersEnabled:Boolean,evaluate:Function,previewParameters:Function,showEvaluation:Function,clearEvaluation:Function,
  verticesEnabled:Boolean,readVertices:Function,previewVertices:Function,showCage:Function,clearCage:Function,showVertexEvaluation:Function,clearVertexEvaluation:Function})
const parameterInfo=shallowRef(null),parameterDrafting=ref(false),vertexActive=ref(false)
const info=shallowRef(null),draft=ref(null),picked=ref(null),loading=ref(false),sending=ref(false),error=ref(''),field=ref(null)
let loadSerial=0,controller=null
const selected=computed(()=>info.value?.keys.find(k=>k.name===picked.value)??null)
const canWrite=computed(()=>!!props.scope?.canWrite&&!!info.value?.editable&&!loading.value&&!sending.value&&!parameterDrafting.value&&!vertexActive.value)
const intent=computed(()=>buildShapeKeyIntent(info.value,draft.value))
function cancel(){if(!sending.value)draft.value=null}
async function reload(){
  const s=props.scope,g=++loadSerial
  controller?.abort();controller=null
  info.value=null;parameterInfo.value=null;picked.value=null;draft.value=null;loading.value=false;error.value=''
  if(!s)return
  const c=new AbortController();controller=c;loading.value=true
  try{
    const reply=await props.load(s,c.signal)
    if(g!==loadSerial||props.scope?.id!==s.id)return
    if(reply?.revision!==s.revision||reply.object!==s.object||!validateShapeKeys(reply.shapeKeys))throw Error('原生形态键读取回执无效')
    info.value=reply.shapeKeys;parameterInfo.value=validateShapeKeys(reply.shapeParameters)?reply.shapeParameters:null;picked.value=info.value.active??info.value.basis??info.value.keys[0]?.name??null
  }catch(e){if(g===loadSerial&&!c.signal.aborted)error.value=e?.message??'无法读取原生形态键'}
  finally{if(g===loadSerial)loading.value=false}
}
watch(()=>props.scope?.id,reload,{immediate:true,flush:'sync'})
watch(()=>props.scope?.canWrite,enabled=>{if(!enabled&&!sending.value)draft.value=null})
onBeforeUnmount(()=>{++loadSerial;controller?.abort()})
function pick(row){if(!sending.value&&!draft.value)picked.value=row.name}
async function begin(action){
  if(!canWrite.value||draft.value||action==='rename'&&!selected.value)return
  const keys=info.value.keys
  let name=action==='rename'?selected.value.name:'Basis'
  if(action==='create'&&keys.length){
    let n=1;while(keys.some(k=>k.name==='Key '+n))n++;name='Key '+n
  }
  draft.value={action,key:action==='rename'?selected.value.name:null,name}
  await nextTick();field.value?.focus();field.value?.select()
}
async function submit(){
  const s=props.scope,action=intent.value
  if(!s||!action||!canWrite.value)return
  sending.value=true;error.value=''
  try{
    const confirmed=await props.commit(s,action.op,action.data)
    if(props.scope?.id!==s.id)return
    if(confirmed!==true){draft.value=null;error.value='操作未获确认；请重新读取后确认，不会自动重试'}
  }catch(e){if(props.scope?.id===s.id){draft.value=null;error.value=e?.message??'形态键操作未获确认'}}
  finally{sending.value=false}
}
const displayNumber=n=>n===null?'—':String(n)
</script>
<template>
  <section class="shape-keys-panel" aria-label="形态键" @keydown.esc.stop.prevent="cancel">
    <h4>形态键 <small>Shape Keys</small></h4>
    <p v-if="!scope" class="hint">请选择单个活动网格。</p>
    <p v-else-if="loading" role="status" class="hint">正在读取原生形态键…</p>
    <template v-else-if="info">
      <div class="shape-keys-layout">
        <div class="shape-keys-list" role="listbox" aria-label="原生形态键列表">
          <button v-for="row in info.keys" :key="row.name" type="button" role="option"
            :aria-selected="picked===row.name" :aria-label="row.name" :title="row.name+(row.isBasis?' · 原生基准键':'')+(info.active===row.name?' · 原生活动键':'')"
            :class="{selected:picked===row.name}" :disabled="!!draft||sending" @click="pick(row)">
            <span v-if="row.isBasis" class="shape-key-basis" aria-label="基准键">◆</span><span v-else>◇</span>
            <span class="shape-key-name">{{row.name}}</span><span v-if="row.name===info.active" title="原生活动键" aria-label="原生活动键">●</span>
            <span v-if="!row.isBasis" class="shape-key-value">{{displayNumber(row.value)}}</span>
          </button>
          <p v-if="!info.keys.length" class="hint">暂无形态键</p>
        </div>
        <div class="shape-key-actions">
          <button type="button" title="添加原生形态键" aria-label="添加形态键" :disabled="!canWrite||!!draft" @click="begin('create')">＋</button>
          <button type="button" title="本阶段不支持删除" aria-label="删除形态键（未实现）" disabled>−</button>
          <button type="button" title="重命名所选形态键" aria-label="重命名形态键" :disabled="!canWrite||!selected||!!draft" @click="begin('rename')">✎</button>
        </div>
      </div>
      <p v-if="info.block" class="hint">{{info.block}}</p>
      <p v-else-if="!scope.canWrite&&!sending" class="hint">在物体模式且没有其他编辑操作时可修改。</p>
      <p class="hint">{{info.useRelative?'相对':'绝对'}}形态键 · 列表选择仅指定改名目标</p>
      <dl v-if="selected" class="shape-key-readonly">
        <dt>值</dt><dd>{{displayNumber(selected.value)}}</dd><dt>范围</dt><dd>{{displayNumber(selected.sliderMin)}} / {{displayNumber(selected.sliderMax)}}</dd>
        <dt>相对于</dt><dd>{{selected.relativeKey??'—'}}</dd><dt>静音</dt><dd>{{selected.mute?'是':'否'}}</dd>
      </dl>
      <form v-if="draft" class="shape-key-draft" @submit.prevent="submit">
        <label>{{draft.action==='create'?'新形态键名称':'新名称'}}
          <input ref="field" v-model="draft.name" aria-label="形态键名称" type="text" :disabled="sending" autocomplete="off">
        </label>
        <p v-if="draft.action==='create'&&!info.keys.length&&draft.name!=='Basis'" class="hint">将同时创建原生 Basis 和相对键。</p>
        <div><button type="button" :disabled="sending" @click="cancel">取消</button><button type="submit" class="apply" :disabled="!intent||!canWrite">确认</button></div>
      </form>
    </template>
    <ShapeParametersPanel v-if="parametersEnabled" :scope="scope" :info="parameterInfo" :picked="picked"
      :blocked="!!draft||sending||vertexActive" :evaluate="evaluate" :preview="previewParameters" :show="showEvaluation" :clear="clearEvaluation" :commit="commit"
      @drafting="parameterDrafting=$event"/>
    <ShapeVerticesPanel v-if="verticesEnabled" :scope="scope" :info="info" :picked="picked" :blocked="!!draft||sending||parameterDrafting"
      :load="readVertices" :preview="previewVertices" :show-cage="showCage" :clear-cage="clearCage"
      :evaluate="evaluate" :show-evaluation="showVertexEvaluation" :clear-evaluation="clearVertexEvaluation"
      :commit="commit" @active="vertexActive=$event"/>
    <p v-if="error" role="status" class="hint">{{error}}</p>
    <button v-if="error&&scope" type="button" class="wide" :disabled="loading||sending" @click="reload">重新读取</button>
  </section>
</template>
<style scoped>
.shape-keys-panel{margin-top:12px;border-top:1px solid #454545;padding-top:8px;min-width:0}
.shape-keys-panel h4{margin:0 0 6px;font-size:12px}.shape-keys-panel small{font-size:10px;font-weight:400;color:#9c9c9c}
.shape-keys-layout{display:flex;gap:4px}.shape-keys-list{background:#232323;flex:1;min-height:54px;max-height:168px;overflow:auto;border:1px solid #454545;border-radius:4px;min-width:0}
.shape-keys-list button{display:flex;width:100%;gap:5px;align-items:center;border:0;border-radius:0;background:transparent;text-align:left;padding:3px 5px;min-width:0;font-weight:400}
.shape-keys-list button.selected{background:#47749a;color:#fff}.shape-key-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1}
.shape-key-value{font-variant-numeric:tabular-nums}.shape-key-actions{display:flex;flex-direction:column;gap:2px}.shape-key-actions button{min-width:22px;padding:2px 4px}
.shape-key-readonly{display:grid;grid-template-columns:auto minmax(0,1fr);gap:3px 5px;margin:3px 0;font-size:11px}.shape-key-readonly dd{margin:0;overflow-wrap:anywhere}
.shape-key-draft{display:grid;gap:5px;margin-top:6px}.shape-key-draft label{display:grid;gap:4px}.shape-key-draft input{width:100%;min-width:0;box-sizing:border-box}
.shape-key-draft div{display:flex;justify-content:flex-end;gap:4px}.shape-key-draft .apply{min-width:50px}
</style>
