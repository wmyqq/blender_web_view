<script setup>
import {computed,ref} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {
  UV_PROJECTION_CHOICES,UV_PROJECTION_MAX_SIZE,UV_PROJECTION_MIN_VIEW_RADIUS,UV_PROJECTION_DIRECTIONS,UV_PROJECTION_ALIGN,UV_PROJECTION_POLE,
  nativeProjectionSettings,nativeProjectionNeedsView,nativeProjectionViewRotation,
} from './native-projection.mjs'

const props=defineProps({
  open:Boolean,projection:{type:String,default:null},
  session:{type:Object,default:null},settings:{type:Object,default:null},
  disabled:Boolean,stale:Boolean,reason:{type:String,default:null},
})
const emit=defineEmits(['update:open','update:settings','confirm'])
const cancelButton=ref()
const choice=computed(()=>UV_PROJECTION_CHOICES.find(x=>x.projection===props.projection))
const validSession=computed(()=>typeof props.session?.uvMap==='string'&&!!props.session.uvMap&&
  Array.isArray(props.session.ids)&&props.session.ids.length>0&&
  Number.isSafeInteger(props.session.loopCount)&&props.session.loopCount>=3*props.session.ids.length)
const locked=computed(()=>!props.open||props.disabled||props.stale||!!props.reason||!choice.value||!validSession.value)
const valid=computed(()=>nativeProjectionSettings(props.projection,props.settings)!==null)
const autoCube=computed(()=>props.projection==='CUBE'&&props.settings?.cubeSize===null)
const needsView=computed(()=>nativeProjectionNeedsView(props.projection,props.settings))
const noView=computed(()=>needsView.value&&!nativeProjectionViewRotation(props.session?.viewRotation))
const status=computed(()=>props.stale?'场景、视角、活动 UV 图层或选区已变化，请重新打开此命令。':
  props.reason??(props.disabled||!choice.value||!validSession.value?'当前状态不能写入 UV。':
    !valid.value?'请检查参数范围。':noView.value?'缺少当前建模视角。请切换到普通 3D 视角后重开，或选用「对齐物体」。':null))
const radialOptions=[
  {key:'direction',label:'方向',items:UV_PROJECTION_DIRECTIONS},
  {key:'align',label:'对齐',items:UV_PROJECTION_ALIGN},
  {key:'pole',label:'极点',items:UV_PROJECTION_POLE},
]
const sizeOption=computed(()=>props.projection==='CUBE'?{key:'cubeSize',label:'立方体尺寸'}:
  props.projection==='CYLINDER'?{key:'radius',label:'半径'}:null)
const toggleOptions=[{key:'correctAspect',label:'校正宽高比'},
  {key:'clipToBounds',label:'裁剪到边界'},{key:'scaleToBounds',label:'缩放到边界'}]
function update(key,value){if(!locked.value)emit('update:settings',{...props.settings,[key]:value})}
function sizeInput(event){update(sizeOption.value.key,event.target.value===''?'':event.target.valueAsNumber)}
function focusCancel(event){if(cancelButton.value){event.preventDefault();cancelButton.value.focus({preventScroll:true})}}
function confirm(){if(!locked.value&&valid.value&&!noView.value)emit('confirm')}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil" />
      <DialogContent class="help inset-help uv-native-projection-dialog" @open-auto-focus="focusCancel">
        <DialogTitle>{{choice?.label??'原生 UV 投影'}}</DialogTitle>
        <div class="uv-native-projection-scroll">
          <DialogDescription>按所选原生投影方式计算 UV，只写入活动 UV 图层的所选角点。</DialogDescription>
          <dl v-if="session" class="uv-native-projection-scope">
            <dt>活动 UV 图层</dt><dd><code>{{session.uvMap}}</code></dd>
            <dt>选区</dt><dd>{{session.ids?.length??0}} 个面 · {{session.loopCount??'—'}} 个角点</dd>
            <template v-if="needsView&&!noView"><dt>方向基准</dt><dd>打开此命令时的 3D 视角</dd></template>
          </dl>
          <fieldset :disabled="locked" class="uv-native-projection-fields">
            <template v-if="projection==='CYLINDER'||projection==='SPHERE'">
              <label v-for="opt in radialOptions" :key="opt.key">
                {{opt.label}}
                <select :aria-label="opt.label" :value="settings?.[opt.key]" @change="update(opt.key,$event.target.value)">
                  <option v-for="[value,label] in opt.items" :key="value" :value="value">{{label}}</option>
                </select>
              </label>
              <label class="uv-native-projection-check">
                <input type="checkbox" :checked="settings?.seam" @change="update('seam',$event.target.checked)">保留接缝
              </label>
            </template>
            <label v-if="projection==='CUBE'" class="uv-native-projection-check">
              <input type="checkbox" :checked="autoCube" @change="update('cubeSize',$event.target.checked?null:1)">自动计算立方体尺寸
            </label>
            <label v-if="sizeOption&&!autoCube">
              {{sizeOption.label}}
              <input type="number" :min="projection==='CYLINDER'&&needsView?UV_PROJECTION_MIN_VIEW_RADIUS:0" :max="UV_PROJECTION_MAX_SIZE" step="any"
                :aria-label="sizeOption.label" :disabled="projection==='CYLINDER'&&settings?.direction==='ALIGN_TO_OBJECT'" :value="settings?.[sizeOption.key]??''" @input="sizeInput">
            </label>
            <label v-for="opt in toggleOptions" :key="opt.key" class="uv-native-projection-check">
              <input type="checkbox" :checked="settings?.[opt.key]" @change="update(opt.key,$event.target.checked)">{{opt.label}}
            </label>
          </fieldset>
          <p class="hint">未选角点、其它 UV 图层和固定标记保持不变。投影结果可能与未选区域重叠。</p>
          <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        </div>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="locked||!valid||noView" @click="confirm">投影并写入</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.uv-native-projection-dialog {max-height:calc(100dvh - 44px);display:flex;flex-direction:column;overflow:hidden}
.uv-native-projection-scroll {min-height:0;overflow:auto;overscroll-behavior:contain}
.uv-native-projection-dialog .dialog-actions {flex-shrink:0;margin-top:8px}
.uv-native-projection-scope {display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 10px;margin:8px 0}
.uv-native-projection-scope dd {margin:0;min-width:0;overflow-wrap:anywhere}
.uv-native-projection-fields {border:0;padding:0;margin:8px 0;display:grid;gap:6px;min-width:0}
.uv-native-projection-fields label {display:flex;align-items:center;justify-content:space-between;gap:8px}
.uv-native-projection-fields input[type=number],.uv-native-projection-fields select {width:55%;min-width:0}
.uv-native-projection-fields .uv-native-projection-check {justify-content:flex-start}
</style>
