<script setup>
import {computed,shallowRef,watch} from 'vue'
import {captureReferenceViewportScope,referenceViewportDraft,referenceViewportState} from './reference-viewport-ui.mjs'
import {createReferenceViewportController} from './reference-viewport-controller.mjs'

const props=defineProps({live:{type:Object,required:true},commit:Function})
const emit=defineEmits(['receipt','error'])
const state=shallowRef(Object.freeze({phase:'idle',draft:null,message:''}))
const view=computed(()=>referenceViewportState(props.live?.target))
const controller=createReferenceViewportController({
 getLive:()=>props.live,onState:s=>{state.value=s},
 commit:request=>props.commit(request),
 onReceipt:(reply,request)=>emit('receipt',reply,request),
 onError:(error,request)=>emit('error',error,request),
})
watch(()=>props.live,()=>controller.observe(),{deep:true,flush:'sync'})
const draft=computed(()=>state.value.draft??referenceViewportDraft(view.value))
const locked=computed(()=>!props.commit||!captureReferenceViewportScope(props.live)||
 ['pending','uncertain'].includes(state.value.phase))
const canApply=computed(()=>{
 // Reading the rendered state here makes the pure controller's state reactive.
 void state.value
 return !locked.value&&controller.canApply()
})
const groups=[
 {key:'depth',label:'深度 · Depth',items:[['DEFAULT','默认','Default'],['FRONT','前','Front'],['BACK','后','Back']]},
 {key:'side',label:'侧面 · Side',items:[['DOUBLE_SIDED','双面','Both'],['FRONT','正面','Front'],['BACK','背面','Back']]},
]
const visibility=[
 ['showOrthographic','正交 · Orthographic'],
 ['showPerspective','透视 · Perspective'],
 ['onlyAxisAligned','仅轴向 · Only Axis Aligned'],
]
const orientations={
 FRONT:'前视 · Front',RIGHT:'右视 · Right',BACK:'后视 · Back',LEFT:'左视 · Left',TOP:'顶视 · Top',BOTTOM:'底视 · Bottom',
}
function change(k,v){if(!locked.value)controller.set(k,v)}
function apply(){if(canApply.value)void controller.apply(state.value,true)}
function escape(event){
 if(state.value.phase==='idle')return
 event.preventDefault();event.stopPropagation()
 controller.cancel()
}
</script>

<template>
 <div class="content inspect-readonly reference-viewport-panel">
  <slot/>
  <section v-if="view&&draft" class="reference-viewport-controls" aria-label="参考图像视口显示"
   :data-phase="state.phase" @keydown.esc="escape">
   <h3>视口显示 <span>Image Empty</span></h3>
   <fieldset class="ref-viewport-fields" :disabled="locked">
    <div v-for="group in groups" :key="group.key" class="ref-viewport-row">
     <span>{{group.label}}</span>
     <div role="group" :aria-label="group.label" class="ref-viewport-segments">
      <button v-for="[value,label,en] in group.items" :key="value" type="button"
       :aria-pressed="draft[group.key]===value" :aria-label="group.label+'：'+label+' · '+en"
       :title="en" :disabled="group.key==='depth'&&view.inFront"
       @click="change(group.key,value)">{{label}}</button>
     </div>
    </div>
    <p v-if="view.inFront" class="ref-viewport-note">对象已启用「在前面」，覆盖图像深度。</p>
    <div class="ref-viewport-visibility" role="group" aria-label="显示于 · Show In">
     <span>显示于 · Show In</span>
     <div>
      <label v-for="[key,label] in visibility" :key="key">
       <input type="checkbox" :aria-label="label" :checked="draft[key]" @change="change(key,$event.target.checked)">
       {{label}}
      </label>
     </div>
    </div>
    <label class="ref-viewport-row">
     <span>方向预设</span>
     <select aria-label="参考图方向预设" :value="draft.orientation??''" :disabled="!view.canOrient"
      @change="change('orientation',$event.target.value||null)">
      <option value="">保持当前（{{orientations[view.orientation]??'自定义'}}）</option>
      <option v-for="(label,id) in orientations" :key="id" :value="id">{{label}}</option>
     </select>
    </label>
    <p v-if="!view.canOrient" class="ref-viewport-note">此对象的原生变换不支持方向预设。</p>
   </fieldset>
   <p class="ref-viewport-note" role="status" aria-live="polite">{{state.message||(view.editable
    ? '应用后写入 .blend；取消不会改变参考图。':'当前参考图的显示属性只读。')}}</p>
   <div class="ref-viewport-actions">
    <button type="button" :disabled="state.phase!=='draft'" @click="controller.cancel()">取消调整</button>
    <button type="button" :disabled="!canApply" @click="apply">应用显示属性</button>
   </div>
  </section>
 </div>
</template>

<style scoped>
.reference-viewport-panel :slotted(.reference-image-properties){padding:0 0 9px;overflow:visible}
.reference-viewport-controls{border-top:1px solid #424242;padding-top:8px;min-width:0}
.reference-viewport-controls h3{margin:0 0 6px}
.ref-viewport-fields{border:0;padding:0;margin:0;min-width:0}
.ref-viewport-row,.ref-viewport-visibility{display:flex;gap:6px 9px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin:6px 0}
.ref-viewport-row select{max-width:100%;min-width:0}
.ref-viewport-segments{display:inline-flex;min-width:0}
.ref-viewport-segments button{border-radius:0;justify-content:center;padding:3px 7px}
.ref-viewport-segments button+button{margin-left:-1px}
.ref-viewport-segments button:first-child{border-radius:3px 0 0 3px}
.ref-viewport-segments button:last-child{border-radius:0 3px 3px 0}
.ref-viewport-segments button[aria-pressed=true],.ref-viewport-segments button:focus-visible{z-index:1}
.ref-viewport-visibility{align-items:start}
.ref-viewport-visibility label{display:flex;align-items:center;gap:4px;min-height:19px}
.ref-viewport-visibility input{margin:0}
.ref-viewport-note{margin:5px 0 7px;overflow-wrap:anywhere}
.ref-viewport-actions{display:flex;justify-content:flex-end;gap:5px;flex-wrap:wrap}
</style>
