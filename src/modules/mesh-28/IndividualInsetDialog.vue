<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {individualInsetReason,individualInsetDelta} from './individual-inset-ui.mjs'

const props=defineProps({open:Boolean,session:{type:Object,default:null},draft:{type:Object,default:null}})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const reason=computed(()=>individualInsetReason(props.session,props.draft))
const valid=computed(()=>!!(props.open&&!reason.value))
function set(key,value){if(props.open&&props.draft)emit('update:draft',{...props.draft,[key]:value})}
function confirm(){if(valid.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
 <DialogPortal><DialogOverlay class="veil inset-veil"/>
 <DialogContent class="help inset-help individual-inset-dialog" @close-auto-focus="emit('return-focus',$event)">
  <DialogTitle>内插各个面 Inset Individual Faces</DialogTitle>
  <DialogDescription>Blender 原生操作：分别向内缩进 2–16 个独立凸平面开放四边面，或 2–3 面共面凸条带中的一对相邻面。每面保留外边界，生成内面和四个环带面。深度为 0，不挤出，没有实时预览。单面继续使用普通 I。</DialogDescription>
  <form @submit.prevent="confirm">
   <template v-if="session&&draft">
    <p>对象：{{session.object}} · 原始面 {{session.sourceFaces.map(i=>'#'+i).join('、')}} · V/E/F {{session.count.join('／')}}</p>
    <label class="thickness">厚度 Thickness <input aria-label="各个面内插厚度" type="text" inputmode="decimal" :value="draft.thickness" @input="set('thickness',$event.target.value)"></label>
    <p class="hint">局部厚度不是世界距离；须大于约 {{session.minDistance.toPrecision(5)}}，不超过 {{session.maxDistance}}。</p>
    <label><input type="checkbox" :checked="draft.even" @change="set('even',$event.target.checked)"> 均匀偏移 Even Offset</label>
    <label><input type="checkbox" :checked="draft.interpolate" @change="set('interpolate',$event.target.checked)"> 插值面角数据 Interpolate</label>
    <p v-if="valid" class="inset-stage" role="status">预计净增 V/E/F：{{individualInsetDelta(session).join('／')}}。确认才由 Blender 计算、检查和写入；不自动展开 UV。</p>
    <p v-else class="inset-stage" role="status">{{reason}}</p>
   </template>
   <div class="dialog-actions">
    <DialogClose as-child><button type="button">取消</button></DialogClose>
    <button type="submit" class="apply" :disabled="!valid">内插并写入</button>
   </div>
  </form>
 </DialogContent></DialogPortal>
 </DialogRoot>
</template>
<style scoped>
.individual-inset-dialog label{display:flex;align-items:center;gap:8px;margin:6px 0}
.individual-inset-dialog .thickness{justify-content:space-between}
.individual-inset-dialog input[type=text]{width:135px;min-width:0}
.individual-inset-dialog .hint{overflow-wrap:anywhere}
</style>
