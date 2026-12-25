<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {degenerateDissolveReason} from './degenerate-dissolve-ui.mjs'
const props=defineProps({open:Boolean,session:{type:Object,default:null},draft:{type:Object,default:null}})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const reason=computed(()=>degenerateDissolveReason(props.session,props.draft))
function confirm(){if(props.open&&!reason.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
  <DialogPortal><DialogOverlay class="veil inset-veil"/>
   <DialogContent class="help inset-help degenerate-dissolve-dialog" @close-auto-focus="emit('return-focus',$event)">
    <DialogTitle>退化溶解 Degenerate Dissolve</DialogTitle>
    <DialogDescription>Blender 原生处理所选边或端点范围内的短边、退化面。相邻面可能随原生拓扑变化，受影响的属性与 UV 使用原生合并规则；确认才写入。</DialogDescription>
    <form @submit.prevent="confirm">
     <template v-if="session&&draft">
      <p>所选 {{session.ids.length}} 项 · 涉及原始边 {{session.edges.length}} 条</p>
      <label>局部阈值 <input aria-label="退化溶解阈值" type="text" inputmode="decimal" :value="draft.threshold"
       @input="emit('update:draft',{threshold:$event.target.value})"></label>
      <p class="hint">Blender 原生阈值范围 {{session.min}} – {{session.max}}。不等于普通溶解边或距离合并。</p>
      <p v-if="reason" class="inset-stage" role="status">{{reason}}</p>
     </template>
     <div class="dialog-actions">
      <DialogClose as-child><button type="button">取消</button></DialogClose>
      <button type="submit" class="apply" :disabled="!open||!!reason">溶解并写入</button>
     </div>
    </form>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>
<style scoped>
.degenerate-dissolve-dialog label{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0}
.degenerate-dissolve-dialog input{width:135px;min-width:0}
.degenerate-dissolve-dialog .hint{overflow-wrap:anywhere}
</style>
