<script setup>
import {computed,nextTick,shallowRef} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {validateOriginToVolumePlan,originToVolumeKind,originToVolumeTarget} from './origin-to-volume-contract.mjs'
const props=defineProps({open:Boolean,sequence:Number,objectName:String,plan:Object,stage:String,committing:Boolean})
const emit=defineEmits(['cancel','confirm'])
const cancelButton=shallowRef(null)
const valid=computed(()=>props.open&&!props.committing&&props.plan?.kind===originToVolumeKind&&Number.isSafeInteger(props.sequence)&&props.sequence>0&&!!validateOriginToVolumePlan(props.plan,{target:originToVolumeTarget,object:props.objectName}))
function focusCancel(e){e.preventDefault();void nextTick(()=>cancelButton.value?.focus?.({preventScroll:true}))}
function apply(){if(valid.value)emit('confirm',{sequence:props.sequence,plan:props.plan,confirm:true})}
</script>
<template>
 <DialogRoot :open="open" @update:open="v=>{if(!v)emit('cancel')}">
  <DialogPortal><DialogOverlay class="veil"/>
   <DialogContent class="help origin-to-volume-dialog" :data-origin-to-volume-owner="sequence" @open-auto-focus="focusCancel" @close-auto-focus.prevent>
    <DialogTitle>原点到质心（体积） Origin to Center of Mass (Volume)</DialogTitle>
    <DialogDescription>原生 Blender 封闭体积质心。当前仅支持已核验的独立单位变换、闭合且一致法线的四面体或正方锥三角网格。不会使用表面积或顶点平均，也不会移动世界空间几何体；原生预检只读，明确确认后写入存档。</DialogDescription>
    <p><strong>对象：{{objectName}}</strong></p>
    <template v-if="valid||committing&&plan">
      <p class="hint">网格：{{plan.mesh}} · {{plan.count.join('／')}}（点／边／面） · {{plan.shellFamily==='TETRAHEDRON'?'四面体':'正方锥'}}</p>
      <p>原生体积质心（局部 XYZ）：<strong>{{plan.center.join('，')}}</strong></p>
      <p>当前原点（世界 XYZ）：{{plan.transformBefore.origin.join('，')}}</p>
      <p>目标原点（世界 XYZ）：<strong>{{plan.transformAfterExpected.origin.join('，')}}</strong></p>
      <p class="hint">全部 {{plan.count[0]}} 世界顶点的原始 f32 位保持一致。</p>
      <p class="hint">原始 f32：{{plan.transformBefore.originBits.join(' / ')}} → {{plan.transformAfterExpected.originBits.join(' / ')}}</p>
    </template>
    <p role="status" aria-live="polite">{{stage}}</p>
    <div class="dialog-actions"><DialogClose as-child><button ref="cancelButton" class="origin-to-volume-close" type="button">{{committing?'关闭（已提交，需核验）':'取消'}}</button></DialogClose>
      <button class="apply origin-to-volume-confirm" type="button" :disabled="!valid" @click="apply">移动对象原点并写入存档</button>
    </div>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>
