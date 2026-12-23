<script setup>
import {computed,ref,watch} from 'vue'
import NumberField from '../ui-02/NumberField.vue'
import {bevelAngleApplies,bevelLimitOptions,bevelLimitPatch,bevelWeightInfo,displayBevelAngle} from '../mod-13/bevel-limit.mjs'

const props=defineProps({
  options:{type:Array,required:true},
  objectName:{type:String,default:''},
  revision:{type:Number,default:0},
  disabled:Boolean,
})
const emit=defineEmits(['add','update'])
const selectedName=ref(''),draft=ref(null),widthField=ref(null),segmentsField=ref(null),angleField=ref(null)
const selected=computed(()=>props.options.find(m=>m.name===selectedName.value)??props.options[0])
const context=computed(()=>JSON.stringify([props.objectName,props.revision,selected.value?.name]))
const percentage=computed(()=>selected.value?.bevel.offsetType==='PERCENT')
const widthMax=computed(()=>percentage.value?100:1000)
const labels={OFFSET:'偏移 Offset',WIDTH:'宽度 Width',DEPTH:'深度 Depth',PERCENT:'百分比 Percent',ABSOLUTE:'绝对距离 Absolute'}
const affect=computed(()=>selected.value?.bevel.affect)
const verticesAngle=computed(()=>affect.value==='VERTICES'&&draft.value?.limitMethod==='ANGLE')
const limitDescription=computed(()=>verticesAngle.value?'Angle：角度限制只对边倒角生效；顶点模式不会按夹角筛选。':
  bevelLimitOptions.find(option=>option.value===draft.value?.limitMethod)?.description??
  (draft.value?.limitMethod==='VGROUP'?'Vertex Group：保留从 Blender 导入的顶点组及其设置。':'保留从 Blender 导入的限制方式。'))
const showAngle=computed(()=>bevelAngleApplies(affect.value,draft.value?.limitMethod)&&draft.value.angleLimit!==null)
const weightInfo=computed(()=>draft.value?.limitMethod==='WEIGHT'&&selected.value?
  bevelWeightInfo(selected.value.bevel):null)
watch(()=>props.objectName,()=>{selectedName.value=''})
watch(()=>props.options,(after,before)=>{
  if(!before)return
  const fresh=after.filter(m=>!before.some(old=>old.name===m.name))
  if(fresh.length===1&&after.length===before.length+1)selectedName.value=fresh[0].name
})
watch([context,selected],()=>{
  const m=selected.value
  draft.value=m?{width:m.bevel.width,segments:m.bevel.segments,clampOverlap:m.bevel.clampOverlap,showViewport:m.showViewport,
    limitMethod:m.bevel.limitMethod,angleLimit:displayBevelAngle(m.bevel.angleLimit)}:null
},{immediate:true})
const patch=computed(()=>{
  const m=selected.value,d=draft.value
  if(!m||!d)return {}
  const p=bevelLimitPatch(m.bevel,d)
  if(Math.abs(d.width-m.bevel.width)>1e-7*Math.max(Math.abs(d.width),Math.abs(m.bevel.width)))p.width=d.width
  if(d.segments!==m.bevel.segments)p.segments=d.segments
  if(d.clampOverlap!==m.bevel.clampOverlap)p.clampOverlap=d.clampOverlap
  if(d.showViewport!==m.showViewport)p.showViewport=d.showViewport
  return p
})
const canSave=computed(()=>!props.disabled&&!!selected.value&&Object.keys(patch.value).length>0&&
  widthField.value?.draftValid!==false&&segmentsField.value?.draftValid!==false&&
  (!showAngle.value||angleField.value?.draftValid!==false))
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
      <p class="hint">测量方式：{{labels[selected.bevel.offsetType]??selected.bevel.offsetType}}</p>
      <p v-if="affect==='EDGES'||affect==='VERTICES'" class="hint"
        :title="affect==='VERTICES'?'Affect: Vertices':'Affect: Edges'">
        作用范围：{{affect==='VERTICES'?'顶点':'边'}}
      </p>
      <label>
        限制方式
        <select class="wide" aria-label="倒角限制方式" :aria-description="limitDescription" :title="limitDescription"
          v-model="draft.limitMethod">
          <option v-if="!bevelLimitOptions.some(option=>option.value===selected.bevel.limitMethod)"
            :value="selected.bevel.limitMethod">
            {{selected.bevel.limitMethod==='VGROUP'?'顶点组（已导入）':'保留导入设置'}}
          </option>
          <option v-for="option in bevelLimitOptions" :key="option.value" :value="option.value"
            :title="option.description">{{option.label}}</option>
        </select>
      </label>
      <NumberField v-if="showAngle" ref="angleField" label="倒角角度" :min="0" :max="180" :step="1"
        :precision-step=".1" suffix="°" title="Angle：相邻面的夹角阈值，范围 0–180°。"
        :context-key="context" :disabled="disabled" v-model="draft.angleLimit"/>
      <p v-if="verticesAngle" class="hint" role="status" :title="limitDescription">角度限制只对边倒角生效，当前可能倒角全部顶点；保留原阈值。</p>
      <p v-if="weightInfo" class="hint weight-info" :title="weightInfo.title">
        权重属性（{{weightInfo.domain}}）：<code v-if="weightInfo.name">{{weightInfo.name}}</code><span v-else>未指定</span>
        <br>{{weightInfo.hint}}
      </p>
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

<style scoped>
.weight-info { overflow-wrap: anywhere; }
</style>
