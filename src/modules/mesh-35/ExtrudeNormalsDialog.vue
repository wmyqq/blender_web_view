<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {extrudeNormalsReason,extrudeNormalsParameters} from './extrude-normals-ui.mjs'
const props=defineProps({open:Boolean,session:{type:Object,default:null},draft:{type:Object,default:null}})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const reason=computed(()=>extrudeNormalsReason(props.session,props.draft))
const params=computed(()=>!reason.value&&extrudeNormalsParameters(props.session,props.draft))
const valid=computed(()=>!!(props.open&&params.value))
function change(patch){if(props.open&&props.draft)emit('update:draft',{...props.draft,...patch})}
function confirm(){if(valid.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
 <DialogPortal><DialogOverlay class="veil inset-veil"/>
 <DialogContent class="help inset-help individual-extrude-dialog" @close-auto-focus="emit('return-focus',$event)">
  <DialogTitle>沿法线挤出 Extrude Faces Along Normals</DialogTitle>
  <DialogDescription>Blender 原生区域挤出并沿法线移动，支持单面、多面、开放面、分离区域及均匀厚度。确认才写入，没有实时预览。</DialogDescription>
  <form @submit.prevent="confirm">
   <template v-if="session&&draft">
    <p>对象：{{session.object}} · 原始面 {{session.sourceFaces.map(i=>'#'+i).join('、')}} · V/E/F {{session.count.join('／')}}</p>
    <label>距离 Distance <input aria-label="沿法线挤出距离" type="text" inputmode="decimal" :value="draft.distance" @input="change({distance:$event.target.value})"></label>
    <label><input type="checkbox" aria-label="沿法线均匀厚度" :checked="draft.even" @change="change({even:$event.target.checked})">均匀厚度 Even Thickness</label>
    <p class="hint">输入有限非零距离，正负方向相反；大距离可能产生原生几何重叠。</p>
    <p v-if="valid" class="inset-stage" role="status">实际点边面和选择由 Blender 原生操作生成。</p>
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
