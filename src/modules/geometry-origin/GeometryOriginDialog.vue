<script setup>
import {computed,nextTick,shallowRef} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
const props=defineProps({open:Boolean,sequence:Number,objectName:String,plan:Object,stage:String,committing:Boolean})
const emit=defineEmits(['cancel','confirm'])
const cancelButton=shallowRef(null)
const valid=computed(()=>props.open&&!props.committing&&props.plan?.object===props.objectName&&props.plan?.kind==='GEOMETRY_ORIGIN_MOVE'&&Number.isSafeInteger(props.sequence))
function focusCancel(e){e.preventDefault();void nextTick(()=>cancelButton.value?.focus?.({preventScroll:true}))}
function apply(){if(valid.value)emit('confirm',{sequence:props.sequence,plan:props.plan})}
</script>
<template>
  <DialogRoot :open="open" @update:open="v=>{if(!v)emit('cancel')}">
    <DialogPortal>
      <DialogOverlay class="veil"/>
      <DialogContent class="help geometry-origin-dialog" :data-geometry-owner="sequence"
        @open-auto-focus="focusCancel" @close-auto-focus.prevent>
        <DialogTitle>几何体到原点 Geometry to Origin</DialogTitle>
        <DialogDescription>将原始网格的局部几何体移到对象现有原点。对象位置、旋转、缩放和 3D 游标保持不变；场景中的几何体会实际移动。不是移动对象原点。成功后生成新存档，可撤销。</DialogDescription>
        <p><strong>对象：{{objectName}}</strong></p>
        <template v-if="plan">
          <p class="hint">网格：{{plan.mesh}} · {{plan.count.join('／')}}（点／边／面）</p>
          <p>原生中心：{{plan.centerMode==='BOUNDS'?'边界框中心 Bounds':'中值点 Median'}} · <strong>{{plan.center.join('，')}}</strong></p>
          <p>固定对象原点（世界）：{{plan.transform.origin.join('，')}}</p>
        </template>
        <p role="status" aria-live="polite">{{stage}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">{{committing?'关闭（已提交，需核验）':'取消'}}</button></DialogClose>
          <button class="apply geometry-origin-confirm" type="button" :disabled="!valid" @click="apply">移动几何体并写入存档</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
