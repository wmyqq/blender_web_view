<script setup>
import {computed, ref, watch} from 'vue'
import NumberField from '../ui-02/NumberField.vue'

const props=defineProps({options:{type:Array,required:true},objectName:String,revision:Number,disabled:Boolean,previewBlock:String})
const emit=defineEmits(['add','update'])
const selection=ref(''), draft=ref(null), fields=new Map()
const axes=['X','Y','Z']
const vectors=[['relativeOffset','相对偏移'],['constantOffset','固定偏移']]
const modifier=computed(()=>props.options.find(m=>m.name===selection.value)??props.options[0])
const fixed=computed(()=>modifier.value?.array.fitType==='FIXED_COUNT')
const context=computed(()=>JSON.stringify([props.objectName,props.revision,modifier.value?.name]))
const source=m=>({...m.array,showViewport:m.showViewport})
watch(()=>props.objectName,()=>{selection.value=''})
watch(()=>props.options,(current,previous)=>{
  const added=current.filter(m=>!previous?.some(old=>old.name===m.name))
  if(previous&&added.length===1&&current.length===previous.length+1)selection.value=added[0].name
})
watch([modifier,context],()=>{
  const m=modifier.value
  draft.value=m?{...source(m),relativeOffset:[...m.array.relativeOffset],constantOffset:[...m.array.constantOffset]}:null
},{immediate:true})
const patch=computed(()=>{
  if(!modifier.value||!draft.value)return {}
  const old=source(modifier.value),d=draft.value, diff={}
  const keys=fixed.value?['count','useRelativeOffset','relativeOffset','useConstantOffset','constantOffset','showViewport']:['showViewport']
  for(const key of keys){
    if(Array.isArray(d[key])?d[key].some((x,i)=>Math.abs(x-old[key][i])>Math.max(1e-9,1e-7*Math.max(Math.abs(x),Math.abs(old[key][i])))):d[key]!==old[key])diff[key]=d[key]
  }
  return diff
})
function collect(key,el){ if(el)fields.set(key,el);else fields.delete(key) }
function valid(){return !props.disabled&&Object.keys(patch.value).length>0&&[...fields.values()].every(f=>f.draftValid!==false)}
function save(){if(valid())emit('update',modifier.value.name,patch.value)}
</script>
<template>
  <fieldset :disabled="disabled" class="array-parameters">
    <h4>阵列 Array</h4>
    <p class="hint" role="status" v-if="previewBlock">{{previewBlock}}，视口显示原始网格。</p>
    <button type="button" class="wide" :disabled="options.length>=2" @click="$emit('add')">添加阵列修改器</button>
    <template v-if="modifier&&draft">
      <select class="wide" aria-label="阵列修改器" :value="modifier.name" @change="selection=$event.target.value">
        <option v-for="m in options" :key="m.name" :value="m.name">{{m.name}}</option>
      </select>
      <p class="hint">{{fixed?'固定数量 Fixed Count':modifier.array.fitType+'（复制参数只读）'}}</p>
      <template v-if="fixed">
        <NumberField :ref="el=>collect('count',el)" label="阵列数量" :min="1" :max="32" :step="1" integer :context-key="context" :disabled="disabled" v-model="draft.count"/>
        <label><input type="checkbox" v-model="draft.useRelativeOffset">启用相对偏移</label>
        <label><input type="checkbox" v-model="draft.useConstantOffset">启用固定偏移</label>
        <template v-for="[key,label] in vectors" :key="key">
          <NumberField v-for="(axis,i) in axes" :key="axis" :ref="el=>collect(key+axis,el)"
            :label="label+' '+axis" :title="label+' '+axis+' · 当前值：'+draft[key][i]" :min="-1000" :max="1000" :step=".1" :precision-step=".01"
            :context-key="context" :disabled="disabled" v-model="draft[key][i]"/>
        </template>
      </template>
      <label><input type="checkbox" v-model="draft.showViewport">阵列视口启用</label>
      <button type="button" class="apply wide" :disabled="!valid()" @click="save">写入阵列参数</button>
    </template>
  </fieldset>
</template>

<style scoped>
.array-parameters { container-type: inline-size; container-name: arrayParameters; }
/* Preserve the X/Y/Z suffix and the actual value in this narrow modifier
   editor without changing shared NumberField interaction or vector state. */
@container arrayParameters (max-width: 180px) {
  .array-parameters :deep(.number-shell) {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    row-gap: 0;
    padding-block: 2px;
  }
  .array-parameters :deep(.number-shell > .number-label) {
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
  }
  .array-parameters :deep(.number-shell > .number-input) {
    width: 100%;
    min-width: 0;
  }
}
</style>
