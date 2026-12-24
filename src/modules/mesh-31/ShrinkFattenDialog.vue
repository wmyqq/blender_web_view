<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {shrinkFattenReason} from './shrink-fatten-ui.mjs'
const props=defineProps({open:Boolean,session:{type:Object,default:null},draft:{type:Object,default:null}})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const reason=computed(()=>shrinkFattenReason(props.session,props.draft))
function confirm(){if(props.open&&!reason.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
  <DialogPortal><DialogOverlay class="veil inset-veil"/>
   <DialogContent class="help inset-help shrink-fatten-dialog" @close-auto-focus="emit('return-focus',$event)">
    <DialogTitle>法向缩放 Shrink/Fatten · Alt+S</DialogTitle>
    <DialogDescription>全选一个凸闭壳后沿原生顶点法线推动全部顶点。正值膨胀、负值收缩；使用对象局部距离，不是整体比例。不改变拓扑，不预览，不启用均匀偏移。</DialogDescription>
    <form @submit.prevent="confirm">
     <template v-if="session&&draft">
      <p>对象：{{session.object}} · V/E/F {{session.count.join('／')}}</p>
      <label>距离 Distance <input aria-label="法向缩放距离" type="text" inputmode="decimal" :value="draft.distance"
       @input="emit('update:draft',{distance:$event.target.value})"></label>
      <p class="hint">绝对值大于 {{session.minExclusive}}，不超过 {{session.maxInclusive}}（最短边的四分之一，最高 1000）。实际结果必须仍为凸闭壳。</p>
      <p v-if="reason" class="inset-stage" role="status">{{reason}}</p>
     </template>
     <div class="dialog-actions">
      <DialogClose as-child><button type="button">取消</button></DialogClose>
      <button type="submit" class="apply" :disabled="!open||!!reason">缩放并写入</button>
     </div>
    </form>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>
<style scoped>
.shrink-fatten-dialog label{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0}
.shrink-fatten-dialog input{width:135px;min-width:0}
.shrink-fatten-dialog .hint{overflow-wrap:anywhere}
</style>
