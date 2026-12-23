<script setup>
import {computed,ref,watch} from 'vue'
import NumberField from '../ui-02/NumberField.vue'

const props=defineProps({options:{type:Array,required:true},objectName:String,revision:Number,disabled:Boolean,previewBlock:String,cannotAdd:Boolean})
const emit=defineEmits(['add','update'])
const selected=ref(''),draft=ref(null),field=ref(null)
const item=computed(()=>props.options.find(m=>m.name===selected.value)??props.options[0])
const context=computed(()=>JSON.stringify([props.objectName,props.revision,item.value?.name]))
const editableSettings=m=>({angleDegrees:m.planarDecimate.angleDegrees,allBoundaries:m.planarDecimate.allBoundaries,showViewport:m.showViewport})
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
    <h4>平面简化 Planar Decimate</h4>
    <p class="hint">非破坏式简化；高角度或开启全部边界可能移除轮廓和全部面。</p>
    <p class="hint" v-if="previewBlock" role="status">{{previewBlock}}，视口显示原始网格。</p>
    <button type="button" class="wide" :disabled="cannotAdd" @click="$emit('add')">添加平面简化修改器</button>
    <template v-if="item&&draft">
      <select class="wide" aria-label="平面简化修改器" :value="item.name" @change="selected=$event.target.value">
        <option v-for="m in options" :key="m.name" :value="m.name">{{m.name}}</option>
      </select>
      <NumberField ref="field" label="平面简化角度（度）" :min="0" :max="180" :step="1"
        :context-key="context" :disabled="disabled" v-model="draft.angleDegrees"/>
      <p class="hint">分界（只读）：{{item.planarDecimate.delimit.join(' · ') || '无'}}</p>
      <label><input type="checkbox" v-model="draft.allBoundaries">简化全部边界</label>
      <label><input type="checkbox" v-model="draft.showViewport">平面简化视口启用</label>
      <button type="button" class="apply wide" :disabled="!valid" @click="save">写入平面简化参数</button>
    </template>
  </fieldset>
</template>
