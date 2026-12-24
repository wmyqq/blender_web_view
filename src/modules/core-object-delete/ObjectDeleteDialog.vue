<script setup>
import {computed,shallowRef,nextTick} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {validObjectDeletePreflight,objectDeletePreservePolicy} from './object-delete-ui.mjs'
const props=defineProps({open:Boolean,session:Object,preflight:Object,sequence:Number,stage:String})
const emit=defineEmits(['update:open','confirm','return-focus'])
const preserve=computed(()=>!!props.session?.material)
const valid=computed(()=>props.open&&validObjectDeletePreflight(props.preflight,props.session,props.sequence))
const cancelButton=shallowRef(null)
function focusCancel(e){
  if(!preserve.value)return
  e.preventDefault()
  nextTick(()=>cancelButton.value?.focus({preventScroll:true}))
}
function apply(){if(valid.value&&!preserve.value)emit('confirm',{scope:props.session,proof:props.preflight,sequence:props.sequence})}
function applyPreserve(){
  if(valid.value&&preserve.value)emit('confirm',{scope:props.session,proof:props.preflight,sequence:props.sequence,choice:objectDeletePreservePolicy})
}
</script>
<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil"/>
      <DialogContent class="help object-delete-dialog" @open-auto-focus="focusCancel" @close-auto-focus="emit('return-focus',$event)">
        <DialogTitle>{{preserve?'删除对象并保留材质（Fake User）':'删除对象 Delete Object'}}</DialogTitle>
        <DialogDescription v-if="preserve">仅支持原生预检通过的本地独占简单材质。明确选择保留后，Blender 会给该材质设置 Fake User，使无网格使用时仍可随 .blend 保存，并删除整个对象及其专用网格。不会清理其他原生数据；撤销可恢复对象和原来的材质状态。</DialogDescription>
        <DialogDescription v-else>仅支持单个可见、独立、无材质槽且无其他引用的本地网格对象。此操作删除整个对象和专用网格，不是删除选中的顶点、边或面；成功后生成新的原生存档，撤销可恢复。</DialogDescription>
        <form @submit.prevent="apply">
          <p v-if="session"><strong>对象：{{session.object}}</strong></p>
          <p v-if="valid" class="hint">原生网格：{{preflight.data}} · 集合：{{preflight.collection}} · {{preflight.count.join('／')}}（点／边／面）</p>
          <p v-if="preserve&&valid"><strong>原生独占材质：{{preflight.material.name}}</strong>（1 个实际用户，未设 Fake User）</p>
          <p role="status" aria-live="polite">{{stage}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
            <button v-if="preserve" class="apply object-delete-confirm object-delete-preserve-confirm" type="button" :disabled="!valid" @click="applyPreserve">删除对象并保留材质（Fake User）</button>
            <button v-else class="apply object-delete-confirm" type="submit" :disabled="!valid">删除对象并写入存档</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
<style scoped>
.object-delete-confirm:not(:disabled){background:#8b342d;color:#fff;border-color:#b85b52}
.object-delete-confirm:not(:disabled):focus-visible{outline:2px solid #efac8b;outline-offset:2px}
</style>
