<script setup>
import {computed,ref,watch} from 'vue'
import NumberField from '../ui-02/NumberField.vue'

const props=defineProps({options:{type:Array,required:true},objectName:String,revision:Number,disabled:Boolean,previewBlock:String})
const emit=defineEmits(['add','update'])
const selected=ref(''),draft=ref(null),angleField=ref(null),offsetField=ref(null)
const item=computed(()=>props.options.find(m=>m.name===selected.value)??props.options[0])
const context=computed(()=>JSON.stringify([props.objectName,props.revision,item.value?.name]))
const editableSettings=m=>({angle:m.screw.angle,screwOffset:m.screw.screwOffset,steps:m.screw.steps,renderSteps:m.screw.renderSteps,axis:m.screw.axis,showViewport:m.showViewport})
watch(()=>props.objectName,()=>{selected.value=''})
watch(()=>props.options,(current,previous)=>{
  const added=current.filter(m=>!previous?.some(before=>before.name===m.name))
  if(previous&&added.length===1&&current.length===previous.length+1)selected.value=added[0].name
})
watch([item,context],()=>{draft.value=item.value?editableSettings(item.value):null},{immediate:true})
const patch=computed(()=>{
  if(!item.value||!draft.value)return {}
  const old=editableSettings(item.value)
  return Object.fromEntries(Object.entries(draft.value).filter(([key,value])=>value!==old[key]))
})
const valid=computed(()=>!props.disabled&&Object.keys(patch.value).length>0&&angleField.value?.draftValid!==false&&offsetField.value?.draftValid!==false)
function save(){if(valid.value)emit('update',item.value.name,{...patch.value})}
</script>
<template>
  <fieldset :disabled="disabled">
    <h4>螺旋 Screw</h4>
    <p class="hint" v-if="previewBlock" role="status">{{previewBlock}}，视口显示原始网格。</p>
    <button type="button" class="wide" :disabled="options.length>=1" @click="$emit('add')">添加螺旋修改器</button>
    <template v-if="item&&draft">
      <select class="wide" aria-label="螺旋修改器" :value="item.name" @change="selected=$event.target.value">
        <option v-for="m in options" :key="m.name" :value="m.name">{{m.name}}</option>
      </select>
      <select class="wide" aria-label="螺旋轴" v-model="draft.axis">
        <option value="X">X 轴</option><option value="Y">Y 轴</option><option value="Z">Z 轴</option>
      </select>
      <NumberField ref="angleField" label="螺旋角度（度）" :min="-360" :max="360" :step="1"
        :context-key="context" :disabled="disabled" v-model="draft.angle"/>
      <NumberField ref="offsetField" label="螺旋偏移" :min="-1000" :max="1000" :step="0.01"
        :context-key="context" :disabled="disabled" v-model="draft.screwOffset"/>
      <NumberField label="视口步数" :min="1" :max="256" :step="1"
        :context-key="context" :disabled="disabled" v-model="draft.steps"/>
      <NumberField label="渲染步数" :min="1" :max="256" :step="1"
        :context-key="context" :disabled="disabled" v-model="draft.renderSteps"/>
      <label><input type="checkbox" v-model="draft.showViewport">螺旋视口启用</label>
      <button type="button" class="apply wide" :disabled="!valid" @click="save">写入螺旋参数</button>
    </template>
  </fieldset>
</template>
