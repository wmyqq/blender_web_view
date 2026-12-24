<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {sphereDraftValid} from './to-sphere.mjs'
const props=defineProps({open:Boolean,session:Object,draft:Object})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const valid=computed(()=>!!(props.open&&props.session&&sphereDraftValid(props.session,props.draft)))
function update(value){if(props.open&&props.draft)emit('update:draft',{factor:value})}
function apply(){if(valid.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
  <DialogPortal><DialogOverlay class="veil"/>
   <DialogContent class="help inset-help" @close-auto-focus="emit('return-focus',$event)">
    <DialogTitle>球形化 To Sphere</DialogTitle>
    <DialogDescription>Blender 原生球形化：全部 3–64 个顶点，一张凸平面或完整闭合凸壳。保持原布线、UV 和标记。不支持隐藏元素或修改器；不预览，结果须保持凸形。</DialogDescription>
    <form @submit.prevent="apply">
      <template v-if="session&&draft">
       <p>{{session.object}} · {{session.ids.length}} 顶点 · {{session.pivot==='CURSOR'?'3D 游标':'中点'}}</p>
       <label>系数 Factor <input aria-label="球形化系数" type="number" min="0" max="1" step="any" :value="draft.factor" @input="update($event.target.value)"></label>
       <p class="hint">0 无变化，不写存档；1 等半径。枢轴须在凸形内部。</p>
       <p v-if="!valid" role="status">系数无有效变化或会破坏支持的凸形，不能提交。</p>
      </template>
      <div class="dialog-actions"><DialogClose as-child><button type="button">取消</button></DialogClose>
      <button class="apply" type="submit" :disabled="!valid">球形化并写入</button></div>
    </form>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>
