<script setup>
import {computed,ref,watch} from 'vue'
import NumberField from '../ui-02/NumberField.vue'

const props=defineProps({options:{type:Array,required:true},objectName:String,revision:Number,disabled:Boolean,previewBlock:String})
const emit=defineEmits(['add','update'])
const selected=ref(''),draft=ref(null),field=ref(null)
const item=computed(()=>props.options.find(m=>m.name===selected.value)??props.options[0])
const context=computed(()=>JSON.stringify([props.objectName,props.revision,item.value?.name]))
const editableSettings=m=>({mode:m.weld.mode,mergeThreshold:m.weld.mergeThreshold,showViewport:m.showViewport})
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
const valid=computed(()=>!props.disabled&&Object.keys(patch.value).length>0&&field.value?.draftValid!==false)
function save(){if(valid.value)emit('update',item.value.name,{...patch.value})}
</script>
<template>
  <fieldset :disabled="disabled">
    <h4>焊接 Weld</h4>
    <p class="hint" v-if="previewBlock" role="status">{{previewBlock}}，视口显示原始网格。</p>
    <button type="button" class="wide" :disabled="options.length>=1" @click="$emit('add')">添加焊接修改器</button>
    <template v-if="item&&draft">
      <select class="wide" aria-label="焊接修改器" :value="item.name" @change="selected=$event.target.value">
        <option v-for="m in options" :key="m.name" :value="m.name">{{m.name}}</option>
      </select>
      <select class="wide" aria-label="焊接模式" v-model="draft.mode">
        <option value="ALL">全部 All</option>
        <option value="CONNECTED">仅相连 Connected</option>
      </select>
      <NumberField ref="field" label="焊接距离" :min="0" :max="100" :step="0.001"
        :context-key="context" :disabled="disabled" v-model="draft.mergeThreshold"/>
      <label><input type="checkbox" v-model="draft.showViewport">焊接视口启用</label>
      <button type="button" class="apply wide" :disabled="!valid" @click="save">写入焊接参数</button>
    </template>
  </fieldset>
</template>
