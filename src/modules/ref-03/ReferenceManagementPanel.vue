<script setup>
import {computed,ref,shallowRef,watch} from 'vue'
import {
 captureReferenceManagementScope,managementActionEnabled,referenceManagementDraft,referenceManagementList,transformAxisLocked,
} from './reference-management-ui.mjs'
import {createReferenceManagementController} from './reference-management-controller.mjs'

const props=defineProps({live:{type:Object,required:true},commit:Function})
const emit=defineEmits(['receipt','error'])
const explicitTarget=ref(null)
const entries=computed(()=>referenceManagementList(props.live?.objects))
const target=computed(()=>{
 const contains=n=>entries.value.some(row=>row.name===n)
 return contains(explicitTarget.value)?explicitTarget.value
  :contains(props.live?.active)?props.live.active:entries.value[0]?.name??null
})
const view=computed(()=>entries.value.find(r=>r.name===target.value)??null)
const state=shallowRef(Object.freeze({phase:'idle',action:'transform',draft:null,message:''}))
const currentAction=computed(()=>state.value.action)
const controller=createReferenceManagementController({
 getLive:()=>props.live,getTarget:()=>target.value,
 onState:s=>{state.value=s},commit:request=>props.commit(request),
 onReceipt:(reply,request)=>emit('receipt',reply,request),
 onError:(error,request)=>emit('error',error,request),
})
watch(()=>[props.live,target.value],()=>controller.observe(),{deep:true,flush:'sync'})
watch(()=>props.live?.workspace,()=>{explicitTarget.value=null},{flush:'sync'})
const draft=computed(()=>state.value.draft??referenceManagementDraft(view.value,currentAction.value))
const frozen=computed(()=>['pending','uncertain'].includes(state.value.phase))
const availability=computed(()=>!!props.commit&&!!captureReferenceManagementScope(props.live,target.value))
const locked=computed(()=>frozen.value||!availability.value||!managementActionEnabled(view.value,currentAction.value))
const canApply=computed(()=>{
 void state.value
 return !locked.value&&controller.canApply()
})
const axes=['X','Y','Z']
const tabs=[
 {value:'transform',label:'变换',en:'Transform'},
 {value:'flags',label:'锁定',en:'Locks'},
 {value:'visibility',label:'可见性',en:'Visibility'},
 {value:'parent',label:'父级',en:'Parent'},
]
const transformRows=[
 {value:'location',label:'位置',en:'Location'},
 {value:'rotation',label:'旋转',en:'Rotation'},
 {value:'scale',label:'缩放',en:'Scale'},
]
const lockRows=[
 {value:'lockLocation',label:'位置',en:'Location'},
 {value:'lockRotation',label:'旋转',en:'Rotation'},
 {value:'lockScale',label:'缩放',en:'Scale'},
]
const currentLabel=computed(()=>tabs.find(t=>t.value===currentAction.value)?.label??'')
const description=computed(()=>{
 if(!availability.value)return props.live?.display==='object'?'当前场景不可写。':'切回物体模式后可调整参考对象。'
 if(!managementActionEnabled(view.value,currentAction.value)){
  if((view.value?.hideSelect||view.value?.hidden)&&['transform','parent'].includes(currentAction.value))
   return '请先在「锁定」或「可见性」解除限制。'
  return '此参考对象的该项属性只读。'
 }
 if(state.value.phase==='draft'&&!canApply.value)return '没有变更，或输入值不在允许范围内。'
 return '应用后写入 .blend，取消不会改变场景。'
})
function chooseTarget(name){
 if(!frozen.value&&entries.value.some(row=>row.name===name))explicitTarget.value=name
}
function change(key,value,index){if(!locked.value)controller.set(key,value,index)}
function apply(){
 if(canApply.value){
  // Pin the manager target through the native reply. If the confirmed edit
  // hides or locks its viewport selection, the user can still reveal it.
  explicitTarget.value=target.value
  void controller.apply(state.value,true)
 }
}
function escape(event){
 if(state.value.phase==='idle')return
 event.preventDefault()
 event.stopPropagation()
 controller.cancel()
}
</script>

<template>
 <div class="reference-management-panel">
  <slot/>
  <section class="ref-management-section" aria-label="参考对象管理" :data-phase="state.phase"
   :data-target="target??''" @keydown.esc="escape">
   <h3>参考对象管理 <span>Image Empty</span></h3>
   <p v-if="!entries.length" class="ref-management-note">场景中没有可管理的参考图像。</p>
   <template v-else>
    <label class="ref-management-pair">
     <span>参考对象</span>
     <select aria-label="选择要管理的参考对象" :value="target??''" :disabled="frozen"
      @change="chooseTarget($event.target.value)">
      <option v-for="entry in entries" :key="entry.name" :value="entry.name">
       {{entry.name}}{{entry.hidden?'（已隐藏）':!entry.visible?'（不在视图）':''}}{{entry.hideSelect?'（禁止选择）':''}}
      </option>
     </select>
    </label>
    <p class="ref-management-note">独立于视口选择。已隐藏或禁止选择的参考图像仍可在这里管理。</p>
    <div class="ref-management-tabs" role="group" aria-label="参考对象属性分组">
     <button v-for="{value,label,en} in tabs" :key="value" type="button" :aria-pressed="currentAction===value"
      :title="en" :disabled="state.phase!=='idle'&&currentAction!==value"
      @click="controller.setAction(value)">{{label}}</button>
    </div>
    <fieldset v-if="view&&draft" :disabled="locked" class="ref-management-fields">
     <template v-if="currentAction==='transform'">
      <div v-for="{value,label,en} in transformRows" :key="value" class="ref-management-group" role="group" :aria-label="label+' · '+en">
       <span>{{label}}<small v-if="value==='rotation'">°</small></span>
       <label v-for="(axis,i) in axes" :key="axis" class="ref-management-axis">
        <span>{{axis}}</span>
        <input type="number" step="any" :aria-label="label+' '+axis" :value="draft[value][i]"
         :title="transformAxisLocked(view,value,i)?'该轴已锁定':en+' '+axis"
         :disabled="transformAxisLocked(view,value,i)" @input="change(value,$event.target.value,i)">
       </label>
      </div>
      <p class="ref-management-note">局部变换 · {{view.rotationMode}}。缩放允许负值，不允许零值。</p>
      <p v-if="['AXIS_ANGLE','QUATERNION'].includes(view.rotationMode)&&view.lockRotations4D&&
       (view.lockRotationW||view.lockRotation.some(Boolean))" class="ref-management-note">
       解锁四维旋转后，才能用欧拉角调整旋转。
      </p>
     </template>
     <template v-else-if="currentAction==='flags'">
      <div v-for="{value,label,en} in lockRows" :key="value" class="ref-management-group" role="group" :aria-label="'锁定'+label+' · '+en">
       <span>{{label}}</span>
       <label v-for="(axis,i) in axes" :key="axis" class="ref-management-check">
        <input type="checkbox" :aria-label="'锁定'+label+' '+axis" :checked="draft[value][i]"
         @change="change(value,$event.target.checked,i)">
        {{axis}}
       </label>
      </div>
      <label v-if="['AXIS_ANGLE','QUATERNION'].includes(view.rotationMode)" class="ref-management-check">
       <input type="checkbox" v-bind:checked="draft.lockRotations4D" @change="change('lockRotations4D',$event.target.checked)">
       锁定原始四维旋转通道
      </label>
      <label v-if="['AXIS_ANGLE','QUATERNION'].includes(view.rotationMode)" class="ref-management-check">
       <input type="checkbox" :checked="draft.lockRotationW" :disabled="!draft.lockRotations4D"
        @change="change('lockRotationW',$event.target.checked)">
       锁定旋转 W
      </label>
      <label class="ref-management-check">
       <input type="checkbox" :checked="draft.hideSelect" @change="change('hideSelect',$event.target.checked)">
       禁止选择
      </label>
     </template>
     <template v-else-if="currentAction==='visibility'">
      <div class="ref-management-pair">
       <span>活动视图层</span>
       <div class="ref-management-tabs" role="group" aria-label="参考对象可见性">
        <button type="button" :aria-pressed="!draft.hidden" @click="change('hidden',false)">显示</button>
        <button type="button" :aria-pressed="draft.hidden" @click="change('hidden',true)">隐藏</button>
       </div>
      </div>
      <p v-if="!view.hidden&&!view.visible" class="ref-management-note">
       对象未单独隐藏，但仍可能被集合或其他原生视图限制隐藏。
      </p>
     </template>
     <template v-else>
      <label class="ref-management-pair">
       <span>父级对象</span>
       <select aria-label="父级对象" :value="draft.parent??''" @change="change('parent',$event.target.value||null)">
        <option value="">无（解除父级）</option>
        <option v-if="view.parent&&!view.eligibleParents.includes(view.parent)" :value="view.parent" disabled>{{view.parent}}（当前）</option>
        <option v-for="candidate in view.eligibleParents" :key="candidate" :value="candidate">{{candidate}}</option>
       </select>
      </label>
      <label class="ref-management-check">
       <input type="checkbox" :checked="draft.keepWorld" @change="change('keepWorld',$event.target.checked)">
       保持世界变换
      </label>
     </template>
    </fieldset>
    <p class="ref-management-note" role="status" aria-live="polite">{{state.message||description}}</p>
    <div class="ref-management-actions">
     <button type="button" :disabled="state.phase!=='draft'" @click="controller.cancel()">取消调整</button>
     <button type="button" :disabled="!canApply" @click="apply">应用{{currentLabel}}</button>
    </div>
   </template>
  </section>
 </div>
</template>

<style scoped>
.reference-management-panel{min-width:0}
.ref-management-section{border-top:1px solid #424242;padding:8px 0;min-width:0}
.ref-management-section h3{margin:0 0 6px;display:flex;gap:5px;justify-content:space-between;flex-wrap:wrap}
.ref-management-section h3 span,.ref-management-note,.ref-management-group small{color:#a7a7a7}
.ref-management-fields{border:0;padding:0;margin:0;min-width:0}
.ref-management-fields:disabled{opacity:.6}
.ref-management-pair{display:flex;gap:6px 8px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin:6px 0}
.ref-management-pair select{min-width:0;max-width:100%;flex:1}
.ref-management-tabs{display:flex;flex-wrap:wrap}
.ref-management-tabs button{border-radius:0;justify-content:center;padding:3px 7px;min-width:0}
.ref-management-tabs button+button{margin-left:-1px}
.ref-management-tabs button:first-child{border-radius:3px 0 0 3px}
.ref-management-tabs button:last-child{border-radius:0 3px 3px 0}
.ref-management-tabs button[aria-pressed=true]{background:#395a82;color:#fff}
.ref-management-tabs button[aria-pressed=true],.ref-management-tabs button:focus-visible{z-index:1}
.ref-management-group{display:grid;grid-template-columns:35px repeat(3,minmax(0,1fr));align-items:center;gap:4px;margin:6px 0}
.ref-management-group small{margin-left:2px}
.ref-management-axis,.ref-management-check{display:flex;align-items:center;gap:4px;min-width:0}
.ref-management-axis input{box-sizing:border-box;width:100%;min-width:0}
.ref-management-check{min-height:19px}
.ref-management-check input{margin:0}
.ref-management-note{margin:5px 0 7px;overflow-wrap:anywhere}
.ref-management-actions{display:flex;justify-content:flex-end;gap:5px;flex-wrap:wrap}
@media(max-width:560px){.ref-management-group{grid-template-columns:1fr 1fr 1fr}.ref-management-group>span{grid-column:1/-1}}
</style>
