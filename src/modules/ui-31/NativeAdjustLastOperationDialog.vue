<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription} from 'reka-ui'
import {adjustmentDraftProblem} from './adjust-last-operation-ui.mjs'

const props=defineProps({state:{type:Object,required:true}})
const emit=defineEmits(['draft','apply','cancel','return-focus'])
const editing=computed(()=>['editing','error'].includes(props.state.phase))
const applying=computed(()=>props.state.phase==='applying')
const problem=computed(()=>adjustmentDraftProblem(props.state.scope,props.state.draft))
const canApply=computed(()=>editing.value&&!problem.value)
function change(field,value){
 if(editing.value&&props.state.draft)emit('draft',{...props.state.draft,[field.key]:value})
}
function cancel(){if(!applying.value)emit('cancel')}
function submit(){if(canApply.value)emit('apply')}
function preventPendingDismiss(event){if(applying.value)event.preventDefault()}
function fieldLabel(field){return field.label+(field.unit?'（'+field.unit+'）':'')}
</script>

<template>
 <DialogRoot :open="state.open" @update:open="open=>{if(!open)cancel()}">
  <DialogPortal>
   <DialogOverlay class="veil adjust-operation-veil"/>
   <DialogContent class="help adjust-operation-dialog" @escape-key-down="preventPendingDismiss"
    @pointer-down-outside="preventPendingDismiss" @interact-outside="preventPendingDismiss"
    @close-auto-focus="emit('return-focus',$event)">
    <DialogTitle class="adjust-operation-title">调整上一步 · {{state.scope?.label}} <kbd>F9</kbd></DialogTitle>
    <DialogDescription class="adjust-operation-description">基于上次操作前的几何重算，不追加另一条建模操作。</DialogDescription>
    <form v-if="state.scope&&state.draft" novalidate @submit.prevent="submit">
     <p class="adjust-operation-context" :title="state.scope.object">{{state.scope.object}} <span>R{{state.scope.revision}}</span></p>
     <fieldset :disabled="!editing" class="adjust-operation-fields">
      <label v-for="field in state.scope.fields" :key="field.key" :class="{'adjust-operation-checkbox':field.type==='boolean'}">
       <span>{{fieldLabel(field)}}</span>
       <input v-if="field.type==='number'||field.type==='integer'" type="number"
        :aria-label="fieldLabel(field)" :min="field.min" :max="field.max" :step="field.step"
        :value="state.draft[field.key]" @input="change(field,$event.target.value)" @keydown.enter.stop.prevent="submit">
       <input v-else-if="field.type==='boolean'" type="checkbox"
        :aria-label="fieldLabel(field)" :checked="state.draft[field.key]" @change="change(field,$event.target.checked)">
       <select v-else-if="field.type==='enum'" :aria-label="fieldLabel(field)"
        :value="state.draft[field.key]" @change="change(field,$event.target.value)">
        <option v-for="option in field.options" :key="option.value" :value="option.value">{{option.label}}</option>
       </select>
      </label>
     </fieldset>
     <p class="adjust-operation-status" role="status" aria-live="polite" :class="{warn:state.phase==='stale'||state.phase==='error'}">
      {{state.error||(applying?'Blender 正在重新计算，请等待确认…':problem||'等待应用 · 尚未写入')}}
     </p>
     <div class="dialog-actions">
      <button type="button" :disabled="applying" @click="cancel">{{state.phase==='stale'?'关闭':'取消'}}</button>
      <button type="submit" class="apply" :disabled="!canApply">应用</button>
     </div>
    </form>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>

<style scoped>
.adjust-operation-veil{background:#14141428}
.help.adjust-operation-dialog{
 box-sizing:border-box;width:min(334px,calc(100vw - 20px));max-height:calc(100dvh - 20px);
 overflow:auto;padding:12px;border:1px solid #646464;background:#303030
}
.adjust-operation-title{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;margin:0 0 6px}
.adjust-operation-title kbd{color:#aaa;font-size:10px;font-weight:400}
.adjust-operation-description,.adjust-operation-context,.adjust-operation-status{font-size:11px;line-height:1.45;margin:7px 0}
.adjust-operation-description{color:#bdbdbd}
.adjust-operation-context{display:flex;align-items:center;justify-content:space-between;gap:8px;overflow-wrap:anywhere;color:#ddd}
.adjust-operation-context span{color:#9b9b9b;font-variant-numeric:tabular-nums;flex:none}
.adjust-operation-fields{display:grid;gap:6px;border:0;padding:0;margin:0;min-inline-size:0}
.adjust-operation-fields label{display:grid;grid-template-columns:minmax(76px,1fr) minmax(80px,1.3fr);align-items:center;gap:8px}
.adjust-operation-fields label>input:not([type=checkbox]),.adjust-operation-fields select{box-sizing:border-box;width:100%;min-width:0;text-align:left}
.adjust-operation-fields input[type=checkbox]{justify-self:start}
.adjust-operation-fields:disabled{opacity:.65}
.adjust-operation-status{min-height:16px;overflow-wrap:anywhere}
.dialog-actions{margin-top:7px}
@media(max-width:340px){.help.adjust-operation-dialog{padding:9px}.adjust-operation-fields label{gap:5px}}
</style>
