<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {splitNonplanarReason,splitNonplanarParameters} from './split-nonplanar-ui.mjs'
const props=defineProps({open:Boolean,session:{type:Object,default:null},draft:{type:Object,default:null}})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const reason=computed(()=>splitNonplanarReason(props.session,props.draft))
const params=computed(()=>!reason.value&&splitNonplanarParameters(props.session,props.draft))
const valid=computed(()=>!!(props.open&&params.value))
function setAngle(v){if(props.open&&props.draft)emit('update:draft',{angle:v})}
function confirm(){if(valid.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
 <DialogPortal><DialogOverlay class="veil inset-veil"/>
 <DialogContent class="help inset-help individual-extrude-dialog" @close-auto-focus="emit('return-focus',$event)">
  <DialogTitle>拆分非平面 Split Non-Planar Faces</DialogTitle>
  <DialogDescription>Blender 原生按角度阈值连接非平面四边面的对角线，保留未超阈值及未选面。限独立凸四边面；不移动顶点。没有预览。</DialogDescription>
  <form @submit.prevent="confirm">
   <template v-if="session&&draft">
    <p>对象：{{session.object}} · 原始面 {{session.sourceFaces.map(i=>'#'+i).join('、')}} · V/E/F {{session.count.join('／')}}</p>
    <label>角度 Angle (°) <input aria-label="非平面拆分角度" type="text" inputmode="decimal" :value="draft.angle" @input="setAngle($event.target.value)"></label>
    <p class="hint">角度范围 0.1–60°；两种对角结果跨越当前阈值时暂不支持。确认才写入。</p>
    <p v-if="valid" class="inset-stage" role="status">已有面超过阈值，由 Blender 原生选择对角并验证。</p>
    <p v-else class="inset-stage" role="status">{{reason}}</p>
   </template>
   <div class="dialog-actions">
    <DialogClose as-child><button type="button">取消</button></DialogClose>
    <button type="submit" class="apply" :disabled="!valid">拆分并写入</button>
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
