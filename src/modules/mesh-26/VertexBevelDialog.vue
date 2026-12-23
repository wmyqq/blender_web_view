<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {vertexBevelParameters,vertexBevelDelta} from './vertex-bevel-ui.mjs'
const props=defineProps({open:Boolean,session:{type:Object,default:null},draft:{type:Object,default:null}})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const params=computed(()=>vertexBevelParameters(props.session,props.draft))
const delta=computed(()=>params.value&&vertexBevelDelta(params.value.segments))
const valid=computed(()=>!!(props.open&&delta.value&&delta.value.every((n,i)=>props.session.count[i]+n<=30000)))
function set(k,v){if(props.open&&props.draft)emit('update:draft',{...props.draft,[k]:v})}
function confirm(){if(valid.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
  <DialogPortal><DialogOverlay class="veil inset-veil"/>
  <DialogContent class="help inset-help vertex-bevel-dialog" @close-auto-focus="emit('return-focus',$event)">
   <DialogTitle>顶点倒角 Bevel Vertices · Ctrl+Shift+B</DialogTitle>
   <DialogDescription>仅支持闭合凸网格的单个三价原始角点；当前没有预览。确认后 Blender 原生倒角，不是边倒角或修改器。</DialogDescription>
   <form @submit.prevent="confirm">
   <template v-if="session&&draft">
    <p>对象：{{session.object}} · 原始顶点 #{{session.vertex}} · V/E/F {{session.count.join('／')}}</p>
    <label>偏移 Offset <input aria-label="顶点倒角偏移" type="text" inputmode="decimal" :value="draft.offset" @input="set('offset',$event.target.value)"></label>
    <p class="hint">原始网格局部距离，非百分比／世界距离。需大于精度下限约 {{session.minOffset.toPrecision(5)}}，不超过最短邻边的四分之一（{{session.maxOffset}}）；近边界值仍由 Blender 核验。</p>
    <label>段数 Segments <select aria-label="顶点倒角段数" :value="draft.segments" @change="set('segments',Number($event.target.value))">
      <option :value="1">1（三角形）</option>
      <option :value="2">2（三个四边面）</option>
    </select></label>
    <p v-if="valid" class="inset-stage" role="status">理论净增 V/E/F：{{delta.join('／')}}；不是实际预览。</p>
    <p v-else class="inset-stage" role="status">参数无效或预测超过网格上限。</p>
   </template>
   <div class="dialog-actions">
     <DialogClose as-child><button type="button">取消</button></DialogClose>
     <button type="submit" class="apply" :disabled="!valid">倒角并写入</button>
   </div>
   </form>
  </DialogContent></DialogPortal>
 </DialogRoot>
</template>
<style scoped>
.vertex-bevel-dialog label{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0}
.vertex-bevel-dialog input,.vertex-bevel-dialog select{width:135px;min-width:0}
.vertex-bevel-dialog .hint{overflow-wrap:anywhere}
</style>
