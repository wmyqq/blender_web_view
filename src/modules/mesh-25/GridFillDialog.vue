<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {gridFillParameters,gridFillDelta} from './grid-fill-ui.mjs'
const props=defineProps({open:Boolean,session:{type:Object,default:null},draft:{type:Object,default:null}})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const params=computed(()=>gridFillParameters(props.session,props.draft))
const delta=computed(()=>params.value&&gridFillDelta(props.session,params.value))
const valid=computed(()=>!!(props.open&&delta.value&&delta.value.every((n,i)=>props.session.count[i]+n<=30000)))
function anchorLabel(id){
 const p=props.session?.mesh?.vertices?.[id]
 return '#'+id+(Array.isArray(p)?' ('+p.map(x=>Number(x.toFixed(3))).join(', ')+')':'')
}
function set(k,v){if(props.open&&props.draft)emit('update:draft',{...props.draft,[k]:v})}
function confirm(){if(valid.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
  <DialogPortal><DialogOverlay class="veil inset-veil"/>
  <DialogContent class="help inset-help grid-fill-dialog" @close-auto-focus="emit('return-focus',$event)">
   <DialogTitle>网格填充 Grid Fill</DialogTitle>
   <DialogDescription>仅填充一条偶数凸平面边界环，生成真正四边面。当前没有预览；Blender 会拒绝非法轨道、旧几何覆盖、重叠或不支持的属性。</DialogDescription>
   <form @submit.prevent="confirm">
   <template v-if="session&&draft">
    <p>对象：{{session.object}} · {{session.ids.length}} 边 · 原始 V/E/F {{session.count.join('／')}}</p>
    <label>锚点原始顶点 <select aria-label="网格填充锚点" :value="draft.anchorVertex" @change="set('anchorVertex',Number($event.target.value))">
      <option v-for="v in session.rim" :key="v" :value="v">{{anchorLabel(v)}}</option>
    </select></label>
    <p class="hint">编号及坐标为原始网格局部值。默认最小原始顶点编号，不是 Blender 自动判断。偏移按 Blender 原生环遍历，不能视为屏幕顺／逆时针。</p>
    <label>跨度 Span（1–{{session.maxSpan}}）<input aria-label="网格填充跨度" type="text" inputmode="numeric" :value="draft.span" @input="set('span',$event.target.value)"></label>
    <label>偏移 Offset（−1000…1000）<input aria-label="网格填充偏移" type="text" inputmode="numeric" :value="draft.offset" @input="set('offset',$event.target.value)"></label>
    <label><input type="checkbox" :checked="draft.simple" @change="set('simple',$event.target.checked)">简单混合 Simple Blending</label>
    <p class="hint">默认跨度取环边数的四分之一（向下取整），可修改；仅原生保存后才可确定布线。</p>
    <p v-if="valid" class="inset-stage" role="status">理论新增 V/E/F：{{delta.join('／')}}；不是实际预览。</p>
    <p v-else class="inset-stage" role="status">参数无效或预测超过网格上限。</p>
   </template>
   <div class="dialog-actions">
     <DialogClose as-child><button type="button">取消</button></DialogClose>
     <button type="submit" class="apply" :disabled="!valid">填充并写入</button>
   </div>
   </form>
  </DialogContent></DialogPortal>
 </DialogRoot>
</template>
<style scoped>
.grid-fill-dialog label{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0}
.grid-fill-dialog label input:not([type=checkbox]),.grid-fill-dialog select{width:110px;min-width:0}
</style>
