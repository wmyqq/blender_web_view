<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {checkerParams} from './checker-selection.mjs'
const props=defineProps({open:Boolean,session:{type:Object,default:null},draft:{type:Object,default:null}})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const valid=computed(()=>!!(props.open&&props.session&&checkerParams(props.draft)))
const fields=[
 {key:'skip',label:'取消数 Deselected',min:1,max:64},
 {key:'nth',label:'保留数 Selected',min:1,max:64},
 {key:'offset',label:'偏移 Offset',min:-128,max:128},
]
function change(key,value){if(props.open&&props.draft)emit('update:draft',{...props.draft,[key]:value})}
function confirm(){if(valid.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal><DialogOverlay class="veil"/>
      <DialogContent class="help inset-help checker-dialog" @close-auto-focus="emit('return-focus',$event)">
        <DialogTitle>间隔取消选择 Checker Deselect</DialogTitle>
        <DialogDescription>从活动元素开始，用 Blender 原生规则交替取消与保留选区。仅支持一条开放链，不改变几何或写入 .blend。</DialogDescription>
        <form @submit.prevent="confirm">
          <template v-if="session&&draft">
            <p>选中 {{session.ids.length}} 项 · 活动元素 #{{session.active}}</p>
            <label v-for="field in fields" :key="field.key">
              {{field.label}} <input :aria-label="field.label" :min="field.min" :max="field.max" step="1" type="number"
                 :value="draft[field.key]" @input="change(field.key,$event.target.value)" required>
            </label>
            <p class="hint">取消数与保留数 1–64，偏移 −128 到 128，均为整数。</p>
          </template>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button type="submit" class="apply" :disabled="!valid">更新选区</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
<style scoped>
.checker-dialog label{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0}
.checker-dialog input{width:112px;min-width:0}
</style>
