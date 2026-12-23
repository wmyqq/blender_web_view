<script setup>
import {computed,ref,useId,watch} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {parseUvPackMargin,uvPackMargin} from './uv-pack.mjs'

// Fail closed when the parent has not provided the native-validated contract.
const props=defineProps({
  open:Boolean,
  session:{type:Object,default:null},
  marginText:{type:String,default:''},
  options:{type:Object,default:null},
  disabled:Boolean,
  stale:Boolean,
  reason:{type:String,default:null},
})
const emit=defineEmits(['update:open','update:marginText','confirm'])
const descriptionId=useId(),errorId=useId()
const cancelButton=ref(null),composing=ref(false)
const validContract=computed(()=>props.options?.marginMethod==='FRACTION'&&props.options.destination==='UNIT_TILE'&&
  props.options.shapeMethod==='AABB'&&props.options.rotateMethod==='CARDINAL'&&props.options.scale===true&&props.options.mergeOverlap===false&&
  props.options.pinPolicy==='REJECT_PINNED'&&uvPackMargin(props.options.defaultMargin,props.options)!==null)
const validSession=computed(()=>typeof props.session?.uvMap==='string'&&!!props.session.uvMap&&
  Number.isSafeInteger(props.session.faceCount)&&props.session.faceCount>0&&Number.isSafeInteger(props.session.loopCount)&&
  props.session.loopCount>=3*props.session.faceCount)
const fieldsDisabled=computed(()=>props.disabled||props.stale||!!props.reason||!validSession.value||!validContract.value)
const marginDraft=computed({get:()=>props.marginText,set:value=>{
  if(props.open&&!fieldsDisabled.value)emit('update:marginText',value)
}})
const amount=computed(()=>parseUvPackMargin(props.marginText,props.options))
const marginError=computed(()=>!fieldsDisabled.value&&!composing.value?amount.value.error:null)
const canConfirm=computed(()=>props.open&&!fieldsDisabled.value&&!composing.value&&amount.value.margin!==null)
const status=computed(()=>props.stale?'场景、存档或查看的图层已变化，请重新打开此命令。':props.reason??
  (!validContract.value?'尚未确认原生打包选项，本工具不会写入。':
    (props.disabled||!validSession.value?'当前状态不能打包活动 UV。':null)))
watch(()=>props.open,open=>{if(!open)composing.value=false})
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
      <DialogContent class="help inset-help uv-pack-dialog" @open-auto-focus="openFocus">
        <DialogTitle>打包整个活动 UV 图层</DialogTitle>
        <DialogDescription>处理原生活动图层中的所有 UV 岛，不限于当前选面。不会自动展开或新建图层，也不改变其它 UV 图层、渲染层或克隆源。</DialogDescription>
        <dl v-if="session" class="uv-pack-scope">
          <dt>网格</dt><dd><code>{{session.object}}</code></dd>
          <dt>原生活动 UV</dt><dd><code>{{session.uvMap}}</code></dd>
          <dt>整层范围</dt><dd>{{session.faceCount}} 个面 · {{session.loopCount}} 个 UV 角点</dd>
        </dl>
        <label class="uv-pack-margin">
          UV 岛边距（Fraction）
          <input v-model="marginDraft" type="text" inputmode="decimal" autocomplete="off" spellcheck="false"
            aria-label="UV 岛边距" :disabled="fieldsDisabled" :aria-invalid="marginError?'true':undefined"
            :aria-describedby="marginError?descriptionId+' '+errorId:descriptionId"
            @compositionstart="composing=true" @compositionend="composing=false">
        </label>
        <p :id="descriptionId" class="hint">
          <template v-if="validContract">边距按最终 UV 单元的比例计算，范围 {{options.min}}–{{options.max}}。</template>
        </p>
        <p v-if="marginError" :id="errorId" class="inset-stage" role="status">{{marginError}}</p>
        <template v-if="validContract">
          <p class="hint"><strong>本工具的固定设置：</strong>用包围盒（AABB）打包到 0–1 区域，允许以 90° 的倍数旋转并缩放填充，不合并重叠岛。相比按 UV 岛的实际形状打包，空间利用率可能较低。</p>
          <p class="hint">如果岛太多或边距太大而无法放进 0–1 区域，就不会写入。可尝试减小边距。</p>
          <p class="hint">如果活动图层含 UV 固定点，本工具会拒绝写入，不会自行移动或解除固定。</p>
        </template>
        <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!canConfirm" @click="confirm">打包并写入</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.uv-pack-scope { display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 8px; margin:8px 0; }
.uv-pack-scope dd { min-width:0; margin:0; }
.uv-pack-scope code { white-space:pre-wrap; overflow-wrap:anywhere; }
.uv-pack-margin { display:flex; align-items:center; flex-wrap:wrap; gap:6px; }
.uv-pack-margin input { min-width:0; max-width:100%; flex:1 1 5em; }
</style>
