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
  <DialogDescription>Blender 按角度阈值原生拆分所选非平面多边面，保留未拆分和未选面。不移动顶点；支持相邻面及非平面 N 边面。没有预览。</DialogDescription>
  <form @submit.prevent="confirm">
   <template v-if="session&&draft">
    <p>对象：{{session.object}} · 原始面 {{session.sourceFaces.map(i=>'#'+i).join('、')}} · V/E/F {{session.count.join('／')}}</p>
    <label>角度 Angle (°) <input aria-label="非平面拆分角度" type="text" inputmode="decimal" :value="draft.angle" @input="setAngle($event.target.value)"></label>
    <p class="hint">角度范围 0–180°；切线及面划分由 Blender 原生计算。不产生拆分时不写入。</p>
    <p v-if="valid" class="inset-stage" role="status">确认后由 Blender 计算实际划分并逐项核验。</p>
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
