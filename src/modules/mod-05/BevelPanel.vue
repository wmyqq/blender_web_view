<script setup>
import {computed,ref,watch} from 'vue'
import NumberField from '../ui-02/NumberField.vue'

const props=defineProps({
  options:{type:Array,required:true},
  objectName:{type:String,default:''},
  revision:{type:Number,default:0},
  disabled:Boolean,
})
const emit=defineEmits(['add','update'])
const selectedName=ref(''),draft=ref(null),widthField=ref(null),segmentsField=ref(null)
const selected=computed(()=>props.options.find(m=>m.name===selectedName.value)??props.options[0])
const context=computed(()=>JSON.stringify([props.objectName,props.revision,selected.value?.name]))
const percentage=computed(()=>selected.value?.bevel.offsetType==='PERCENT')
const widthMax=computed(()=>percentage.value?100:1000)
const labels={OFFSET:'偏移 Offset',WIDTH:'宽度 Width',DEPTH:'深度 Depth',PERCENT:'百分比 Percent',ABSOLUTE:'绝对距离 Absolute'}
watch(()=>props.objectName,()=>{selectedName.value=''})
watch(()=>props.options,(after,before)=>{
  if(!before)return
  const fresh=after.filter(m=>!before.some(old=>old.name===m.name))
  if(fresh.length===1&&after.length===before.length+1)selectedName.value=fresh[0].name
})
watch([context,selected],()=>{
  const m=selected.value
  draft.value=m?{width:m.bevel.width,segments:m.bevel.segments,clampOverlap:m.bevel.clampOverlap,showViewport:m.showViewport}:null
},{immediate:true})
const patch=computed(()=>{
  const m=selected.value,d=draft.value
  if(!m||!d)return {}
  const p={}
  if(Math.abs(d.width-m.bevel.width)>1e-7*Math.max(Math.abs(d.width),Math.abs(m.bevel.width)))p.width=d.width
  if(d.segments!==m.bevel.segments)p.segments=d.segments
  if(d.clampOverlap!==m.bevel.clampOverlap)p.clampOverlap=d.clampOverlap
  if(d.showViewport!==m.showViewport)p.showViewport=d.showViewport
  return p
})
const canSave=computed(()=>!props.disabled&&!!selected.value&&Object.keys(patch.value).length>0&&
  widthField.value?.draftValid!==false&&segmentsField.value?.draftValid!==false)
function save(){
  if(canSave.value)emit('update',selected.value.name,{...patch.value})
}
</script>

<template>
  <fieldset :disabled="disabled">
    <h4>倒角 Bevel</h4>
    <button type="button" class="wide" :disabled="options.length>=2" @click="$emit('add')">添加倒角修改器</button>
    <template v-if="selected&&draft">
      <select class="wide" aria-label="倒角修改器" :value="selected.name" @change="selectedName=$event.target.value">
        <option v-for="m in options" :key="m.name" :value="m.name">{{m.name}}</option>
      </select>
      <p class="hint">测量方式：{{labels[selected.bevel.offsetType]??selected.bevel.offsetType}} · 限制：{{selected.bevel.limitMethod}}</p>
      <NumberField ref="widthField" :label="percentage?'倒角百分比':'倒角幅度'" :min="0" :max="widthMax"
        :step="percentage?1:.01" :precision-step="percentage ? .1 : .001" :suffix="percentage?'%':''"
        :context-key="context" :disabled="disabled" v-model="draft.width"/>
      <NumberField ref="segmentsField" label="倒角段数" :min="1" :max="12" :step="1" integer
        :context-key="context" :disabled="disabled" v-model="draft.segments"/>
      <div class="row">
        <label><input type="checkbox" v-model="draft.clampOverlap">限制重叠</label>
        <label><input type="checkbox" v-model="draft.showViewport">倒角视口启用</label>
      </div>
      <button type="button" class="apply wide" :disabled="!canSave" @click="save">写入倒角参数</button>
    </template>
  </fieldset>
</template>
