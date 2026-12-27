<script setup>
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription} from 'reka-ui'

const props=defineProps({controller:{type:Object,required:true}})
const emit=defineEmits(['restore-focus'])
function restore(event){event.preventDefault();emit('restore-focus')}
</script>

<template>
  <DialogRoot :open="controller.isOpen" @update:open="v=>{if(!v)controller.cancel()}">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="restore" @escape-key-down="controller.cancel">
        <DialogTitle>顶点折痕</DialogTitle>
        <DialogDescription>将 {{controller.count}} 个选中顶点设为同一折痕值。0 清除，1 最强；不改变边折痕或拓扑。</DialogDescription>
        <form @submit.prevent="controller.apply()">
          <label>折痕（0–1）
            <input aria-label="顶点折痕强度" type="number" min="0" max="1" step="any" required
              :value="controller.value ?? ''" placeholder="输入折痕值" @input="controller.setValue($event.target.valueAsNumber)"/>
          </label>
          <div class="dialog-actions">
            <button type="button" @click="controller.cancel()">取消</button>
            <button class="apply" type="submit" :disabled="!controller.valid">应用顶点折痕</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
