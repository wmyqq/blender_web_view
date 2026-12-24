<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {validObjectDeletePreflight} from './object-delete-ui.mjs'
const props=defineProps({open:Boolean,session:Object,preflight:Object,sequence:Number,stage:String})
const emit=defineEmits(['update:open','confirm','return-focus'])
const valid=computed(()=>props.open&&validObjectDeletePreflight(props.preflight,props.session,props.sequence))
function apply(){if(valid.value)emit('confirm',{scope:props.session,proof:props.preflight,sequence:props.sequence})}
</script>
<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil"/>
      <DialogContent class="help object-delete-dialog" @close-auto-focus="emit('return-focus',$event)">
        <DialogTitle>删除对象 Delete Object</DialogTitle>
        <DialogDescription>仅支持单个可见、独立、无材质槽且无其他引用的本地网格对象。此操作删除整个对象和专用网格，不是删除选中的顶点、边或面；成功后生成新的原生存档，撤销可恢复。</DialogDescription>
        <form @submit.prevent="apply">
          <p v-if="session"><strong>对象：{{session.object}}</strong></p>
          <p v-if="preflight" class="hint">原生网格：{{preflight.data}} · 集合：{{preflight.collection}} · {{preflight.count.join('／')}}（点／边／面）</p>
          <p role="status" aria-live="polite">{{stage}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply object-delete-confirm" type="submit" :disabled="!valid">删除对象并写入存档</button>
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
