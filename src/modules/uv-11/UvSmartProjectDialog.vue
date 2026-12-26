<script setup>
import {computed,ref} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {smartProjectSettings} from './smart-project.mjs'

const props=defineProps({
  open:Boolean, session:{type:Object,default:null}, settings:{type:Object,default:null},
  disabled:Boolean, stale:Boolean, reason:{type:String,default:null},
})
const emit=defineEmits(['update:open','update:settings','confirm'])
const cancelButton=ref(null)
const validSession=computed(()=>typeof props.session?.uvMap==='string'&&!!props.session.uvMap&&
  Array.isArray(props.session.ids)&&props.session.ids.length>0&&
  Number.isSafeInteger(props.session.loopCount)&&props.session.loopCount>=3*props.session.ids.length)
const locked=computed(()=>!props.open||props.disabled||props.stale||!!props.reason||!validSession.value)
const valid=computed(()=>smartProjectSettings(props.settings)!==null)
const status=computed(()=>props.stale?'场景、活动 UV 图层或选区已变化，请重新打开此命令。':
  props.reason??(props.disabled||!validSession.value?'当前状态不能写入 UV。':
    !valid.value?'请检查参数范围。':null))
const numberOptions=[
  {key:'angleLimit',label:'角度限制（°）',min:0,max:90,step:'any'},
  {key:'islandMargin',label:'岛边距',min:0,max:1,step:'any'},
  {key:'areaWeight',label:'面积权重',min:0,max:1,step:'any'},
]
const marginOptions=[['SCALED','缩放'],['ADD','相加'],['FRACTION','比例']]
const rotateOptions=[['AXIS_ALIGNED','轴向对齐'],['AXIS_ALIGNED_X','水平对齐'],['AXIS_ALIGNED_Y','垂直对齐']]
function update(key,value){if(!locked.value)emit('update:settings',{...props.settings,[key]:value})}
function numeric(key,event){update(key,event.target.value===''?null:event.target.valueAsNumber)}
function focusCancel(event){if(cancelButton.value){event.preventDefault();cancelButton.value.focus({preventScroll:true})}}
function confirm(){if(!locked.value&&valid.value)emit('confirm')}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil" />
      <DialogContent class="help inset-help uv-smart-dialog" @open-auto-focus="focusCancel">
        <DialogTitle>智能 UV 投影</DialogTitle>
        <DialogDescription>按面法线角度自动分组并投影所选面。只写入原生活动 UV 图层的所选角点。</DialogDescription>
        <dl v-if="session" class="uv-smart-scope">
          <dt>活动 UV 图层</dt><dd><code>{{session.uvMap}}</code></dd>
          <dt>选区</dt><dd>{{session.ids?.length??0}} 个面 · {{session.loopCount??'—'}} 个角点</dd>
        </dl>
        <fieldset :disabled="locked" class="uv-smart-fields">
          <label v-for="opt in numberOptions" :key="opt.key">
            {{opt.label}}
            <input type="number" :min="opt.min" :max="opt.max" :step="opt.step"
              :aria-label="opt.label" :value="settings?.[opt.key]??''" @input="numeric(opt.key,$event)">
          </label>
          <label>边距方式
            <select aria-label="边距方式" :value="settings?.marginMethod" @change="update('marginMethod',$event.target.value)">
              <option v-for="[value,label] in marginOptions" :key="value" :value="value">{{label}}</option>
            </select>
          </label>
          <label>旋转方式
            <select aria-label="旋转方式" :value="settings?.rotateMethod" @change="update('rotateMethod',$event.target.value)">
              <option v-for="[value,label] in rotateOptions" :key="value" :value="value">{{label}}</option>
            </select>
          </label>
          <label class="uv-smart-check"><input type="checkbox" :checked="settings?.correctAspect" @change="update('correctAspect',$event.target.checked)">校正宽高比</label>
          <label class="uv-smart-check"><input type="checkbox" :checked="settings?.scaleToBounds" @change="update('scaleToBounds',$event.target.checked)">缩放到边界</label>
        </fieldset>
        <p class="hint">原生智能投影可能移动选中的 UV 固定点，但保留固定标记。未选 UV 和其它图层不变；结果可能与未选区域重叠。</p>
        <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="locked||!valid" @click="confirm">投影并写入</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.uv-smart-scope {display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 10px;margin:8px 0}
.uv-smart-scope dd {margin:0;min-width:0;overflow-wrap:anywhere}
.uv-smart-fields {border:0;padding:0;margin:8px 0;display:grid;gap:6px;min-width:0}
.uv-smart-fields label {display:flex;align-items:center;justify-content:space-between;gap:8px}
.uv-smart-fields input[type=number],.uv-smart-fields select {width:50%;min-width:0}
.uv-smart-fields .uv-smart-check {justify-content:flex-start}
</style>
