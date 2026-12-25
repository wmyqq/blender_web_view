<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {solidifyFacesThickness} from './solidify-faces.mjs'
const props=defineProps({open:Boolean,session:Object,draft:Object})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const valid=computed(()=>!!(props.open&&props.session&&solidifyFacesThickness(props.session,props.draft)!==null))
function update(v){if(props.open&&props.draft)emit('update:draft',{thickness:v})}
function apply(){if(valid.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
  <DialogPortal><DialogOverlay class="veil"/>
  <DialogContent class="help inset-help" @close-auto-focus="emit('return-focus',$event)">
   <DialogTitle>面实体化 Solidify Faces</DialogTitle>
   <DialogDescription>编辑模式原生操作，不添加修改器。对所选原始面执行有符号厚度的原生实体化，保留原面；允许相邻、折弯、凹面及闭合选区，新帽面选中。部分选面可能生成多面共边；不自动修复相交。</DialogDescription>
   <form @submit.prevent="apply">
    <template v-if="session&&draft">
      <p>{{session.object}} · 理论 V/E/F {{session.before.join('／')}} → {{session.after.join('／')}}</p>
      <label>局部厚度 Thickness <input aria-label="面实体化厚度" type="number" :min="-session.max" :max="session.max" step="any" :value="draft.thickness" @input="update($event.target.value)"></label>
      <p class="hint">正负值均可，绝对值须大于 {{session.min.toPrecision(4)}} 且不超过 {{session.max}}。</p>
      <p role="status">若生成侧壁，原生复制相邻面的 UV，沿原边折叠、面积为零，请另行展开。未提供预览。</p>
    </template>
    <div class="dialog-actions"><DialogClose as-child><button type="button">取消</button></DialogClose>
    <button class="apply" type="submit" :disabled="!valid">实体化并写入</button></div>
   </form>
  </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>
