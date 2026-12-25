<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {spinWireParameters,spinWireReason} from './spin-wire-ui.mjs'
const props=defineProps({open:Boolean,session:{type:Object,default:null},draft:{type:Object,default:null}})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const valid=computed(()=>props.open&&!!spinWireParameters(props.session,props.draft))
function update(key,value){emit('update:draft',{...props.draft,[key]:value})}
function center(i,value){if(!props.draft)return;const c=[...props.draft.center];c[i]=value;update('center',c)}
function confirm(){if(valid.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
  <DialogPortal><DialogOverlay class="veil inset-veil"/>
   <DialogContent class="help inset-help" @close-auto-focus="emit('return-focus',$event)">
    <DialogTitle>旋绕 Spin</DialogTitle>
    <DialogDescription>原生 Blender 旋绕所选点或边，支持多个开放或闭合轮廓、轴上点、正负角及全圆。沿由物体局部轴确定的世界轴旋绕，不复制模式；新表面仍需另行展开 UV。无实时预览。</DialogDescription>
    <form @submit.prevent="confirm">
     <template v-if="session&&draft">
      <p>{{session.object}} · 选区 {{session.sourceVertices.length}} 点／{{session.sourceEdges.length}} 边</p>
      <label>局部轴 <select aria-label="旋绕轴" :value="draft.axis" @change="update('axis',$event.target.value)"><option>X</option><option>Y</option><option>Z</option></select></label>
      <div v-for="(c,i) in draft.center" :key="i"><label>局部中心 {{'XYZ'[i]}} <input :aria-label="'旋绕中心 '+ 'XYZ'[i]" :value="c" @input="center(i,$event.target.value)" inputmode="decimal"></label></div>
      <label>角度 ° <input aria-label="旋绕角度" :value="draft.angle" @input="update('angle',$event.target.value)" inputmode="decimal"></label>
      <label>步数 <input aria-label="旋绕步数" :value="draft.steps" @input="update('steps',$event.target.value)" inputmode="numeric"></label>
      <label><input type="checkbox" :checked="draft.autoMerge" @change="update('autoMerge',$event.target.checked)"> 全圆首尾自动合并（原生）</label>
      <label><input type="checkbox" :checked="draft.flipNormals" @change="update('flipNormals',$event.target.checked)"> 翻转法线</label>
      <p role="status" class="inset-stage" v-if="valid">正角度从轴正方向观看顺时针；仅最终环被选择。首尾合并由 Blender 实际判定，不自动焊接轴上重合点；需要时另用按距离合并或退化溶解。</p>
      <p role="status" class="inset-stage" v-else>{{spinWireReason(session,draft)}}</p>
     </template>
     <div class="dialog-actions"><DialogClose as-child><button type="button">取消</button></DialogClose><button class="apply" :disabled="!valid">旋绕并写入</button></div>
    </form>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>
<style scoped>
form label {display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0} form input:not([type=checkbox]),form select{width:135px;min-width:0}
</style>
