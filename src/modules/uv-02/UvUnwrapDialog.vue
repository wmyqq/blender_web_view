<script setup>
import {computed,ref} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {UV_UNWRAP_METHODS} from './uv-unwrap.mjs'

const props=defineProps({
  open:Boolean,
  session:{type:Object,default:null},
  method:{type:String,default:'ANGLE_BASED'},
  disabled:Boolean,
  stale:Boolean,
  reason:{type:String,default:null},
})
const emit=defineEmits(['update:open','update:method','confirm'])
const cancelButton=ref(null)
const validMethod=value=>UV_UNWRAP_METHODS.some(item=>item.value===value)
const faceCount=computed(()=>Array.isArray(props.session?.ids)?props.session.ids.length:0)
const loopCount=computed(()=>props.session?.loopCount)
const validSession=computed(()=>typeof props.session?.uvMap==='string'&&!!props.session.uvMap&&faceCount.value>0
  &&Number.isSafeInteger(loopCount.value)&&loopCount.value>=3*faceCount.value)
const canConfirm=computed(()=>props.open&&!props.disabled&&!props.stale&&!props.reason&&validSession.value&&validMethod(props.method))
const status=computed(()=>props.stale?'场景、活动图层或选区已变化，请重新打开此命令。':
  props.reason??(props.disabled||!validSession.value?'当前状态不能写入 UV。':null))
function methodChanged(event){
  const value=event.target.value
  if(props.open&&!props.disabled&&!props.stale&&!props.reason&&validMethod(value))emit('update:method',value)
}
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
      <DialogOverlay class="veil inset-veil" />
      <DialogContent class="help inset-help uv-unwrap-dialog" @open-auto-focus="focusCancel">
        <DialogTitle>展开所选面</DialogTitle>
        <DialogDescription>只修改原生活动 UV 图层中所选面的角点。已有固定点的位置和固定标记保留。</DialogDescription>
        <dl v-if="session" class="uv-unwrap-scope">
          <dt>原生活动 UV</dt>
          <dd><code>{{session.uvMap}}</code></dd>
          <dt>选面</dt>
          <dd>{{faceCount}} 个面 · {{loopCount??'—'}} 个 UV 角点</dd>
        </dl>
        <label class="uv-unwrap-method">
          展开方法
          <select aria-label="展开方法" :value="method" :disabled="disabled||stale||!!reason||!validSession" @change="methodChanged">
            <option v-for="item in UV_UNWRAP_METHODS" :key="item.value" :value="item.value">{{item.label}}</option>
          </select>
        </label>
        <p class="hint">Blender 会排布所选 UV 岛，不会打包整张 UV 图；展开结果可能与未选区域重叠。若有选中岛没有变化，本次全部不写入，可分开处理。</p>
        <p class="hint uv-unwrap-settings">
          <strong>本工具的固定设置：</strong>不校正纹理宽高比，不使用细分曲面；展开求解时填孔，不改变网格。缩放边距（Scaled）0.001。
        </p>
        <p v-if="status" role="status" class="inset-stage">{{status}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!canConfirm" @click="confirm">展开并写入</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.uv-unwrap-scope { display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 10px; margin:8px 0; }
.uv-unwrap-scope dd { margin:0; min-width:0; overflow-wrap:anywhere; }
.uv-unwrap-scope code { white-space:pre-wrap; }
.uv-unwrap-method { display:flex; align-items:center; flex-wrap:wrap; gap:6px; }
.uv-unwrap-method select { min-width:0; max-width:100%; }
.uv-unwrap-settings { margin-bottom:8px; }
</style>
