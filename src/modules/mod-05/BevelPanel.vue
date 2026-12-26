<script setup>
import {computed,ref,watch} from 'vue'
import NumberField from '../ui-02/NumberField.vue'
import {bevelAngleApplies,bevelLimitOptions,bevelLimitPatch,bevelWeightInfo,displayBevelAngle} from '../mod-13/bevel-limit.mjs'
import {bevelAffectOptions,bevelCrossesUnits,bevelMeasureDraft,bevelOffsetInfo,bevelOffsetOptions} from '../mod-14/bevel-measure.mjs'
import {bevelDetailDraft,bevelDetailPatch} from '../mod-15/bevel-detail.mjs'
import {bevelVertexGroupCatalog,bevelVertexGroupDraft,bevelVertexGroupOption,bevelVertexGroupPatch,
  bevelVertexGroupRule,bevelVertexGroupStatus} from '../mod-17/bevel-vertex-group.mjs'

const props=defineProps({
  options:{type:Array,required:true},
  objectName:{type:String,default:''},
  revision:{type:Number,default:0},
  vertexGroupInfo:{type:Object,default:null},
  documentEpoch:{type:Number,default:0},
  disabled:Boolean,
})
const emit=defineEmits(['add','update'])
const selectedName=ref(''),draft=ref(null),widthField=ref(null),segmentsField=ref(null),angleField=ref(null),profileField=ref(null)
const draftContext=ref(null)
const selected=computed(()=>props.options.find(m=>m.name===selectedName.value)??props.options[0])
const context=computed(()=>JSON.stringify([props.documentEpoch,props.objectName,props.revision,selected.value?.name]))
const measure=computed(()=>selected.value&&draft.value?bevelMeasureDraft(selected.value.bevel,draft.value):null)
const offsetInfo=computed(()=>bevelOffsetInfo(draft.value?.offsetType))
const widthContext=computed(()=>JSON.stringify([context.value,draft.value?.offsetType]))
const affect=computed(()=>draft.value?.affect)
const vertexBevel=computed(()=>affect.value==='VERTICES')
const affectDescription=computed(()=>bevelAffectOptions.find(option=>option.value===affect.value)?.description)
const verticesAngle=computed(()=>affect.value==='VERTICES'&&draft.value?.limitMethod==='ANGLE')
const groupCatalog=computed(()=>bevelVertexGroupCatalog(props.vertexGroupInfo))
const canChooseGroup=computed(()=>groupCatalog.value.available&&groupCatalog.value.items.length>0)
const groupUnavailable=computed(()=>groupCatalog.value.available?'请先在右侧「网格数据 → 顶点组」新建组。':
  (groupCatalog.value.reason??'当前没有可用的顶点组列表。'))
const groupLimit=computed(()=>draft.value?.limitMethod==='VGROUP')
const importedGroupLimit=computed(()=>selected.value?.bevel.limitMethod==='VGROUP')
const invertedGroup=computed(()=>selected.value?.bevel.invertVertexGroup??null)
const groupStatus=computed(()=>bevelVertexGroupStatus(draft.value?.vertexGroup,groupCatalog.value,invertedGroup.value,affect.value))
const groupRule=computed(()=>bevelVertexGroupRule(affect.value,invertedGroup.value))
const originalGroup=computed(()=>bevelVertexGroupDraft(selected.value?.bevel).vertexGroup)
const groupBinding=computed(()=>bevelVertexGroupPatch(selected.value?.bevel,draft.value,groupCatalog.value))
const limitOptions=computed(()=>[...bevelLimitOptions,{
  ...bevelVertexGroupOption,
  disabled:!canChooseGroup.value&&!importedGroupLimit.value,
  description:canChooseGroup.value?bevelVertexGroupOption.description:groupUnavailable.value,
}])
const limitDescription=computed(()=>verticesAngle.value?'Angle：角度限制只对边倒角生效；顶点模式不会按夹角筛选。':
  limitOptions.value.find(option=>option.value===draft.value?.limitMethod)?.description??'保留从 Blender 导入的限制方式。')
const showAngle=computed(()=>bevelAngleApplies(affect.value,draft.value?.limitMethod)&&draft.value.angleLimit!==null)
const weightInfo=computed(()=>draft.value?.limitMethod==='WEIGHT'&&selected.value?
  bevelWeightInfo({...selected.value.bevel,affect:affect.value}):null)
watch(()=>[props.documentEpoch,props.objectName,props.options],([epoch,object,after],[previousEpoch,previousObject,before])=>{
  if(epoch!==previousEpoch||object!==previousObject){selectedName.value='';return}
  if(!before)return
  const fresh=after.filter(m=>!before.some(old=>old.name===m.name))
  if(fresh.length===1&&after.length===before.length+1)selectedName.value=fresh[0].name
})
watch([context,selected],()=>{
  const m=selected.value
  draft.value=m?{width:m.bevel.width,segments:m.bevel.segments,clampOverlap:m.bevel.clampOverlap,showViewport:m.showViewport,
    affect:m.bevel.affect,offsetType:m.bevel.offsetType,targetWidth:'',
    limitMethod:m.bevel.limitMethod,angleLimit:displayBevelAngle(m.bevel.angleLimit),...bevelDetailDraft(m.bevel),
    ...bevelVertexGroupDraft(m.bevel)}:null
  draftContext.value=context.value
},{immediate:true})
function setOffsetType(value){
  if(!draft.value||draft.value.offsetType===value)return
  if(bevelCrossesUnits(draft.value.offsetType,value))draft.value.width=selected.value.bevel.width
  draft.value.offsetType=value
  draft.value.targetWidth=''
}
const patch=computed(()=>{
  const m=selected.value,d=draft.value
  if(!m||!d)return {}
  const limit=groupLimit.value?groupBinding.value.patch:bevelLimitPatch({...m.bevel,affect:d.affect},d)
  const p={...limit,...measure.value.patch,...bevelDetailPatch(m.bevel,d)}
  if(d.segments!==m.bevel.segments)p.segments=d.segments
  if(d.clampOverlap!==m.bevel.clampOverlap)p.clampOverlap=d.clampOverlap
  if(d.showViewport!==m.showViewport)p.showViewport=d.showViewport
  return p
})
const canSave=computed(()=>!props.disabled&&!!selected.value&&draftContext.value===context.value&&groupBinding.value.valid&&
  measure.value?.valid&&Object.keys(patch.value).length>0&&
  (measure.value.crossingUnits||widthField.value?.draftValid!==false)&&segmentsField.value?.draftValid!==false&&
  (!showAngle.value||angleField.value?.draftValid!==false)&&profileField.value?.draftValid!==false)
const saveAction=computed(()=>{
  const displayed=context.value
  return {click:()=>{
    if(displayed===context.value&&canSave.value)emit('update',selected.value.name,{...patch.value})
  }}
})
</script>

<template>
  <fieldset :disabled="disabled" class="bevel-parameters">
    <h4>倒角 Bevel</h4>
    <button type="button" class="wide" :disabled="options.length>=2" @click="$emit('add')">添加倒角修改器</button>
    <template v-if="selected&&draft">
      <select class="wide" aria-label="倒角修改器" :value="selected.name" @change="selectedName=$event.target.value">
        <option v-for="m in options" :key="m.name" :value="m.name">{{m.name}}</option>
      </select>
      <label>
        作用范围
        <select class="wide" aria-label="倒角作用范围" :aria-description="affectDescription" :title="affectDescription"
          v-model="draft.affect">
          <option v-for="option in bevelAffectOptions" :key="option.value" :value="option.value"
            :title="option.description">{{option.label}}</option>
        </select>
      </label>
      <label>
        测量方式
        <select class="wide" aria-label="倒角测量方式" :aria-description="offsetInfo.description" :title="offsetInfo.description"
          :value="draft.offsetType" @change="setOffsetType($event.target.value)">
          <option v-for="option in bevelOffsetOptions" :key="option.value" :value="option.value"
            :title="option.description">{{option.label}}</option>
        </select>
      </label>
      <label>
        限制方式
        <select class="wide" aria-label="倒角限制方式" :aria-description="limitDescription" :title="limitDescription"
          v-model="draft.limitMethod">
          <option v-if="!limitOptions.some(option=>option.value===selected.bevel.limitMethod)"
            :value="selected.bevel.limitMethod">保留导入设置</option>
          <option v-for="option in limitOptions" :key="option.value" :value="option.value"
            :disabled="option.disabled" :title="option.description">{{option.label}}</option>
        </select>
      </label>
      <template v-if="groupLimit">
        <label class="bevel-group-label">
          倒角顶点组
          <select :key="context" class="wide" aria-label="倒角顶点组" title="Vertex Group：选择当前网格的现有顶点组。"
            v-model="draft.vertexGroup" :disabled="!canChooseGroup" :aria-invalid="!groupBinding.valid||undefined">
            <option v-if="draft.vertexGroup===''" value="" disabled>{{importedGroupLimit?'未绑定（已导入）':'请选择现有组'}}</option>
            <option v-else-if="!groupStatus.entry" :value="draft.vertexGroup" disabled>
              {{typeof draft.vertexGroup==='string'?'「'+draft.vertexGroup+'」':'未读取绑定'}}（保留原值）
            </option>
            <option v-for="item in groupCatalog.items" :key="item.name" :value="item.name" :title="item.name">
              「{{item.name}}」 · {{item.memberCount}} 点{{item.locked?' · 锁定':''}}
            </option>
          </select>
        </label>
        <button v-if="importedGroupLimit&&draft.vertexGroup!==originalGroup" class="wide" type="button"
          title="Reset Group Draft：仅还原此处组选择，不写入 Blender。" @click="draft.vertexGroup=originalGroup">还原组选择</button>
        <p v-if="groupStatus.entry" class="hint bevel-group-info">
          顶点组：<code>{{groupStatus.entry.name}}</code><template v-if="groupStatus.entry.locked"> · 锁定（可引用）</template>
        </p>
        <p v-else-if="draft.vertexGroup" class="hint bevel-group-info">原组名：<code>{{draft.vertexGroup}}</code></p>
        <p v-if="groupStatus.hint&&(importedGroupLimit||groupStatus.kind==='empty')" class="hint" role="status">{{groupStatus.hint}}</p>
        <p v-if="!canChooseGroup" class="hint">{{groupUnavailable}}</p>
        <p v-if="invertedGroup===true" class="hint" title="Invert Vertex Group：保留 Blender 原生反相，不在这里编辑。">
          反相已开启 · 保留原设置
        </p>
        <p v-if="groupRule" class="hint" :title="groupRule">{{groupRule}}</p>
      </template>
      <NumberField v-if="showAngle" ref="angleField" label="倒角角度" :min="0" :max="180" :step="1"
        :precision-step=".1" suffix="°" title="Angle：相邻面的夹角阈值，范围 0–180°。"
        :context-key="context" :disabled="disabled" v-model="draft.angleLimit"/>
      <p v-if="verticesAngle" class="hint" role="status" :title="limitDescription">角度限制只对边倒角生效，当前可能倒角全部顶点；保留原阈值。</p>
      <p v-if="weightInfo" class="hint weight-info" :title="weightInfo.title">
        权重属性（{{weightInfo.domain}}）：<code v-if="weightInfo.name">{{weightInfo.name}}</code><span v-else>未指定</span>
        <br>{{weightInfo.hint}}
      </p>
      <template v-if="measure.crossingUnits">
        <p class="hint" role="status">百分比与距离不能直接换算。请重新输入{{measure.percentage?'百分比':'距离'}}（0–{{measure.widthMax}}{{measure.percentage?'%':''}}）。</p>
        <label class="cross-width" :title="offsetInfo.description">
          {{offsetInfo.field}}
          <input :key="widthContext" :value="draft.targetWidth" type="number" inputmode="decimal" min="0"
            :max="measure.widthMax" step="any" required :aria-label="offsetInfo.field"
            :aria-invalid="draft.targetWidth!==''&&!measure.valid?'true':undefined"
            @input="draft.targetWidth=$event.target.value" @keydown.stop @keyup.stop>
        </label>
      </template>
      <NumberField v-else ref="widthField" :label="offsetInfo.field" :min="0" :max="measure.widthMax"
        :step="measure.percentage?1:.01" :precision-step="measure.percentage ? .1 : .001"
        :suffix="measure.percentage?'%':''" :title="offsetInfo.description + ' · 当前值：' + draft.width"
        :context-key="widthContext" :disabled="disabled" v-model="draft.width"/>
      <NumberField ref="segmentsField" label="倒角段数" :min="1" :max="12" :step="1" integer
        :context-key="context" :disabled="disabled" v-model="draft.segments"/>
      <NumberField v-if="draft.profile!==null" ref="profileField" label="倒角轮廓" :min="0" :max="1"
        :step=".05" :precision-step=".005" title="Superellipse Profile：调整倒角截面，范围 0–1。"
        :context-key="context" :disabled="disabled" v-model="draft.profile"/>
      <p v-else-if="selected.bevel.profileType==='CUSTOM'" class="hint"
        title="Custom Profile：保留原 Blender 自定义曲线，不做转换。">自定义轮廓（保留导入曲线）</p>
      <div class="bevel-detail-switches" role="group" aria-label="倒角着色与标记">
        <label v-if="typeof draft.hardenNormals==='boolean'" title="Harden Normals：调整倒角面的法线，使其与相邻面衔接。">
          <input type="checkbox" v-model="draft.hardenNormals">硬化法线
        </label>
        <label v-if="typeof draft.markSeam==='boolean'" title="Mark Seams：按 Blender 原生规则在通过倒角后的边上延续接缝。不修改原网格，不重展 UV。">
          <input type="checkbox" v-model="draft.markSeam" :disabled="vertexBevel">标记接缝
        </label>
        <label v-if="typeof draft.markSharp==='boolean'" title="Mark Sharp：按 Blender 原生规则在通过倒角后的边上延续锐边标记。不修改原网格。">
          <input type="checkbox" v-model="draft.markSharp" :disabled="vertexBevel">标记锐边
        </label>
      </div>
      <p v-if="vertexBevel&&typeof draft.markSeam==='boolean'" class="hint">接缝和锐边标记仅用于边倒角，保留原设置。</p>
      <div class="row">
        <label><input type="checkbox" v-model="draft.clampOverlap">限制重叠</label>
        <label><input type="checkbox" v-model="draft.showViewport">倒角视口启用</label>
      </div>
      <button :key="context" type="button" class="apply wide" :disabled="!canSave" v-on="saveAction">写入倒角参数</button>
    </template>
  </fieldset>
</template>

<style scoped>
.bevel-parameters { container-type: inline-size; container-name: bevelParameters; }
/* Only the existing Bevel fields adapt: keep NumberField's pointer, keyboard
   and numeric state unchanged while giving each caption and value room. */
@container bevelParameters (max-width: 160px) {
  .bevel-parameters :deep(.number-shell) {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    row-gap: 0;
    padding-block: 2px;
  }
  .bevel-parameters :deep(.number-shell:has(> .number-suffix)) {
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .bevel-parameters :deep(.number-shell > .number-label) {
    grid-column: 1 / -1;
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
  }
  .bevel-parameters :deep(.number-shell > .number-input) {
    width: 100%;
    min-width: 0;
  }
}
.bevel-detail-switches { display: flex; flex-wrap: wrap; gap: 2px 10px; }
.weight-info { overflow-wrap: anywhere; }
.bevel-group-label { display: block; min-width: 0; }
.bevel-group-label select { min-width: 0; max-width: 100%; }
.bevel-group-info code { white-space: pre-wrap; overflow-wrap: anywhere; }
.cross-width { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin: 4px 0; }
.cross-width input { flex: 1 1 4em; min-width: 0; max-width: 100%; }
</style>
