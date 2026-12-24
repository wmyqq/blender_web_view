<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {extrudeNormalsReason,extrudeNormalsParameters} from './extrude-normals-ui.mjs'
const props=defineProps({open:Boolean,session:{type:Object,default:null},draft:{type:Object,default:null}})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const reason=computed(()=>extrudeNormalsReason(props.session,props.draft))
const params=computed(()=>!reason.value&&extrudeNormalsParameters(props.session,props.draft))
const valid=computed(()=>!!(props.open&&params.value))
function setDistance(v){if(props.open&&props.draft)emit('update:draft',{distance:v})}
function confirm(){if(valid.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
 <DialogPortal><DialogOverlay class="veil inset-veil"/>
 <DialogContent class="help inset-help individual-extrude-dialog" @close-auto-focus="emit('return-focus',$event)">
  <DialogTitle>沿法线挤出 Extrude Faces Along Normals</DialogTitle>
  <DialogDescription>首版支持闭合凸长方体的两个相邻面，保持共享帽边；Blender 原生区域挤出并沿选面法线局部位移。仅接受正距离，没有实时预览。</DialogDescription>
  <form @submit.prevent="confirm">
   <template v-if="session&&draft">
    <p>对象：{{session.object}} · 原始面 {{session.sourceFaces.map(i=>'#'+i).join('、')}} · V/E/F {{session.count.join('／')}}</p>
    <label>距离 Distance <input aria-label="沿法线挤出距离" type="text" inputmode="decimal" :value="draft.distance" @input="setDistance($event.target.value)"></label>
    <p class="hint">仅正值；局部距离不是世界距离。距离需大于精度下限约 {{session.minDistance.toPrecision(5)}}，不超过 {{session.maxDistance}}（最短边四分之一）。</p>
    <p v-if="valid" class="inset-stage" role="status">理论净增 V/E/F：6／12／6，不是实际预览。原生 Blender 仍需核验闭合壳体、属性及原生布线。</p>
    <p v-else class="inset-stage" role="status">{{reason}}</p>
   </template>
   <div class="dialog-actions">
    <DialogClose as-child><button type="button">取消</button></DialogClose>
    <button type="submit" class="apply" :disabled="!valid">挤出并写入</button>
   </div>
  </form>
 </DialogContent></DialogPortal>
 </DialogRoot>
</template>
<style scoped>
.individual-extrude-dialog label{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0}
.individual-extrude-dialog input{width:135px;min-width:0}
.individual-extrude-dialog .hint{overflow-wrap:anywhere}
</style>
