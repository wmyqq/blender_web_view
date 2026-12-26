<script setup>
import {computed,ref,watch} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {
  LIGHTMAP_PACK_CHOICES,LIGHTMAP_PACK_QUALITY,LIGHTMAP_PACK_MARGIN,
  lightmapPackNewMapBlock,lightmapPackSettings,lightmapPackTarget,
} from './lightmap-pack.mjs'

const props=defineProps({
  open:Boolean,session:{type:Object,default:null},settings:{type:Object,default:null},
  disabled:Boolean,stale:Boolean,reason:{type:String,default:null},
})
const emit=defineEmits(['update:open','update:settings','confirm'])
const cancelButton=ref()
const sent=ref(false)
watch(()=>props.open,open=>{if(open)sent.value=false},{flush:'sync'})
const validSession=computed(()=>typeof props.session?.uvMap==='string'&&!!props.session.uvMap&&
  Array.isArray(props.session.ids)&&Array.isArray(props.session.maps)&&
  Number.isSafeInteger(props.session.allFaceCount)&&props.session.allFaceCount>0)
const locked=computed(()=>!props.open||props.disabled||props.stale||!!props.reason||!validSession.value)
const target=computed(()=>lightmapPackTarget(validSession.value?props.session:null,props.settings?.context))
const newMapBlock=computed(()=>lightmapPackNewMapBlock(props.session))
const status=computed(()=>props.stale?'场景、活动 UV 图层或选区已变化，请重新打开此命令。':
  props.reason??(props.disabled||!validSession.value?'当前状态不能写入 UV。':
    !lightmapPackSettings(props.settings)?'请检查参数范围。':
    target.value.reason??(props.settings?.newUvMap?newMapBlock.value:null)))
const all=computed(()=>props.settings?.context==='ALL_FACES')
const numericOptions=[
  {key:'quality',label:'打包质量',step:1,...LIGHTMAP_PACK_QUALITY},
  {key:'margin',label:'边距',step:'any',...LIGHTMAP_PACK_MARGIN},
]
function update(key,value){
  if(!locked.value&&!sent.value)emit('update:settings',{...props.settings,[key]:value})
}
function numberInput(key,event){update(key,event.target.value===''?'':event.target.valueAsNumber)}
function focusCancel(event){if(cancelButton.value){event.preventDefault();cancelButton.value.focus({preventScroll:true})}}
function confirm(){
  if(locked.value||status.value||sent.value)return
  sent.value=true
  emit('confirm')
}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil" />
      <DialogContent class="help inset-help uv-lightmap-pack-dialog" @open-auto-focus="focusCancel">
        <DialogTitle>光照贴图打包</DialogTitle>
        <div class="uv-lightmap-pack-scroll">
          <DialogDescription>使用 Blender 原生 Lightmap Pack，将每个目标面的 UV 打包到活动 UV 图层。</DialogDescription>
          <dl v-if="session" class="uv-lightmap-pack-scope">
            <dt>活动 UV 图层</dt><dd><code>{{session.uvMap}}</code></dd>
            <dt>目标范围</dt><dd>{{target.faceCount}} 个面 · {{target.loopCount??'—'}} 个角点</dd>
          </dl>
          <fieldset :disabled="locked||sent" class="uv-lightmap-pack-fields">
            <label>选择
              <select aria-label="选择" :value="settings?.context" @change="update('context',$event.target.value)">
                <option v-for="[value,label] in LIGHTMAP_PACK_CHOICES" :key="value" :value="value">{{label}}</option>
              </select>
            </label>
            <label class="uv-lightmap-pack-check">
              <input type="checkbox" :checked="settings?.packInOne" @change="update('packInOne',$event.target.checked)">共享纹理空间
            </label>
            <label class="uv-lightmap-pack-check">
              <input type="checkbox" :checked="settings?.newUvMap" :disabled="!!newMapBlock" @change="update('newUvMap',$event.target.checked)">新建 UV 图层
            </label>
            <label v-for="opt in numericOptions" :key="opt.key">
              {{opt.label}}
              <input type="number" :aria-label="opt.label" :step="opt.step" :min="opt.min" :max="opt.max"
                :value="settings?.[opt.key]??''" @input="numberInput(opt.key,$event)">
            </label>
          </fieldset>
          <p v-if="all" class="hint">所有面包括隐藏面<span v-if="session?.hiddenFaceCount">（{{session.hiddenFaceCount}} 个）</span>，不会更改当前选择和隐藏状态。</p>
          <p class="hint">当前只打包单个物体。共享纹理空间不改变本次单物体结果。</p>
          <p v-if="newMapBlock" class="hint">{{newMapBlock}}</p>
          <p v-else-if="settings?.newUvMap" class="hint">新图层不激活，备份打包前坐标且不复制 UV 标记；打包结果仍写入原活动图层。</p>
          <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        </div>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="locked||!!status||sent" @click="confirm">打包并写入</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.uv-lightmap-pack-dialog {max-height:calc(100dvh - 44px);display:flex;flex-direction:column;overflow:hidden}
.uv-lightmap-pack-scroll {min-height:0;overflow:auto;overscroll-behavior:contain}
.uv-lightmap-pack-dialog .dialog-actions {flex-shrink:0;margin-top:8px}
.uv-lightmap-pack-scope {display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 10px;margin:8px 0}
.uv-lightmap-pack-scope dd {margin:0;min-width:0;overflow-wrap:anywhere}
.uv-lightmap-pack-fields {border:0;padding:0;margin:8px 0;display:grid;gap:6px;min-width:0}
.uv-lightmap-pack-fields label {display:flex;align-items:center;justify-content:space-between;gap:8px}
.uv-lightmap-pack-fields input[type=number],.uv-lightmap-pack-fields select {width:55%;min-width:0}
.uv-lightmap-pack-fields .uv-lightmap-pack-check {justify-content:flex-start}
</style>
