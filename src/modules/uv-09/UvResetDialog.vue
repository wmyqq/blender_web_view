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
const faceCount=computed(()=>Array.isArray(props.session?.ids)?props.session.ids.length:0)
const loopCount=computed(()=>props.session?.loopCount)
const validSession=computed(()=>typeof props.session?.uvMap==='string'&&!!props.session.uvMap&&
  faceCount.value>0&&Number.isSafeInteger(loopCount.value)&&loopCount.value>=3*faceCount.value)
const canConfirm=computed(()=>props.open&&!props.disabled&&!props.stale&&!props.reason&&validSession.value)
const status=computed(()=>props.stale?'对象、活动图层、查看状态或选区已变化。请重新打开命令。':
  props.reason??(props.disabled||!validSession.value?'当前状态不能重置 UV。':null))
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
      <DialogContent class="help inset-help uv-reset-dialog" @open-auto-focus="focusCancel">
        <DialogTitle>重置所选面 UV</DialogTitle>
        <DialogDescription>用 Blender 每个面的默认 UV 布局覆盖所选 3D 面的角点坐标。所选面的原布局会丢失，彼此之间或与未选面都可能重叠。</DialogDescription>
        <dl v-if="session" class="uv-reset-scope">
          <dt>原生活动 UV</dt><dd><code>{{session.uvMap}}</code></dd>
          <dt>操作范围</dt><dd>{{faceCount}} 个 3D 面 · {{loopCount??'—'}} 个 UV 角点</dd>
        </dl>
        <p class="hint">不展开、不打包、不新建图层。未选面和其它图层不变，也不改变固定标记。</p>
        <p class="hint uv-reset-warning">本工具不移动固定角点；选区内有固定点时不会重置。</p>
        <p v-if="status" role="status" class="inset-stage">{{status}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!canConfirm" @click="confirm">重置并覆盖 UV</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.uv-reset-scope { display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 10px; margin:8px 0; }
.uv-reset-scope dd { margin:0; min-width:0; overflow-wrap:anywhere; }
.uv-reset-scope code { white-space:pre-wrap; white-space:break-spaces; }
.uv-reset-warning { color:#ffc994; }
</style>
