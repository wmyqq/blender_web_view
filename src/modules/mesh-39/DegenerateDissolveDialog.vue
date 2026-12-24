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
    <DialogDescription>仅支持独立凸平面四边面上的一个短边或两个端点。Blender 原生短边合并，生成三角面且净减一个点和一条边；UV 中点插值，可能的其他属性损失会拒绝。无预览。</DialogDescription>
    <form @submit.prevent="confirm">
     <template v-if="session&&draft">
      <p>原始边 #{{session.edge}} · 原始面 #{{session.face}}</p>
      <label>局部阈值 <input aria-label="退化溶解阈值" type="text" inputmode="decimal" :value="draft.threshold"
       @input="emit('update:draft',{threshold:$event.target.value})"></label>
      <p class="hint">阈值大于 {{session.minExclusive}}，不超过 {{session.maxInclusive}}。下限包含数值精度保护；不等于普通溶解边或距离合并。</p>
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
