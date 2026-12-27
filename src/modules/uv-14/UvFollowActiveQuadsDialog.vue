<script setup>
import {computed,ref,watch} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {FOLLOW_ACTIVE_QUADS_MODES,followActiveQuadsSettings} from './follow-active-quads.mjs'

const props=defineProps({
  open:Boolean,session:{type:Object,default:null},settings:{type:Object,default:null},
  disabled:Boolean,stale:Boolean,reason:{type:String,default:null},
})
const emit=defineEmits(['update:open','update:settings','confirm'])
const cancelButton=ref()
const sent=ref(false)
watch(()=>props.open,open=>{if(open)sent.value=false},{flush:'sync'})
const validSession=computed(()=>typeof props.session?.uvMap==='string'&&!!props.session.uvMap&&
  Number.isSafeInteger(props.session.activeFace)&&props.session.activeFace>=0&&
  Array.isArray(props.session.ids)&&props.session.ids.includes(props.session.activeFace)&&
  Number.isSafeInteger(props.session.quadCount)&&props.session.quadCount>0&&
  props.session.quadCount<=props.session.ids.length)
const locked=computed(()=>!props.open||props.disabled||props.stale||!!props.reason||!validSession.value)
const status=computed(()=>props.stale?'场景、活动面、活动 UV 图层或选区已变化，请重新打开此命令。':
  props.reason??(props.disabled||!validSession.value?'当前状态不能写入 UV。':
    !followActiveQuadsSettings(props.settings)?'请选择有效的边长模式。':null))
function update(event){
  if(!locked.value&&!sent.value)emit('update:settings',{edgeLengthMode:event.target.value})
}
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
      <DialogContent class="help inset-help uv-follow-active-quads-dialog" @open-auto-focus="focusCancel">
        <DialogTitle>沿活动四边面展开</DialogTitle>
        <div class="uv-follow-active-quads-scroll">
          <DialogDescription>以活动四边面的 UV 为范本，沿连续的已选四边面展开。</DialogDescription>
          <dl v-if="session" class="uv-follow-active-quads-scope">
            <dt>活动 UV 图层</dt><dd><code>{{session.uvMap}}</code></dd>
            <dt>活动四边面</dt><dd><code>#{{session.activeFace}}</code></dd>
            <dt>所选面</dt><dd>{{session.ids.length}} 个面，其中 {{session.quadCount}} 个四边面</dd>
          </dl>
          <fieldset :disabled="locked||sent" class="uv-follow-active-quads-fields">
            <label>边长模式
              <select aria-label="边长模式" :value="settings?.edgeLengthMode" @change="update">
                <option v-for="[value,label] in FOLLOW_ACTIVE_QUADS_MODES" :key="value" :value="value">{{label}}</option>
              </select>
            </label>
          </fieldset>
          <p class="hint">活动面的 UV 不变。接缝、非流形边和断开的区域不会传播；非四边面不参与展开。</p>
          <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        </div>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="locked||!!status||sent" @click="confirm">展开并写入</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.uv-follow-active-quads-dialog {max-height:calc(100dvh - 44px);display:flex;flex-direction:column;overflow:hidden}
.uv-follow-active-quads-scroll {min-height:0;overflow:auto;overscroll-behavior:contain}
.uv-follow-active-quads-dialog .dialog-actions {flex-shrink:0;margin-top:8px}
.uv-follow-active-quads-scope {display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 10px;margin:8px 0}
.uv-follow-active-quads-scope dd {margin:0;min-width:0;overflow-wrap:anywhere}
.uv-follow-active-quads-fields {border:0;padding:0;margin:8px 0;min-width:0}
.uv-follow-active-quads-fields label {display:flex;align-items:center;justify-content:space-between;gap:8px}
.uv-follow-active-quads-fields select {width:72%;min-width:0}
</style>
