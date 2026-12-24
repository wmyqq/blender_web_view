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
   <DialogDescription>编辑模式原生操作，不添加修改器。仅支持完整选择 1–8 个相连共平面、凸外边界的开放面组；沿原面反法线加厚，保留原面，生成闭壳，新帽面选中。</DialogDescription>
   <form @submit.prevent="apply">
    <template v-if="session&&draft">
      <p>{{session.object}} · 理论 V/E/F {{session.before.join('／')}} → {{session.after.join('／')}}</p>
      <label>局部厚度 Thickness <input aria-label="面实体化厚度" type="number" :min="session.min" :max="session.max" step="any" :value="draft.thickness" @input="update($event.target.value)"></label>
      <p class="hint">正值大于 {{session.min.toPrecision(4)}} 且不超过 {{session.max}}；不支持负值。</p>
      <p role="status">原生侧壁 UV 沿原边折叠、面积为零（若存在 UV），请另行展开。未提供预览。</p>
    </template>
    <div class="dialog-actions"><DialogClose as-child><button type="button">取消</button></DialogClose>
    <button class="apply" type="submit" :disabled="!valid">实体化并写入</button></div>
   </form>
  </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>
