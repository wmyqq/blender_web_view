<script setup>
import {computed,ref,watch} from 'vue'
import NumberField from '../ui-02/NumberField.vue'

const props=defineProps({options:{type:Array,required:true},objectName:String,revision:Number,disabled:Boolean,previewBlock:String})
const emit=defineEmits(['add','update'])
const selected=ref(''),draft=ref(null),field=ref(null)
const item=computed(()=>props.options.find(m=>m.name===selected.value)??props.options[0])
const context=computed(()=>JSON.stringify([props.objectName,props.revision,item.value?.name]))
const editableSettings=m=>({algorithm:m.subdivision.algorithm,levels:m.subdivision.levels,showViewport:m.showViewport})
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
  <fieldset :disabled="disabled" class="subdivision-parameters">
    <h4>细分曲面 Subdivision Surface</h4>
    <p class="hint" v-if="previewBlock" role="status">{{previewBlock}}，视口显示原始网格。</p>
    <button type="button" class="wide" :disabled="options.length>=2" @click="$emit('add')">添加细分曲面修改器</button>
    <template v-if="item&&draft">
      <select class="wide" aria-label="细分曲面修改器" :value="item.name" @change="selected=$event.target.value">
        <option v-for="m in options" :key="m.name" :value="m.name">{{m.name}}</option>
      </select>
      <select class="wide subdivision-algorithm" aria-label="细分曲面算法" :title="draft.algorithm==='CATMULL_CLARK'?'Catmull–Clark':'简单 Simple'" v-model="draft.algorithm">
        <option value="CATMULL_CLARK">Catmull–Clark</option>
        <option value="SIMPLE">简单 Simple</option>
      </select>
      <NumberField ref="field" label="细分视口级别" :min="0" :max="3" :step="1" integer
        :context-key="context" :disabled="disabled" v-model="draft.levels"/>
      <p class="hint">渲染级别：{{item.subdivision.renderLevels}}（保留原值）</p>
      <label><input type="checkbox" v-model="draft.showViewport">细分视口启用</label>
      <button type="button" class="apply wide" :disabled="!valid" @click="save">写入细分参数</button>
    </template>
  </fieldset>
</template>

<style scoped>
.subdivision-parameters {
  container-type: inline-size;
  container-name: subdivisionParameters;
}
@container subdivisionParameters (max-width: 160px) {
  .subdivision-parameters > button {
    min-width: 0;
    white-space: normal;
    justify-content: center;
    text-align: center;
  }
  .subdivision-parameters > .subdivision-algorithm {
    font-size: 11px;
    padding-inline: 2px;
  }
  /* Keep the real viewport level caption separate from the editable value;
     the existing render-level hint below remains read-only. */
  .subdivision-parameters :deep(.number-shell) {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    row-gap: 0;
    padding-block: 2px;
  }
  .subdivision-parameters :deep(.number-shell > .number-label) {
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
  }
  .subdivision-parameters :deep(.number-shell > .number-input) {
    width: 100%;
    min-width: 0;
  }
}
</style>
