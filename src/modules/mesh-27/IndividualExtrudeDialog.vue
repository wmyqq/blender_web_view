<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {individualExtrudeReason,individualExtrudeParameters,individualExtrudeDelta} from './individual-extrude-ui.mjs'
const props=defineProps({open:Boolean,session:{type:Object,default:null},draft:{type:Object,default:null}})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const reason=computed(()=>individualExtrudeReason(props.session,props.draft))
const params=computed(()=>!reason.value&&individualExtrudeParameters(props.session,props.draft))
const valid=computed(()=>!!(props.open&&params.value))
function setDistance(v){if(props.open&&props.draft)emit('update:draft',{distance:v})}
function confirm(){if(valid.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
 <DialogPortal><DialogOverlay class="veil inset-veil"/>
 <DialogContent class="help inset-help individual-extrude-dialog" @close-auto-focus="emit('return-focus',$event)">
  <DialogTitle>挤出各个面 Extrude Individual Faces</DialogTitle>
  <DialogDescription>仅支持2–16个各自独立的开放凸平面四边面；沿每个面的原始局部法线独立挤出。原面替换为新帽面和4个侧面，底部保持开放。没有预览，不支持共享点边、闭壳或无法分离的扫掠范围；单面请使用 E。</DialogDescription>
  <form @submit.prevent="confirm">
   <template v-if="session&&draft">
    <p>对象：{{session.object}} · 原始面 {{session.sourceFaces.map(i=>'#'+i).join('、')}} · V/E/F {{session.count.join('／')}}</p>
    <label>距离 Distance <input aria-label="各个面挤出距离" type="text" inputmode="decimal" :value="draft.distance" @input="setDistance($event.target.value)"></label>
    <p class="hint">正值沿法线，负值反向；局部距离不是世界距离。绝对值需大于精度下限约 {{session.minDistance.toPrecision(5)}}，不超过 {{session.maxDistance}}（最短邻边和1000的较小值）。</p>
    <p v-if="valid" class="inset-stage" role="status">理论净增 V/E/F：{{individualExtrudeDelta(session).join('／')}}，不是实际预览。原生 Blender 仍需核验扫掠、属性及真实布线。</p>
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
