<script setup>
import {computed,ref} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'

const props=defineProps({
  open:Boolean,
  session:{type:Object,default:null},
  disabled:Boolean,
  stale:Boolean,
  reason:{type:String,default:null},
})
const emit=defineEmits(['update:open','confirm'])
const cancelButton=ref(null)
const scope=computed(()=>props.session?.scope)
const faceCount=computed(()=>Array.isArray(scope.value?.ids)?scope.value.ids.length:0)
const loopCount=computed(()=>scope.value?.loopCount)
const validSession=computed(()=>typeof props.session?.pin==='boolean'&&typeof scope.value?.uvMap==='string'&&
  !!scope.value.uvMap&&faceCount.value>0&&Number.isSafeInteger(loopCount.value)&&loopCount.value>=3*faceCount.value)
const title=computed(()=>props.session?.pin===false?'取消固定所选面 UV':'固定所选面 UV')
const canConfirm=computed(()=>props.open&&!props.disabled&&!props.stale&&!props.reason&&validSession.value)
const status=computed(()=>props.stale?'对象、活动图层、查看状态或选区已变化。请重新打开命令。':
  props.reason??(props.disabled||!validSession.value?'当前状态不能写入 UV 固定点。':null))
function focusCancel(event){
  if(!cancelButton.value)return
  event.preventDefault()
  cancelButton.value.focus({preventScroll:true})
}
function confirm(){if(canConfirm.value)emit('confirm')}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help uv-pin-dialog" @open-auto-focus="focusCancel">
        <DialogTitle>{{title}}</DialogTitle>
        <DialogDescription>
          {{session?.pin===false?'清除':'设置'}}下列 3D 选面全部 UV 角点的固定标记。此命令不移动 UV 坐标、不切开 UV 岛，也不改其它图层。
        </DialogDescription>
        <dl v-if="scope" class="uv-pin-scope">
          <dt>原生活动 UV</dt><dd><code>{{scope.uvMap}}</code></dd>
          <dt>操作范围</dt><dd>{{faceCount}} 个 3D 面 · {{loopCount??'—'}} 个 UV 角点</dd>
        </dl>
        <p class="hint">固定标记按面角存储。未选面的角点保持原样，即使它与选面的角点在 UV 图上位于同一位置。若固定状态没有变化，不会写入。</p>
        <p class="hint">当前版本活动 UV 含固定点时，整图打包和统一岛比例不可用；这些操作不会自动解除固定。</p>
        <p v-if="status" role="status" class="inset-stage">{{status}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!canConfirm" @click="confirm">{{session?.pin===false?'取消固定并写入':'固定并写入'}}</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.uv-pin-scope { display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 10px; margin:8px 0; }
.uv-pin-scope dd { margin:0; min-width:0; overflow-wrap:anywhere; }
.uv-pin-scope code { white-space:pre-wrap; white-space:break-spaces; }
</style>
