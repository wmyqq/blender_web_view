<script setup>
import {computed,nextTick,shallowRef} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {validateOriginToGeometryPlan,originToGeometryKind,originToGeometryTarget} from './origin-to-geometry-contract.mjs'
const props=defineProps({open:Boolean,sequence:Number,objectName:String,plan:Object,stage:String,committing:Boolean})
const emit=defineEmits(['cancel','confirm'])
const cancelButton=shallowRef(null)
const valid=computed(()=>props.open&&!props.committing&&props.plan?.kind===originToGeometryKind&&Number.isSafeInteger(props.sequence)&&props.sequence>0&&
 !!validateOriginToGeometryPlan(props.plan,{target:originToGeometryTarget,object:props.objectName}))
function focusCancel(e){e.preventDefault();void nextTick(()=>cancelButton.value?.focus?.({preventScroll:true}))}
function apply(){if(valid.value)emit('confirm',{sequence:props.sequence,plan:props.plan,confirm:true})}
</script>
<template>
 <DialogRoot :open="open" @update:open="v=>{if(!v)emit('cancel')}">
  <DialogPortal>
   <DialogOverlay class="veil"/>
   <DialogContent class="help origin-to-geometry-dialog" :data-origin-to-geometry-owner="sequence"
      @open-auto-focus="focusCancel" @close-auto-focus.prevent>
    <DialogTitle>原点到几何体 Origin to Geometry</DialogTitle>
    <DialogDescription>原生 Blender 将对象原点移至原始网格中心并补偿局部顶点。当前受限操作的世界几何位置严格保持不变；旋转、缩放、游标与保护数据保持不变。预检只读，明确确认后写入新存档，可撤销。</DialogDescription>
    <p><strong>对象：{{objectName}}</strong></p>
    <template v-if="valid||committing&&plan">
     <p class="hint">网格：{{plan.mesh}} · {{plan.count.join('／')}}（点／边／面）</p>
     <p>原生中心：{{plan.centerMode==='BOUNDS'?'边界框中心 Bounds':'中值点 Median'}}</p>
     <p>当前原点（世界 XYZ）：{{plan.transformBefore.origin.join('，')}}</p>
     <p>目标原点（世界 XYZ）：<strong>{{plan.transformAfterExpected.origin.join('，')}}</strong></p>
     <p class="hint">原始 f32：{{plan.transformBefore.originBits.join(' / ')}} → {{plan.transformAfterExpected.originBits.join(' / ')}}</p>
    </template>
    <p role="status" aria-live="polite">{{stage}}</p>
    <div class="dialog-actions">
     <DialogClose as-child><button ref="cancelButton" type="button">{{committing?'关闭（已提交，需核验）':'取消'}}</button></DialogClose>
     <button class="apply origin-to-geometry-confirm" type="button" :disabled="!valid" @click="apply">移动对象原点并写入存档</button>
    </div>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>
