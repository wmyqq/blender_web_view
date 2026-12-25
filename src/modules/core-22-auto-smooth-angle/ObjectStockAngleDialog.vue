<script setup>
import {computed,nextTick,shallowRef} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {autoSmoothAngleWitness} from '../core-21-auto-smooth/auto-smooth-contract.mjs'
const props=defineProps({open:Boolean,ownerId:Number,objectName:String,current:Object,angle:Number,plan:Object,sequence:Number,phase:String,stage:String})
const emit=defineEmits(['change-angle','preflight','cancel','confirm'])
const cancelButton=shallowRef(null)
const target=computed(()=>autoSmoothAngleWitness(props.angle))
const validAngle=computed(()=>!!target.value&&!!props.current&&target.value.angleBits!==props.current.angleBits)
const canPreflight=computed(()=>props.open&&props.phase==='params'&&validAngle.value&&Number.isSafeInteger(props.ownerId))
const canConfirm=computed(()=>props.open&&props.phase==='ready'&&validAngle.value&&props.plan?.kind==='OBJECT_AUTO_SMOOTH_ANGLE'&&
 props.plan.object===props.objectName&&Object.is(props.plan.angleDegrees,props.angle)&&props.plan.angleBits===target.value.angleBits&&
 props.plan.stockBefore.angleBits===props.current.angleBits&&Number.isSafeInteger(props.ownerId)&&Number.isSafeInteger(props.sequence))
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
      <DialogContent class="help stock-angle-dialog" :data-stock-angle-owner="ownerId" @open-auto-focus="focusCancel"
        @close-auto-focus.prevent @interact-outside.prevent>
        <DialogTitle>Smooth by Angle · 修改角度 Angle</DialogTitle>
        <DialogDescription>仅修改已验证的原生修改器 Angle 数值。保留原始网格、原标记锐边、Ignore Sharpness、节点与其他设置。核验不写入；应用后使用实际 Blender 求值并生成可撤销存档。</DialogDescription>
        <p><strong>对象：{{objectName}}</strong></p>
        <p v-if="current" class="hint">当前原生角度：{{Number(Math.min(180,current.angleRadians*(180/Math.PI)).toFixed(6))}}° · <code>{{current.angleBits}}</code> · 实际锐边 {{current.evaluated.sharpEdgeCount}}</p>
        <label class="stock-angle-field">新角度（°）
          <input type="number" min="0" max="180" step="any" :value="angle??''" :disabled="phase==='commit'"
            @input="input" @keydown.enter.prevent.stop>
        </label>
        <p v-if="!target" class="hint" role="status">请输入有限数值 0–180°（不接受负零）。</p>
        <p v-else-if="!validAngle" class="hint" role="status">与当前原生 float32 相同，不会产生写入。</p>
        <p class="hint">Ignore Sharpness：false（只读）。固定最后、视口/渲染和完整节点组不变。</p>
        <template v-if="plan&&phase==='ready'">
          <p>原生核验：<strong>{{plan.stockBefore.mesh}}</strong> · {{plan.stockBefore.count.join('／')}}（点／边／面）</p>
          <p>原生 float32：<code>{{plan.stockBefore.angleBits}}</code> → <code>{{plan.angleBits}}</code> · {{plan.angleDegrees}}°</p>
          <p class="hint">仍使用当前真实求值，未生成新存档。应用后显示新的实际结果。</p>
        </template>
        <p role="status" aria-live="polite">{{stage}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">{{phase==='commit'?'关闭（已提交，需核验）':'取消'}}</button></DialogClose>
          <button class="stock-angle-preflight" type="button" :disabled="!canPreflight" @click="preflight">原生核验</button>
          <button class="apply stock-angle-confirm" type="button" :disabled="!canConfirm" @click="apply">应用角度并写入存档</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
<style scoped>
.stock-angle-field{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.stock-angle-field input{min-width:0;width:7em}
</style>
