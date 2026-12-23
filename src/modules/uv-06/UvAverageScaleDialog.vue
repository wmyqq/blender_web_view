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
const validSession=computed(()=>typeof props.session?.object==='string'&&!!props.session.object&&
  typeof props.session.uvMap==='string'&&!!props.session.uvMap&&Number.isSafeInteger(props.session.faceCount)&&
  props.session.faceCount>0&&Number.isSafeInteger(props.session.loopCount)&&props.session.loopCount>=3*props.session.faceCount)
const canConfirm=computed(()=>props.open&&!props.disabled&&!props.stale&&!props.reason&&validSession.value)
const status=computed(()=>props.stale?'场景、存档或查看的 UV 图层已变化，请重新打开此命令。':props.reason??
  (props.disabled||!validSession.value?'当前状态不能统一活动 UV 岛比例。':null))
function openFocus(event){
  if(!cancelButton.value)return
  event.preventDefault()
  cancelButton.value.focus({preventScroll:true})
}
function confirm(){if(canConfirm.value)emit('confirm')}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil" />
      <DialogContent class="help inset-help uv-average-dialog" @open-auto-focus="openFocus">
        <DialogTitle>统一活动 UV 岛比例</DialogTitle>
        <DialogDescription>处理原生活动图层中的所有 UV 岛，不限于当前选面。按原始网格在物体本地的 3D 表面积均匀缩放，让单位表面积对应的 UV 面积更一致，而非让所有岛等大。场景中的物体缩放不参与计算。</DialogDescription>
        <dl v-if="session" class="uv-average-scope">
          <dt>网格</dt><dd><code>{{session.object}}</code></dd>
          <dt>原生活动 UV</dt><dd><code>{{session.uvMap}}</code></dd>
          <dt>整层范围</dt><dd>{{session.faceCount}} 个面 · {{session.loopCount}} 个 UV 角点</dd>
        </dl>
        <p class="hint"><strong>本工具的固定设置：</strong>只做均匀缩放，不沿单轴缩放或校正剪切。不重新展开、打包或新建 UV 图层，不改变网格、其他图层、渲染层或克隆源。</p>
        <p class="hint">不会执行打包。均匀缩放可能改变 UV 位置，使岛超出 0–1 区域或相互重叠。如需重新排布，请另行打包。</p>
        <p class="hint">活动图层中有 UV 固定点、隐藏网格元素或退化岛时，本工具会拒绝写入。</p>
        <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!canConfirm" @click="confirm">统一比例并写入</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.uv-average-scope { display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 8px; margin:8px 0; }
.uv-average-scope dd { min-width:0; margin:0; }
.uv-average-scope code { white-space:pre-wrap; overflow-wrap:anywhere; }
</style>
