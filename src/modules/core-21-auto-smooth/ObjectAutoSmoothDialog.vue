<script setup>
import {computed,nextTick,shallowRef} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {autoSmoothAngleWitness} from './auto-smooth-contract.mjs'
const props=defineProps({open:Boolean,ownerId:Number,objectName:String,faceCount:Number,smoothBefore:Number,angle:Number,
 plan:Object,sequence:Number,phase:String,stage:String})
const emit=defineEmits(['change-angle','preflight','cancel','confirm'])
const cancelButton=shallowRef(null)
const validAngle=computed(()=>!!autoSmoothAngleWitness(props.angle))
const canPreflight=computed(()=>props.open&&props.phase==='params'&&validAngle.value&&Number.isSafeInteger(props.ownerId))
const canConfirm=computed(()=>props.open&&props.phase==='ready'&&validAngle.value&&props.plan?.kind==='OBJECT_AUTO_SMOOTH'&&
 props.plan.object===props.objectName&&props.plan.angleDegrees===props.angle&&Number.isSafeInteger(props.ownerId)&&Number.isSafeInteger(props.sequence))
function focusCancel(e){e.preventDefault();void nextTick(()=>cancelButton.value?.focus?.({preventScroll:true}))}
function input(e){
 if(!props.open||props.phase==='commit')return
 const v=e.target.valueAsNumber
 emit('change-angle',{ownerId:props.ownerId,value:Number.isFinite(v)?v:null})
}
function preflight(){if(canPreflight.value)emit('preflight',{ownerId:props.ownerId,angle:props.angle})}
function apply(){if(canConfirm.value)emit('confirm',{ownerId:props.ownerId,sequence:props.sequence,plan:props.plan,confirm:true})}
</script>
<template>
  <DialogRoot :open="open" @update:open="v=>{if(!v)emit('cancel')}">
    <DialogPortal>
      <DialogOverlay class="veil"/>
      <DialogContent class="help auto-smooth-dialog" :data-auto-smooth-owner="ownerId"
        @open-auto-focus="focusCancel" @close-auto-focus.prevent @interact-outside.prevent>
        <DialogTitle>自动平滑着色 Shade Auto Smooth</DialogTitle>
        <DialogDescription>原生首次添加 Smooth by Angle 修改器：先把原始网格面设为平滑，再按相邻面角度控制修改器结果的锐边，并保留原本标记的锐边。原始面着色会改变；点、边、面数量及受保护数据不变。成功后生成新存档，可撤销。</DialogDescription>
        <p><strong>对象：{{objectName}}</strong></p>
        <p class="hint">原始平滑面：{{smoothBefore}}／{{faceCount}}</p>
        <label class="auto-smooth-angle">角度 Angle（°）
          <input type="number" min="0" max="180" step="any" :value="angle??''" :disabled="phase==='commit'"
            @input="input" @keydown.enter.prevent.stop>
        </label>
        <p v-if="!validAngle" class="hint" role="alert">角度须为有限数值 0–180°（不接受负零）。</p>
        <p class="hint">Ignore Sharpness：首次添加采用原生默认 false，最终回执核验；不提供编辑。</p>
        <template v-if="plan&&phase==='ready'">
          <p>原生预检：<strong>{{plan.mesh}}</strong> · {{plan.count.join('／')}}（点／边／面）</p>
          <p>确认角度：{{plan.angleDegrees}}° · 原生 float32 <code>{{plan.angleBits}}</code></p>
          <p class="hint">预期原始平滑面：{{plan.smoothAfter}}／{{plan.faceCount}}；尚未生成修改器或存档。</p>
        </template>
        <p role="status" aria-live="polite">{{stage}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">{{phase==='commit'?'关闭（已提交，需核验）':'取消'}}</button></DialogClose>
          <button class="auto-smooth-preflight" type="button" :disabled="!canPreflight" @click="preflight">原生预检</button>
          <button class="apply auto-smooth-confirm" type="button" :disabled="!canConfirm" @click="apply">确认添加并写入存档</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
<style scoped>
.auto-smooth-angle{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.auto-smooth-angle input{min-width:0;width:7em}
</style>
