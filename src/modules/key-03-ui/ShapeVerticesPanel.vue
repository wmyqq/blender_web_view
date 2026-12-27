<script setup>
import {computed,nextTick,onBeforeUnmount,ref,shallowRef,watch} from 'vue'
import {rawShapeKeySnapshot,vertexPatch} from './shape-vertex-contract.mjs'
const props=defineProps({scope:Object,info:Object,picked:String,blocked:Boolean,load:Function,preview:Function,
  showCage:Function,clearCage:Function,evaluate:Function,showEvaluation:Function,clearEvaluation:Function,commit:Function})
const emit=defineEmits(['active'])
const form=ref(null),active=ref(false),raw=shallowRef(null),index=ref(null),draft=ref(null),error=ref(''),status=ref(''),sending=ref(false)
let owner=null,generation=0,controller=null,opening=false
const target=computed(()=>props.info?.keys.find(k=>k.name===props.picked)??null)
const canOpen=computed(()=>!!props.scope&&!!target.value&&!props.blocked&&!sending.value)
const coordinate=computed(()=>raw.value?.positions?.[index.value]??null)
const canEdit=computed(()=>active.value&&!!raw.value?.editable&&!raw.value?.isBasis&&!!props.scope?.canWrite&&!props.blocked&&!sending.value&&coordinate.value?.every(Number.isFinite))
const patch=computed(()=>vertexPatch(raw.value,index.value,draft.value))
function interrupt(){controller?.abort();controller=null;++generation}
function valid(o,g){return active.value&&owner===o&&props.scope?.id===o.scope.id&&props.picked===o.key&&generation===g}
function clearEvaluation(o=owner){if(o)props.clearEvaluation(o.scope)}
function close(){
  if(sending.value)return
  interrupt();const o=owner;owner=null
  if(o){props.clearCage(o.scope,o.key);clearEvaluation(o)}
  active.value=false;raw.value=null;index.value=null;draft.value=null;status.value='';error.value='';emit('active',false)
}
function invalidate(){
  // Scope/revision changes invalidate even in-flight commits; never reuse old point IDs.
  interrupt();const o=owner;owner=null
  if(o){props.clearCage(o.scope,o.key);clearEvaluation(o)}
  active.value=false;raw.value=null;index.value=null;draft.value=null;status.value='';error.value='';emit('active',false)
}
watch([()=>props.scope?.id,()=>props.picked],invalidate,{flush:'sync'})
watch(()=>props.blocked,b=>{if(b&&!sending.value)close()})
watch(()=>props.scope?.canWrite,b=>{if(!b&&draft.value&&!sending.value)cancelDraft()})
onBeforeUnmount(invalidate)
function draw(){
  const o=owner;if(!o||!raw.value)return
  props.showCage(o.scope,raw.value,index.value,pick,close)
}
async function current(o=owner){
  if(!o||!active.value)return
  interrupt();clearEvaluation(o);const c=new AbortController();controller=c;const g=generation
  status.value='原始键笼 · 读取已保存混合表面'
  try{
    const value=await props.evaluate(o.scope,c.signal)
    if(!valid(o,g))return
    props.showEvaluation(o.scope,value);status.value='原始键笼（青色） · 已保存原生混合表面'
  }catch(e){if(valid(o,g)&&!c.signal.aborted){clearEvaluation(o);status.value='原始键笼 · 混合求值不可用';error.value=e?.message??'混合求值拒绝'}}
}
async function open(){
  if(!canOpen.value||active.value)return
  const o={scope:props.scope,key:target.value.name};owner=o;active.value=true;emit('active',true)
  interrupt();const c=new AbortController();controller=c;const g=generation
  status.value='读取目标键原始局部坐标…';error.value=''
  try{
    const value=await props.load(o.scope,o.key,c.signal)
    if(!valid(o,g))return
    if(!rawShapeKeySnapshot(value,o.scope,o.key))throw Error('原始形态键读取回执无效')
    raw.value=value;draw();await current(o)
  }catch(e){if(valid(o,g)&&!c.signal.aborted){status.value='原始键笼不可显示';error.value=e?.message??'读取失败'}}
}
function pick(n){
  if(sending.value||!raw.value||!Number.isInteger(n)||!raw.value.positions[n])return
  if(draft.value){draft.value=null;void current()}
  index.value=n;draw()
}
async function begin(){if(canEdit.value&&!draft.value){opening=true;draft.value=coordinate.value.map(String);error.value='';await nextTick();form.value?.querySelector('input')?.focus();opening=false}}
function draftFocusOut(e){if(draft.value&&!sending.value&&!opening&&!form.value?.contains(e.relatedTarget))setTimeout(()=>{if(draft.value&&!sending.value&&!opening&&!form.value?.contains(document.activeElement))cancelDraft()},0)}
function changed(){if(draft.value&&!sending.value){interrupt();clearEvaluation();status.value='待确认的原始局部坐标 · 按预览混合结果查看';error.value=''}}
watch(draft,changed,{deep:true})
function cancelDraft(){if(sending.value)return;draft.value=null;error.value='';void current()}
async function preview(){
  const o=owner,data=patch.value;if(!o||!data||!canEdit.value)return
  interrupt();clearEvaluation(o);const c=new AbortController();controller=c;const g=generation
  status.value='正在独立求值拟议点坐标…';error.value=''
  try{
    const r=await props.preview(o.scope,g,data,c.signal)
    if(!valid(o,g)||r.key!==o.key||r.sequence!==g||!draft.value)return
    props.showEvaluation(o.scope,r);status.value='原始键笼不变 · 拟议原生混合结果（未写入）'
  }catch(e){if(valid(o,g)&&!c.signal.aborted){clearEvaluation(o);status.value='显示原始键笼';error.value=e?.message??'拟议求值拒绝'}}
}
async function apply(){
  const o=owner,data=patch.value;if(!o||!data||!canEdit.value)return
  interrupt();clearEvaluation(o);sending.value=true;error.value=''
  try{
    const ok=await props.commit(o.scope,'shape_key_vertices',data)
    if(owner===o&&props.scope?.id===o.scope.id){
      draft.value=null
      if(ok!==true){error.value='写入未获确认；请核对存档，不自动重试';void current(o)}
    }
  }catch(e){if(owner===o)error.value=e?.message??'写入未获确认'}
  finally{sending.value=false}
}
</script>
<template>
  <section class="shape-vertices-panel" aria-label="指定形态键顶点">
    <h4>形态键原始顶点</h4>
    <button v-if="!active" type="button" class="wide" :disabled="!canOpen" @click="open">显示原始键笼…</button>
    <template v-else>
      <button type="button" class="wide" :disabled="sending" @click="close">退出原始键笼</button>
      <p class="hint">目标 {{picked}} · 青色原始点线用于拾取，混合表面只供预览。Esc 退出。</p>
      <p v-if="raw?.block" class="hint">{{raw.block}}</p>
      <p v-if="raw" class="hint">原始点 {{raw.positions.length}}</p>
      <p v-if="status" role="status" class="hint">{{status}}</p>
      <p v-if="error" role="alert" class="hint">{{error}}</p>
      <div v-if="coordinate">
        <p class="shape-vertex-id" aria-label="原始顶点索引">原始顶点 #{{index}}</p>
        <dl class="shape-vertex-coords"><template v-for="(axis,i) in ['X','Y','Z']" :key="axis"><dt>{{axis}}</dt><dd>{{coordinate[i]??'—'}}</dd></template></dl>
        <button v-if="!draft" type="button" class="wide" :disabled="!canEdit" @click="begin">编辑此原始点…</button>
        <form v-else ref="form" class="shape-vertex-form" @submit.prevent="apply" @keydown.esc.stop.prevent="cancelDraft" @focusout="draftFocusOut">
          <p class="hint">绝对物体局部坐标（不是世界坐标或混合点）</p>
          <label v-for="(axis,i) in ['X','Y','Z']" :key="axis">{{axis}}<input type="number" :aria-label="'原始形态键坐标 '+axis" step="0.01" v-model="draft[i]" :disabled="sending"></label>
          <button type="button" :disabled="!patch||!canEdit" @click="preview">预览混合结果</button>
          <div><button type="button" :disabled="sending" @click="cancelDraft">取消</button><button type="submit" class="apply" :disabled="!patch||!canEdit">应用原始点</button></div>
        </form>
      </div>
      <p v-else-if="raw" class="hint">在视口选择青色原始顶点。</p>
    </template>
  </section>
</template>
<style scoped>
.shape-vertices-panel{border-top:1px solid #454545;margin-top:8px;padding-top:6px}.shape-vertices-panel h4{margin:0 0 5px;font-size:12px}
.shape-vertex-id{margin:3px 0;font-weight:600}.shape-vertex-coords{display:grid;grid-template-columns:20px minmax(0,1fr);gap:3px 4px;margin:4px 0}.shape-vertex-coords dd{margin:0;overflow-wrap:anywhere}
.shape-vertex-form{display:grid;gap:5px;margin-top:4px}.shape-vertex-form label{display:grid;grid-template-columns:20px minmax(0,1fr);align-items:center;gap:3px}.shape-vertex-form input{width:100%;min-width:0;box-sizing:border-box}
.shape-vertex-form div{display:flex;gap:4px;justify-content:flex-end;flex-wrap:wrap}
</style>
