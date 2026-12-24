<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {outsetParameters} from './outset-ui.mjs'
const props=defineProps({open:Boolean,session:Object,draft:Object})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const valid=computed(()=>!!outsetParameters(props.session,props.draft))
function change(patch){if(props.open&&props.draft)emit('update:draft',{...props.draft,...patch})}
function confirm(){if(props.open&&valid.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
  <DialogPortal><DialogOverlay class="veil inset-veil"/>
   <DialogContent class="help inset-help outset-dialog" @close-auto-focus="emit('return-focus',$event)">
    <DialogTitle>外插邻面 Outset</DialogTitle>
    <DialogDescription>Blender 原生 Outset 从未选邻面分出四条带；中心面和外边界不动，并非自由扩大中心面。首版仅支持完整直角矩形 3×3 共面四边网格的单个中心面。无预览，确认才写入。</DialogDescription>
    <form v-if="session&&draft" @submit.prevent="confirm">
      <p>对象：{{session.object}} · 中心面 #{{session.ids[0]}}</p>
      <label>厚度 Thickness <input aria-label="外插厚度" type="text" inputmode="decimal" :value="draft.thickness" @input="change({thickness:$event.target.value})"></label>
      <label><input type="checkbox" aria-label="外插均匀偏移" :checked="draft.even" @change="change({even:$event.target.checked})">均匀偏移 Even Offset</label>
      <label><input type="checkbox" aria-label="外插选中外侧条带" :checked="draft.selectOuter" @change="change({selectOuter:$event.target.checked})">选中外侧四条带 Select Outer</label>
      <p class="inset-stage" role="status">{{valid?'理论拓扑 20点 / 32边 / 13面；待原生几何、UV 和面积核验。':'厚度须为正值，超过精度下限，且不大于最短网格边的1/4。'}}</p>
      <div class="dialog-actions"><DialogClose as-child><button type="button">取消</button></DialogClose><button class="apply" type="submit" :disabled="!valid">外插并写入</button></div>
    </form>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>
<style scoped>label{display:flex;justify-content:space-between;gap:8px;margin:8px 0}input[type=text]{width:130px;min-width:0}</style>
