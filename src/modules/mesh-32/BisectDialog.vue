<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {bisectParameters,bisectDefaultOffset} from './bisect-ui.mjs'
const props=defineProps({open:Boolean,session:Object,draft:Object})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const valid=computed(()=>!!bisectParameters(props.session,props.draft))
function change(patch){if(props.open&&props.draft)emit('update:draft',{...props.draft,...patch})}
function setAxis(axis){change({axis,offset:bisectDefaultOffset(props.session,axis)})}
function confirm(){if(props.open&&valid.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
  <DialogPortal><DialogOverlay class="veil inset-veil"/>
   <DialogContent class="help inset-help" @close-auto-focus="emit('return-focus',$event)">
    <DialogTitle>平分 Bisect</DialogTitle>
    <DialogDescription>原生 Blender 平分全选的单一凸闭壳。切面是原始网格的局部坐标，不是世界轴；不预览，确认才写入。保留一侧时可选封盖，封盖 UV 需检查。</DialogDescription>
    <form v-if="session&&draft" @submit.prevent="confirm">
      <p>对象：{{session.object}} · V/E/F {{session.mesh.count.join('／')}}</p>
      <label>切面法线 Axis <select aria-label="平分轴" :value="draft.axis" @change="setAxis($event.target.value)"><option>X</option><option>Y</option><option>Z</option></select></label>
      <label>局部坐标 Offset <input aria-label="平分局部坐标" type="text" inputmode="decimal" :value="draft.offset" @input="change({offset:$event.target.value})"></label>
      <label>保留 Keep <select aria-label="平分保留侧" :value="draft.keep" @change="change({keep:$event.target.value,fill:false})"><option value="BOTH">两侧皆保留</option><option value="NEGATIVE">保留负侧（Clear Outer）</option><option value="POSITIVE">保留正侧（Clear Inner）</option></select></label>
      <label><input type="checkbox" aria-label="平分封盖" :checked="draft.fill" :disabled="draft.keep==='BOTH'" @change="change({fill:$event.target.checked})">产生封盖 Fill</label>
      <p class="inset-stage" role="status">{{valid?'原生计算后验证真实切环、UV 和边选区。':'切面须严格穿过内部，且不能穿过或过近原始顶点。'}}</p>
      <div class="dialog-actions"><DialogClose as-child><button type="button">取消</button></DialogClose><button class="apply" type="submit" :disabled="!valid">平分并写入</button></div>
    </form>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>
<style scoped>label{display:flex;justify-content:space-between;gap:8px;margin:8px 0}input[type=text]{width:130px;min-width:0}</style>
